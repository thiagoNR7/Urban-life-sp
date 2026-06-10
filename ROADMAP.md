# ROADMAP — Urban Life SP: Segurança e Prontidão para Produção

> Auditoria realizada em 2026-06-01. Baseada em análise completa do código-fonte,
> migrations SQL, configurações de ambiente e arquitetura do sistema.

---

## RELATÓRIO DE SEGURANÇA

### RESUMO EXECUTIVO

O sistema **não está pronto para receber clientes reais** no estado atual.
Existem 5 vulnerabilidades críticas que permitem desde manipulação de preços
até escalada de privilégios para qualquer usuário autenticado.
Todas as vulnerabilidades críticas e altas devem ser corrigidas antes do deploy.

---

## VULNERABILIDADES CRÍTICAS

> Impedem deploy em produção. Bloqueiam operação segura com dados reais.

---

### C-1 · Escalada de Privilégios via user_metadata

**Gravidade:** CRÍTICO  
**Arquivo:** `supabase/migrations/20260511000000_guest_orders.sql` (linhas 247–308) e
`supabase/migrations/20260518000001_rls_producer_items.sql` (linhas 35–102)

**Problema:** As policies RLS de admin verificam `user_metadata`:
```sql
(auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
```
Porém `user_metadata` é **gravável por qualquer usuário autenticado** via:
```js
supabase.auth.updateUser({ data: { role: 'admin' } })
```
Qualquer usuário cadastrado pode executar isso no console do browser e
instantaneamente obter acesso admin a **todos os pedidos**, **todos os produtos**
e **todas as operações de escrita admin** no banco de dados — mesmo sem acessar
a rota `/admin` (que usa `app_metadata`, protegida corretamente no frontend).

**Impacto:** Leitura de todos os pedidos (dados pessoais de todos os clientes),
aprovação de qualquer produto, exclusão de pedidos, acesso à receita de produtores.

**Correção obrigatória:** Substituir nas policies a verificação de `user_metadata`
por `app_metadata` (somente gravável pelo service role) ou uma tabela `user_roles`
com RLS. O `app_metadata` só pode ser definido via Supabase Dashboard ou
via Service Role Key — nunca pelo cliente.

```sql
-- ERRADO (vulnerável):
(auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'

-- CORRETO:
(auth.jwt() -> 'app_metadata') ->> 'role' = 'admin'
```

---

### C-2 · Manipulação de Preço no Checkout

**Gravidade:** CRÍTICO  
**Arquivo:** `src/pages/CartPage.tsx` (linhas 301–307) e `src/contexts/CartContext.tsx`

**Problema:** O preço dos itens e o total do pedido são calculados **100% no frontend**
e enviados diretamente ao banco sem nenhuma validação server-side:
```ts
// CartContext.tsx — preço vem do objeto passado pelo componente
const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

// CartPage.tsx — preço do item enviado sem verificação
const orderItems = items.map((item) => ({
  price: item.price,  // ← valor controlado pelo cliente
  ...
}));
```
Os preços das cestas estão hardcoded em `AssembleBasketPage.tsx` (`basketConfig`).
Um usuário pode manipular o estado do carrinho no console ou com DevTools
e finalizar um pedido de R$129,90 por R$0,01.

**Correção obrigatória:** Criar uma Edge Function no Supabase que recebe os
`product_id`s e quantidades, busca os preços no banco e calcula o total
server-side. O frontend nunca deve enviar preços — apenas IDs e quantidades.

---

### C-3 · Produtor Pode Auto-Aprovar Seus Próprios Produtos

**Gravidade:** CRÍTICO  
**Arquivo:** `supabase/migrations/20260518000001_rls_producer_items.sql` (linhas 79–95)

**Problema:** A policy `producer_items_update_producer` permite que o produtor
atualize qualquer coluna dos seus itens, **incluindo `status`**:
```sql
CREATE POLICY "producer_items_update_producer"
ON producer_items FOR UPDATE
USING (EXISTS (SELECT 1 FROM producers p
  WHERE p.id = producer_items.producer_id AND p.user_id = auth.uid()))
WITH CHECK (...mesma condição...);
```
Um produtor com um produto recusado pode executar:
```js
supabase.from('producer_items').update({ status: 'approved' }).eq('id', meuProdutoId)
```
E o produto aparece imediatamente no site sem curadoria.

