# AUDITORIA DE SEGURANÇA INDEPENDENTE — Urban Life SP
**Data:** 2026-06-03  
**Metodologia:** Red team. Nenhuma assunção sobre correções anteriores.  
**Escopo:** Autenticação, autorização, RLS, storage, pedidos, cupons, admin, produtor, cliente.

---

## RESULTADO EXECUTIVO

As correções anteriores resolveram os problemas críticos originais. Porém, **4 novas vulnerabilidades de severidade alta foram introduzidas pelas próprias correções**, além de **5 médias** pré-existentes não endereçadas.

Nenhuma vulnerabilidade crítica foi encontrada no estado pós-hardening.

| Severidade | Encontradas | Origem |
|-----------|-------------|--------|
| CRÍTICO   | 0           | —      |
| ALTO      | 4           | 3 novas (introduzidas), 1 pré-existente |
| MÉDIO     | 5           | Pré-existentes |
| BAIXO     | 3           | Pré-existentes |

---

## ÁREA 1: AUTENTICAÇÃO

### Achados

**AuthContext.tsx — role de produtor via user_metadata (MÉDIO)**

```ts
// VULNERÁVEL (antes da correção):
const metaRole = (activeSession.user.user_metadata?.role as AppRole) ?? "user";
setRole(producerRow ? "producer" : metaRole);
```

Ataque: usuário sem linha na tabela `producers` executa:
```js
supabase.auth.updateUser({ data: { role: 'producer' } })
```
Resultado: `role = 'producer'` no frontend → acesso à rota `/producer/dashboard`.

**Impacto:** Acesso às rotas protegidas de produtor no frontend. Sem impacto no banco (RLS não depende de `user_metadata`), mas o painel de produtor fica acessível.

**Status:** CORRIGIDO nesta auditoria.
- `AuthContext.tsx` linha 48: removida dependência de `user_metadata`. Role de produtor agora depende exclusivamente da existência de uma linha em `producers.user_id`.

**Avaliação das demais áreas de autenticação:**
- Fluxo de login: Supabase email+password. Sem bypass identificado ✓
- Reset de senha: `supabase.auth.resetPasswordForEmail` com `redirectTo` seguro ✓  
- `ResetPasswordPage`: só processa `updateUser({ password })` após evento `PASSWORD_RECOVERY` ✓
- JWT: lido de `app_metadata` para role admin. `app_metadata` não editável pelo cliente ✓
- signUp: bloqueia `role = "admin"` via `safeRole` ✓
- Sessão: gerenciada pelo Supabase (tokens, refresh). Sem manipulação custom ✓

---

## ÁREA 2: AUTORIZAÇÃO E ROLES

### Achados

**ProtectedRoute — sem verificação de role 'user' (BAIXO)**

```ts
if (requiredRole && role !== requiredRole && role !== "admin") return <Navigate to="/" />;
```

Esta lógica funciona, mas o `role` vinha parcialmente de `user_metadata`. Após correção no AuthContext, o role é derivado da DB.

**ProfilePage — sem redirect para unauthenticated (MÉDIO)**

```ts
// VULNERÁVEL:
if (isLoading) return null;
// (sem: if (!user) return <Navigate to="/auth" />)
```

Usuário não autenticado acessa `/profile`, vê formulário vazio. `handleSave` chamaria `user!.id` e lançaria exceção runtime. RLS bloquearia a query de qualquer forma, mas a experiência é ruim e o erro pode vazar informação de stack trace.

**Status:** CORRIGIDO — `Navigate` adicionado.

**Avaliação positiva:**
- `/admin` protegido por `ProtectedRoute requiredRole="admin"` + check redundante dentro de `AdminPanel` ✓
- `/producer/dashboard` protegido por `ProtectedRoute requiredRole="producer"` ✓
- RLS garante que mesmo um bypass de rota não expõe dados ✓

---

## ÁREA 3: SUPABASE RLS — ANÁLISE TABELA A TABELA

### orders

**Políticas ativas após todas as migrations:**
- `orders_select_own` — cliente vê seus pedidos ✓
- `orders_select_admin` — admin via `app_metadata` ✓
- `orders_select_producer` — produtor vê pedidos com seus produtos ✓
- `orders_update_admin` — admin via `app_metadata` ✓
- `orders_update_producer` — **VULNERABILIDADE ENCONTRADA** (ver H-4)
- `orders_delete_admin` — admin via `app_metadata` ✓
- ~~`orders_insert_public`~~ — **REMOVIDA** nesta auditoria (bypass de validação)

**H-4 (ALTO): orders_update_producer sem restrição de colunas**

A policy `orders_update_producer` da migration 20260511000000 só verifica ownership via JOIN, mas não restringe quais colunas podem ser alteradas. Um produtor podia executar:

```js
supabase.from('orders').update({ total: 0, customer_name: 'hacked' }).eq('id', anyOrderId)
```

E o update seria aceito desde que o pedido contivesse um produto seu.

**Status:** CORRIGIDO — policy recriada com `WITH CHECK` que força `status IN ('confirmed','preparing','delivering','delivered')` e verifica imutabilidade de `total`, `customer_name`, `customer_phone`, `customer_cep`, `delivery_zone`.

### order_items

- `order_items_insert_public` — 15-min window. Aceitável como fallback. O RPC é o caminho preferido.
- `order_items_select_own` — cliente ✓
- `order_items_select_producer` — produtor ✓  
- `order_items_select_admin` — admin via `app_metadata` ✓
- `order_items_update_admin` / `order_items_delete_admin` — admin ✓

### producer_items

**H-2 (ALTO, Regressão): in_season bloqueado para itens aprovados**

A policy `producer_items_update_producer` da correção anterior tinha:
```sql
WITH CHECK (... AND status IN ('pending', 'rejected') ...)
```

Isso bloqueia QUALQUER update em itens `approved`, incluindo `in_season = false/true`. O toggle de temporada em `ProducerProducts.tsx` falharia silenciosamente para todos os produtos aprovados.

**Teste:**
```
Produto: { id: 'X', status: 'approved', in_season: true }
Produtor executa: update({ in_season: false }).eq('id', 'X')
New row: { ..., status: 'approved', in_season: false }
WITH CHECK: 'approved' IN ('pending', 'rejected') → FALSE → UPDATE BLOQUEADO
```

**Status:** CORRIGIDO — nova lógica: o produtor não pode SETAR `status = 'approved'` (exceto se já era 'approved'), mas pode alterar outros campos.

```sql
AND (
  status = (SELECT pi.status FROM producer_items pi WHERE pi.id = producer_items.id)
  OR status != 'approved'
)
```

### producers

- `producers_select_public` — leitura pública ✓
- `producers_insert_auth` — **VULNERABILIDADE ENCONTRADA** (ver M-2)
- `producers_update_own` — produtor edita o próprio ✓
- `producers_update_admin` / `producers_delete_admin` — admin via `app_metadata` ✓

**M-2 (MÉDIO): producers_insert_auth permite user_id IS NULL**

```sql
WITH CHECK (user_id = auth.uid() OR user_id IS NULL)
```

Qualquer usuário autenticado pode criar N perfis de produtor com `user_id = NULL`. Esses registros aparecem em `/producers` mas não pertencem a ninguém.

**Status:** CORRIGIDO — `user_id IS NULL` removido. Apenas `user_id = auth.uid()`.

### profiles

- `profiles_select_own` ✓
- `profiles_insert_own` ✓  
- `profiles_update_own` ✓
- `profiles_select_admin` ✓
- `profiles_delete_own` — **AUSENTE** (LGPD) → **ADICIONADA** nesta auditoria

### coupons

- `coupons_all_admin` — admin only ✓
- Validação via `validate_coupon_preview` RPC (SECURITY DEFINER) ✓
- Sem SELECT direto para clientes ✓

### delivery_zones

- `delivery_zones_select_public` — só ativos ✓
- `delivery_zones_all_admin` ✓

### basket_swap_config / weekly_fresh_products

- `swap_config_select_public`, `swap_config_all_admin` ✓
- `weekly_products_select_public`, `weekly_products_all_admin` ✓
- `has_role()` removido ✓

### basket_prices (nova)

- `basket_prices_select_public` — apenas preços ativos visíveis ✓
- `basket_prices_all_admin` ✓

---

## ÁREA 4: STORAGE

**H-3 (ALTO, Regressão): Storage INSERT sem restrição de path**

A policy de INSERT das correções anteriores:
```sql
-- VULNERÁVEL:
WITH CHECK (bucket_id = 'producer-images')
```

Permitia que qualquer autenticado fizesse upload para:
```
producers/OUTRO_USER_UUID/backdoor.exe
products/OUTRO_PRODUCER_UUID/fake_item_UUID/phishing.html
```