**Correção:** Adicionar `WITH CHECK` que impeça alteração da coluna `status`:
```sql
WITH CHECK (
  EXISTS (...ownership check...) AND
  status = (SELECT status FROM producer_items WHERE id = producer_items.id)
);
```
Ou criar uma coluna separada `draft_*` para edições pendentes.

---

### C-4 · Cupom com max_uses Nunca é Decrementado

**Gravidade:** CRÍTICO  
**Arquivo:** `src/components/cart/CouponInput.tsx`

**Problema:** O componente verifica `current_uses >= max_uses` mas **nunca
incrementa `current_uses`** ao aplicar um cupom. A contagem de uso é sempre
a mesma e qualquer cupom com `max_uses: 1` pode ser usado infinitamente.

**Correção:** Incrementar `current_uses` ao confirmar o pedido (não ao aplicar
o cupom, pois o usuário pode abandonar o carrinho):
```sql
-- Edge Function ou RPC chamado ao inserir o pedido:
UPDATE coupons SET current_uses = current_uses + 1
WHERE code = $1 AND active = true AND current_uses < max_uses;
```

---

### C-5 · Policy RLS usa Função Inexistente

**Gravidade:** CRÍTICO  
**Arquivo:** `supabase/migrations/20260601000000_basket_personalization.sql` (linhas 49–65)

**Problema:** As policies das tabelas `basket_swap_config` e `weekly_fresh_products`
usam `has_role('admin', auth.uid())`, que **não é uma função nativa do Supabase/PostgreSQL**:
```sql
USING (has_role('admin', auth.uid()))  -- função não existe!
```
Isso fará a migration falhar em produção ou bloquear todas as operações nessas tabelas.

**Correção:** Substituir pela verificação correta de `app_metadata`:
```sql
USING ((auth.jwt() -> 'app_metadata') ->> 'role' = 'admin')
```

---

## VULNERABILIDADES ALTAS

> Devem ser corrigidas antes do lançamento para clientes.

---

### A-1 · Storage: Qualquer Usuário Autenticado Pode Sobrescrever Arquivos de Outros

**Gravidade:** ALTO  
**Arquivo:** `supabase/migrations/20260518000000_storage_producer_images.sql` (linhas 56–68)

**Problema:** As policies de UPDATE e DELETE no bucket `producer-images` permitem
que **qualquer usuário autenticado** apague ou sobrescreva qualquer arquivo:
```sql
CREATE POLICY "storage_producer_images_update"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'producer-images');  -- sem verificação de dono!
```

**Correção:**
```sql
-- UPDATE: apenas o dono do arquivo
USING (
  bucket_id = 'producer-images'
  AND (storage.foldername(name))[1] = 'producers'
  AND (storage.foldername(name))[2] = auth.uid()::text
);
```

---

### A-2 · ProducerRevenue Expõe Dados Pessoais Completos dos Clientes

**Gravidade:** ALTO  
**Arquivo:** `src/components/producer/ProducerRevenue.tsx` (linha 27)

**Problema:**
```ts
const { data: orderItems } = await supabase
  .from("order_items")
  .select("*, orders(*)")  // ← retorna TODOS os campos do pedido
  .in("product_id", productIds);
```
Retorna para o produtor: `customer_name`, `customer_phone`, `customer_address`,
`customer_cep` — todos os dados de contato de todos os clientes que compraram
seus produtos. O produtor pode exportar/guardar esses dados sem controle.

**Correção:** Limitar os campos retornados da relação:
```ts
.select("quantity, price, orders(id, total, status, created_at, delivery_zone)")
```

---

### A-3 · Pedidos São Sempre Criados com user_id = null

**Gravidade:** ALTO  
**Arquivo:** `src/pages/CartPage.tsx` (linha 287)

**Problema:**
```ts
user_id: null,  // hardcoded — mesmo para usuários logados
```
Resultado: `OrdersPage` consulta por `user_id = user.id` mas todos os pedidos
têm `user_id = null`. **Clientes logados nunca veem seus próprios pedidos.**
Isso quebra a feature de histórico e a fidelização.