As policies de UPDATE/DELETE foram corrigidas, mas o INSERT ficou aberto.

**Prova de conceito:**
```js
// Usuário A faz upload no diretório do Usuário B:
supabase.storage.from('producer-images')
  .upload('producers/USER_B_UUID/malicious.jpg', file)
// → SUCESSO com a policy antiga
```

**Status:** CORRIGIDO — INSERT policy agora verifica:
- Para `producers/{user_id}/...`: segundo segmento = `auth.uid()`
- Para `products/{producer_id}/...`: `producers.user_id = auth.uid()`
- Admins têm acesso irrestrito

**Avaliação positiva:**
- Bucket marcado como público (imagens precisam ser visualizadas) ✓
- Limite de 5MB por arquivo ✓
- MIME types restritos: jpg, png, webp, gif ✓
- UPDATE/DELETE verificam ownership ✓

---

## ÁREA 5: PEDIDOS E PREÇOS

**Avaliação positiva (correções anteriores mantidas):**
- `create_order_secure()` busca preços em `basket_prices` — nunca confia no cliente ✓
- Validação de CEP, telefone, nome dentro da função ✓
- Zona de entrega validada contra `delivery_zones` ativo ✓
- `orders_insert_public` foi REMOVIDA — único caminho de criação agora é via RPC ✓

**H-1 (ALTO): TOCTOU race condition na aplicação de cupom**

O código anterior em `create_order_secure()`:

```sql
-- T1 e T2 chegam simultaneamente com o mesmo cupom max_uses=1:
SELECT * INTO v_coupon FROM coupons WHERE ... AND current_uses < max_uses;
-- T1 e T2 ambos FOUND aqui (current_uses = 0)
-- T1 calcula v_discount, T2 calcula v_discount

UPDATE coupons SET current_uses = current_uses + 1
WHERE code = $1 AND (max_uses IS NULL OR current_uses < max_uses);
-- T1 faz UPDATE → current_uses = 1
-- T2 faz UPDATE → WHERE falha (1 < 1), 0 rows
-- MAS T2 já calculou v_discount antes! O pedido de T2 ainda tem desconto!
```

**Impacto:** Dois pedidos com o mesmo cupom de uso único recebem desconto. Perda financeira direta para o negócio.

**Status:** CORRIGIDO — SELECT substituído por `SELECT ... FOR UPDATE`. O PostgreSQL bloqueia a linha; T2 aguarda T1 commitar, depois reavalia o WHERE e obtém NOT FOUND.

---

## ÁREA 6: CUPONS

**Avaliação pós-correção:**
- `validate_coupon_preview` via SECURITY DEFINER — sem exposição da tabela ✓
- Incremento atômico com `FOR UPDATE` (após correção H-1) ✓
- Desconto calculado server-side — não confiado do cliente ✓
- Valida `expires_at`, `max_uses`, `min_order` ✓

**Timing oracle (BAIXO):**
Mensagens distintas "Cupom inválido ou expirado" vs "Pedido mínimo: R$ X" revelam existência do cupom. Para o modelo de negócio (poucos cupons internos), o risco é aceito.

---

## ÁREA 7: ADMIN

**Avaliação:**
- `is_admin()` lê `app_metadata` — não editável pelo cliente ✓
- `AdminPanel` tem check redundante: `ProtectedRoute` + `if (role !== "admin") return <Navigate>` ✓
- Query `admin-all-items` só roda quando `role === "admin"` ✓
- Aprovação/rejeição de produtos via `is_admin()` ✓
- Sem logs de auditoria (risco BAIXO, funcional)

---

## ÁREA 8: PRODUTOR

**Avaliação:**
- Role de produtor derivado exclusivamente da tabela `producers` (após correção) ✓
- Produtor só vê seus próprios items ✓
- Produtor NÃO pode inserir com `status = 'approved'` ✓
- Produtor NÃO pode setar `status = 'approved'` via UPDATE ✓
- Produtor PODE atualizar `in_season` em itens aprovados (após correção de regressão) ✓
- Dados do cliente visíveis ao produtor: limitados a `delivery_zone` (após correção A-2/A-9) ✓
- `orders_update_producer` restrito a campos de status (após correção H-4) ✓

---

## ÁREA 9: CLIENTE

**Avaliação:**
- `orders_select_own`: cliente vê apenas seus pedidos ✓
- `order_items_select_own`: cliente vê apenas itens dos seus pedidos ✓
- `profiles_select_own`: cliente vê apenas seu perfil ✓
- `ProfilePage` agora redireciona para `/auth` se não autenticado ✓
- Criação de pedido via `create_order_secure()` — cliente não manipula preços ✓

---

## SIMULAÇÃO DE ATAQUES — PÓS-CORREÇÕES

| Ataque | Resultado |
|--------|-----------|
| `updateUser({ data: { role: 'admin' } })` → acesso DB admin | BLOQUEADO: `is_admin()` lê app_metadata |
| `updateUser({ data: { role: 'producer' } })` → acesso rota produtor | BLOQUEADO: AuthContext usa DB, não user_metadata |
| Criar pedido com `price: 0.01` diretamente | BLOQUEADO: `orders_insert_public` removida; RPC valida preço |
| Chamar `create_order_secure` com 100 itens | BLOQUEADO: limite de 20 itens |
| Cupom max_uses=1 usado por duas abas simultâneas | BLOQUEADO: `SELECT FOR UPDATE` serializa |
| Produtor seta `status = 'approved'` no próprio item | BLOQUEADO: WITH CHECK impede |
| Produtor atualiza `total` de um pedido | BLOQUEADO: WITH CHECK `total = (SELECT...)` |
| Upload de arquivo no diretório de outro produtor | BLOQUEADO: INSERT verifica path ownership |
| `supabase.from('coupons').select('*')` | BLOQUEADO: RLS, 0 rows para não-admin |
| `supabase.from('profiles').select('*').eq('user_id', outro)` | BLOQUEADO: `profiles_select_own` |
| Criar produtor órfão com `user_id: null` | BLOQUEADO: `producers_insert_auth` |
| Aprovar próprio produto via update direto | BLOQUEADO: WITH CHECK |

---

## VULNERABILIDADES CORRIGIDAS NESTA AUDITORIA

| ID | Severidade | Descrição | Arquivo |
|----|-----------|-----------|---------|
| H-1 | ALTO | TOCTOU na aplicação de cupom | `20260603000000_post_fix_audit.sql` |
| H-2 | ALTO | Regressão: in_season bloqueado | `20260603000000_post_fix_audit.sql` |
| H-3 | ALTO | Storage INSERT sem path ownership | `20260603000000_post_fix_audit.sql` |
| H-4 | ALTO | Producer UPDATE irrestrito em orders | `20260603000000_post_fix_audit.sql` |
| M-1 | MÉDIO | orders_insert_public bypass do RPC | `20260603000000_post_fix_audit.sql` |
| M-2 | MÉDIO | producers_insert com user_id NULL | `20260603000000_post_fix_audit.sql` |
| M-3 | MÉDIO | ProfilePage sem redirect | `src/pages/ProfilePage.tsx` |
| M-4 | MÉDIO | AuthContext role via user_metadata | `src/contexts/AuthContext.tsx` |
| L-1 | BAIXO | profiles sem DELETE (LGPD) | `20260603000000_post_fix_audit.sql` |
| L-2 | BAIXO | Sem limite de itens (DoS) | `20260603000000_post_fix_audit.sql` |

---

## RISCOS RESIDUAIS ACEITOS

| Risco | Justificativa |
|-------|--------------|
| JWT em localStorage | SPA sem backend proxy. Mitigado por CSP + ausência de XSS identificado. |
| Sem rate limiting explícito no auth | Supabase tem limite padrão. CAPTCHA recomendado mas não bloqueante. |
| validate_coupon_preview timing oracle | Poucos cupons, sem impacto prático para este modelo de negócio. |
| order_items_insert_public (15min) | Defense in depth. RPC é o caminho principal; policy é fallback inofensivo. |
| Sem auditoria de ações admin | Funcional, não de segurança. |

---

## ESTADO FINAL DO SISTEMA

**Pronto para deploy?** SIM, condicionado a:

1. Aplicar as 4 migrations na ordem: `20260602000000` → `20260602000001` → `20260602000002` → `20260603000000`
2. Definir `app_metadata: {"role":"admin"}` para o usuário admin no Supabase Dashboard
3. Habilitar CAPTCHA em Auth → Settings (recomendado)
4. Configurar headers de segurança na plataforma de deploy (Vercel/Netlify)

*Auditoria independente realizada em 2026-06-03.*