**Correção:**
```ts
user_id: session?.user?.id ?? null,
```
E adicionar policy RLS para clientes:
```sql
CREATE POLICY "orders_select_own"
ON orders FOR SELECT
USING (user_id = auth.uid());
```

---

### A-4 · Tabela `profiles` sem RLS Visível

**Gravidade:** ALTO  
**Arquivo:** `src/pages/ProfilePage.tsx`

**Problema:** Não há migration configurando RLS na tabela `profiles`. Se RLS
não estiver habilitado, qualquer usuário pode ler e atualizar o perfil de qualquer
outro usuário (telefone, endereço, CEP).

**Verificação no Supabase Dashboard:** `Database → Tables → profiles → RLS`.

**Correção (migration necessária):**
```sql
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON profiles FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
```

---

### A-5 · Tabela `coupons` sem RLS Visível

**Gravidade:** ALTO  
**Arquivo:** `src/components/cart/CouponInput.tsx` (linha 26)

**Problema:** `select("*")` na tabela `coupons` sem RLS ativa retorna todos
os cupons para qualquer visitante — incluindo cupons internos, de parceiros,
ou com desconto total. Permite enumeração de todos os códigos.

**Correção:**
```sql
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;

-- Leitura pública apenas de campos não-sensíveis (verificar via RPC ou function)
-- Ou: bloquear SELECT direto e usar uma Edge Function para validar cupons
CREATE POLICY "coupons_select_active" ON coupons FOR SELECT
  USING (active = true);  -- ao menos esconde cupons desativados
```

---

### A-6 · OrdersPage Referencia Tabela Inexistente

**Gravidade:** ALTO  
**Arquivo:** `src/pages/OrdersPage.tsx` (linha 79)

**Problema:**
```ts
.select("*, products(name, image_url, sku_type)")
```
A tabela `products` não existe no banco. A tabela real é `producer_items`.
Esta query falha silenciosamente — os itens dos pedidos nunca são exibidos.

**Correção:**
```ts
.select("*, producer_items(name, image_url)")
```

---

### A-7 · Clientes Não Têm Policy RLS para Ler Seus Próprios Pedidos

**Gravidade:** ALTO  
**Arquivo:** `supabase/migrations/20260511000000_guest_orders.sql`

**Problema:** As policies de `SELECT` em `orders` cobrem apenas admin e produtor.
Não existe policy `orders_select_own` para o cliente ver seus próprios pedidos.
Combinado com A-3 (user_id = null), isso quebra completamente a UX de pedidos.

**Correção:** Ver A-3 acima (adicionar policy + corrigir user_id no insert).

---

### A-8 · PersonalizationPanel Não Persiste Dados no Banco

**Gravidade:** ALTO (funcional)  
**Arquivo:** `src/pages/AdminPanel.tsx` (linhas 146–274)

**Problema:** O painel de personalização do admin usa apenas `useState` — ao recarregar
a página, todas as configurações de trocas e frescos da semana são perdidas.
As tabelas `basket_swap_config` e `weekly_fresh_products` existem mas nunca
são consultadas ou gravadas pelo frontend.

**Correção:** Implementar queries `useQuery` para carregar config do banco e
`useMutation` para salvar as alterações (após corrigir C-5).

---

## VULNERABILIDADES MÉDIAS

> Corrigir antes ou logo após lançamento inicial.

---

### M-1 · JWT Armazenado em localStorage (XSS)

**Gravidade:** MÉDIO  
**Arquivo:** `src/integrations/supabase/client.ts`

O Supabase por padrão armazena o JWT em `localStorage`, acessível por qualquer
JavaScript na página. Em caso de XSS, o token pode ser roubado.

**Melhoria:** Configurar `persistSession` com `storage` customizado usando
`httpOnly cookies` via um proxy server, ou ao menos documentar o risco e
implementar CSP rigoroso para mitigar XSS.

---

### M-2 · Nenhum Header de Segurança

**Gravidade:** MÉDIO  
**Arquivo:** `vite.config.ts` (não configurado)

O build não configura nenhum header de segurança. Em produção, o servidor
(Vercel/Netlify/etc.) deve configurar:
- `Content-Security-Policy`
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy`

---

### M-3 · console.error Expõe Estrutura do Banco

**Gravidade:** MÉDIO  
**Arquivo:** `src/pages/CartPage.tsx` (linhas 291–298 e 355–361)

```ts
console.error("Erro no insert de orders:", {
  message: orderError.message,
  details: orderError.details,
  hint:    orderError.hint,
  code:    orderError.code,  // ← expõe código de erro PostgreSQL
});
```
Em produção, isso não deve aparecer no console do browser. Usar Sentry ou similar.

---

### M-4 · Sem Rate Limiting nas Rotas de Auth

**Gravidade:** MÉDIO**

O Supabase tem rate limiting padrão mas não está configurado explicitamente.
Recomendado: habilitar CAPTCHA (hCaptcha) no Supabase Auth Settings para
signup e login para evitar brute force e criação de contas em massa.

---

### M-5 · Sem Política de Força de Senha

**Gravidade:** MÉDIO  
**Arquivo:** `src/pages/AuthPage.tsx` (linha 103)

O único controle é `minLength={8}` no HTML, contornável via API. O Supabase
permite configurar `Password strength` no Dashboard (Auth → Settings →
Password Strength). Recomendado: pelo menos "medium" (letras + números).

---

### M-6 · AdminPanel Consulta Todos os Itens Mesmo sem Confirmar Role

**Gravidade:** MÉDIO  
**Arquivo:** `src/pages/AdminPanel.tsx` (linhas 796–810)

```ts
enabled: !!user && !authLoading,  // consulta quando auth carrega, não quando role = 'admin'
```
Para um usuário comum, a query dispara e retorna vazio (graças ao RLS), mas
gera uma requisição desnecessária. Mudar para `enabled: !!user && role === 'admin'`.

---

## VULNERABILIDADES BAIXAS

> Melhorias recomendadas para hardening.

---

- **B-1:** Sem log de auditoria de ações admin (aprovar/recusar produto, alterar status de pedido).
- **B-2:** Sem suporte a 2FA/MFA (Supabase tem suporte nativo — habilitar para admins).
- **B-3:** Composições das cestas hardcoded no frontend (`AssembleBasketPage.tsx`) — não gerenciáveis pelo admin sem deploy.
- **B-4:** WhatsApp number exposto no bundle JS (aceitável para anon key, mas documentar).
- **B-5:** Sem paginação em listagens (pedidos, produtos) — pode causar timeout com volume.
- **B-6:** `uniqueFileName` usa `Math.random()` em vez de `crypto.randomUUID()` — menos entropia.
- **B-7:** Sem validação de tipo MIME no upload além do `accept` HTML (contornável).
- **B-8:** A tabela `producers` tem `user_id IS NULL` permitido no insert (`producers_insert_auth`) — um produtor poderia criar um perfil órfão sem vínculo de usuário.

---

## ANÁLISE POR TABELA — STATUS RLS

| Tabela | RLS Habilitado | Policies | Status |
|--------|---------------|----------|--------|
| `orders` | Sim (migration) | INSERT public, SELECT admin/produtor | FALHA: sem SELECT para cliente próprio |
| `order_items` | Sim (migration) | INSERT 15min, SELECT admin/produtor | FALHA: sem SELECT para cliente |
| `producers` | Sim (migration) | SELECT público, UPDATE próprio/admin | OK (producers_select_public expõe dados — por design) |
| `producer_items` | Sim (migration) | Completo | FALHA: produtor pode mudar status |
| `producer_item_images` | Sim (migration) | Completo | OK |
| `profiles` | DESCONHECIDO | DESCONHECIDO | VERIFICAR no dashboard |
| `coupons` | DESCONHECIDO | DESCONHECIDO | VERIFICAR no dashboard |
| `delivery_zones` | DESCONHECIDO | DESCONHECIDO | OK se somente leitura pública |
| `basket_swap_config` | Sim (migration) | QUEBRADO (has_role inválido) | FALHA |
| `weekly_fresh_products` | Sim (migration) | QUEBRADO (has_role inválido) | FALHA |

**TODAS as policies admin usam `user_metadata` (vulnerável) — devem migrar para `app_metadata`.**

---

---

## PLANO DE CORREÇÃO — ROADMAP DE SEGURANÇA

---

## Fase 1 — Segurança Crítica (Semanas 1–2)

*Nenhum usuário real deve acessar o sistema antes desta fase estar concluída.*

### 1.1 Corrigir Escalada de Privilégios (C-1)

Criar nova migration que substitui TODAS as policies admin:

```sql
-- migration: 20260610000000_fix_admin_role_check.sql

-- orders
DROP POLICY IF EXISTS "orders_select_admin"  ON orders;
DROP POLICY IF EXISTS "orders_update_admin"  ON orders;
DROP POLICY IF EXISTS "orders_delete_admin"  ON orders;

CREATE POLICY "orders_select_admin" ON orders FOR SELECT
  USING ((auth.jwt() -> 'app_metadata') ->> 'role' = 'admin');

CREATE POLICY "orders_update_admin" ON orders FOR UPDATE
  USING ((auth.jwt() -> 'app_metadata') ->> 'role' = 'admin');

CREATE POLICY "orders_delete_admin" ON orders FOR DELETE
  USING ((auth.jwt() -> 'app_metadata') ->> 'role' = 'admin');

-- Repetir para order_items, producer_items, producer_item_images
```

Definir role admin via Supabase Dashboard → Authentication → Users → Edit user
→ "Raw app_meta_data": `{"role": "admin"}`

- [ ] Criar migration `20260610000000_fix_admin_role_check.sql`
- [ ] Aplicar migration no Supabase
- [ ] Confirmar que usuário admin acessa painel
- [ ] Confirmar que usuário comum NÃO consegue admin ops via API

### 1.2 Validação de Preço Server-Side (C-2)

Criar Edge Function `validate-order` no Supabase:

```typescript
// supabase/functions/validate-order/index.ts
// Recebe: { items: [{product_id, sku_type, quantity}], coupon_code?, delivery_zone }
// Busca preços no banco
// Calcula total
// Insere pedido e order_items
// Retorna order_id
```

- [ ] Criar Edge Function `validate-order`
- [ ] Remover preços do CartContext (manter apenas product_id + sku_type + quantity)
- [ ] Substituir insert direto em CartPage pela chamada à função
- [ ] Adicionar tabela de preços por SKU no banco (admin configurável)

### 1.3 Bloquear Auto-Aprovação de Produtos (C-3)

```sql
-- migration: 20260610000001_fix_producer_item_update.sql

DROP POLICY IF EXISTS "producer_items_update_producer" ON producer_items;

CREATE POLICY "producer_items_update_producer"
ON producer_items FOR UPDATE
USING (
  EXISTS (SELECT 1 FROM producers p
    WHERE p.id = producer_items.producer_id AND p.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM producers p
    WHERE p.id = producer_items.producer_id AND p.user_id = auth.uid())
  AND status = (SELECT status FROM producer_items WHERE id = producer_items.id)
);
```

- [ ] Criar e aplicar migration

### 1.4 Corrigir Contagem de Uso de Cupons (C-4)

```sql
-- Adicionar ao insert do pedido (via Edge Function de validação):
UPDATE coupons
  SET current_uses = current_uses + 1
WHERE code = $coupon_code
  AND active = true
  AND (max_uses IS NULL OR current_uses < max_uses);
```

- [ ] Implementar incremento de uso na Edge Function `validate-order`
- [ ] Testar idempotência (cupom não deve ser incrementado em erros de rollback)

### 1.5 Corrigir Policies de basket_swap_config (C-5)

```sql
-- migration: 20260610000002_fix_personalization_rls.sql

DROP POLICY IF EXISTS "Admins can manage swap config" ON basket_swap_config;
DROP POLICY IF EXISTS "Admins can manage weekly products" ON weekly_fresh_products;

CREATE POLICY "Admins can manage swap config"
  ON basket_swap_config FOR ALL
  USING ((auth.jwt() -> 'app_metadata') ->> 'role' = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata') ->> 'role' = 'admin');

CREATE POLICY "Admins can manage weekly products"
  ON weekly_fresh_products FOR ALL
  USING ((auth.jwt() -> 'app_metadata') ->> 'role' = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata') ->> 'role' = 'admin');
```

- [ ] Criar e aplicar migration

### 1.6 Corrigir Storage Policies (A-1)

```sql
-- migration: 20260610000003_fix_storage_policies.sql

DROP POLICY IF EXISTS "storage_producer_images_update" ON storage.objects;
DROP POLICY IF EXISTS "storage_producer_images_delete" ON storage.objects;

CREATE POLICY "storage_producer_images_update"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'producer-images'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

CREATE POLICY "storage_producer_images_delete"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'producer-images'
  AND (storage.foldername(name))[2] = auth.uid()::text
);
```

- [ ] Criar e aplicar migration

### 1.7 RLS em profiles e coupons (A-4, A-5)

```sql
-- migration: 20260610000004_rls_profiles_coupons.sql

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON profiles FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;

-- Apenas admin gerencia cupons, mas validação é via RPC/Edge Function
CREATE POLICY "coupons_select_admin" ON coupons FOR SELECT
  USING ((auth.jwt() -> 'app_metadata') ->> 'role' = 'admin');

CREATE POLICY "coupons_all_admin" ON coupons FOR ALL
  USING ((auth.jwt() -> 'app_metadata') ->> 'role' = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata') ->> 'role' = 'admin');
```

- [ ] Criar e aplicar migration
- [ ] Mover validação de cupom para Edge Function (não acesso direto à tabela)

### 1.8 Corrigir user_id no Pedido + Policy SELECT Cliente (A-3, A-7)

```ts
// CartPage.tsx — linha 287:
user_id: session?.user?.id ?? null,
```

```sql
-- migration: 20260610000005_orders_select_own.sql
CREATE POLICY "orders_select_own"
ON orders FOR SELECT
USING (user_id IS NOT NULL AND user_id = auth.uid());

CREATE POLICY "order_items_select_own"
ON order_items FOR SELECT
USING (
  EXISTS (SELECT 1 FROM orders o
    WHERE o.id = order_items.order_id AND o.user_id = auth.uid())
);
```

- [ ] Corrigir CartPage.tsx
- [ ] Criar e aplicar migration

### 1.9 Corrigir OrdersPage (A-6)

```ts
// OrdersPage.tsx — linha 79:
.select("*, producer_items(name, image_url)")
```

- [ ] Corrigir referência de tabela

### 1.10 Limitar Dados Expostos ao Produtor (A-2)

```ts
// ProducerRevenue.tsx — linha 27:
.select("quantity, price, orders(id, total, status, created_at, delivery_zone)")
```

- [ ] Remover `orders(*)` e limitar campos retornados

---

## Fase 2 — Segurança Alta (Semana 3)

### 2.1 Bloquear Query Admin Antes de Confirmar Role

```ts
// AdminPanel.tsx — linha 808:
enabled: !!user && role === 'admin',
```

### 2.2 Implementar PersonalizationPanel com Banco

- [ ] Adicionar `useQuery` para `basket_swap_config` e `weekly_fresh_products`
- [ ] Adicionar `useMutation` para salvar configurações
- [ ] Testar após correção da C-5

### 2.3 Habilitar CAPTCHA no Supabase Auth

- [ ] Supabase Dashboard → Authentication → Settings → Enable CAPTCHA (hCaptcha)
- [ ] Adicionar variável `VITE_HCAPTCHA_SITE_KEY` ao ambiente

### 2.4 Política de Força de Senha

- [ ] Supabase Dashboard → Auth → Settings → Password Strength → Medium ou Strong

### 2.5 Remover console.error com Detalhes do Banco

```ts
// CartPage.tsx — substituir:
console.error("Erro:", error);  // mínimo

// Ou integrar Sentry:
Sentry.captureException(error);
```

---

## Fase 3 — Melhorias de Segurança (Semana 4)

### 3.1 Headers de Segurança

Configurar no Vercel/Netlify (`vercel.json` ou `netlify.toml`):

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Content-Security-Policy",
          "value": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' https://wxkgppnjdswviinwrdix.supabase.co data: blob:; connect-src 'self' https://wxkgppnjdswviinwrdix.supabase.co wss://wxkgppnjdswviinwrdix.supabase.co" }
      ]
    }
  ]
}
```

### 3.2 Integração com Sentry

```bash
npm install @sentry/react
```

```ts
// main.tsx
Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  integrations: [Sentry.browserTracingIntegration()],
  tracesSampleRate: 0.1,
});
```

### 3.3 Audit Log de Ações Admin

```sql
CREATE TABLE admin_audit_log (
  id         uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id   uuid REFERENCES auth.users(id),
  action     text NOT NULL,
  table_name text,
  record_id  uuid,
  details    jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE admin_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audit_insert_admin" ON admin_audit_log FOR INSERT
  WITH CHECK ((auth.jwt() -> 'app_metadata') ->> 'role' = 'admin');

CREATE POLICY "audit_select_admin" ON admin_audit_log FOR SELECT
  USING ((auth.jwt() -> 'app_metadata') ->> 'role' = 'admin');
```

### 3.4 Habilitar 2FA para Admins

- [ ] Supabase Dashboard → Auth → Settings → Multi-Factor Authentication → Enable TOTP

---

## Fase 4 — Hardening para Escala (Semanas 5–6)

### 4.1 Pagamento Real via Edge Function

Ver seção anterior do roadmap (Fase 2 original).
O fluxo de pagamento real resolve o problema de preço server-side.

### 4.2 Composições de Cestas Gerenciáveis pelo Admin

- [ ] Tabela `basket_compositions` no banco
- [ ] Admin pode editar quais produtos compõem cada cesta
- [ ] AssembleBasketPage lê do banco em vez de constante hardcoded

### 4.3 Testes de Segurança Automatizados

- [ ] Teste: usuário comum não consegue fazer `updateUser({ data: { role: 'admin' } })` e acessar dados admin
- [ ] Teste: produtor não consegue aprovar seus próprios produtos
- [ ] Teste: preço do pedido no banco difere do preço manipulado no frontend

### 4.4 Backups e Recovery

- [ ] Habilitar Point-in-Time Recovery no Supabase (plano Pro)
- [ ] Documentar procedimento de recovery
- [ ] Testar restore mensal

---

## Checklist de Deploy — Bloqueadores

Antes de colocar qualquer cliente real, confirmar todos os itens:

- [ ] **C-1** — Todas as policies admin usam `app_metadata` (não `user_metadata`)
- [ ] **C-2** — Preços validados server-side (Edge Function ou RPC)
- [ ] **C-3** — Produtor não pode mudar `status` dos seus próprios itens
- [ ] **C-4** — `current_uses` incrementado ao confirmar pedido
- [ ] **C-5** — `has_role()` removido das policies de personalização
- [ ] **A-1** — Storage policies restringem update/delete ao dono do arquivo
- [ ] **A-2** — ProducerRevenue não expõe dados pessoais de clientes
- [ ] **A-3** — `user_id` preenchido no insert do pedido para usuários logados
- [ ] **A-4** — RLS habilitado em `profiles`
- [ ] **A-5** — RLS habilitado em `coupons` (sem SELECT público direto)
- [ ] **A-6** — OrdersPage referencia `producer_items` (não `products`)
- [ ] **A-7** — Policy `orders_select_own` criada para clientes

---

## Prioridade Consolidada

| Fase | Foco | Bloqueio de Deploy | Prazo |
|------|------|--------------------|-------|
| **1 — Segurança Crítica** | C-1 a C-5, A-1 a A-8 | SIM | Semanas 1–2 |
| **2 — Segurança Alta** | Rate limiting, CAPTCHA, senha | Recomendado | Semana 3 |
| **3 — Melhorias** | Headers, Sentry, Audit Log | Não | Semana 4 |
| **4 — Hardening** | Pagamento, testes, backups | Não | Semanas 5–6 |

**Não fazer deploy com usuários reais antes de concluir a Fase 1.**
