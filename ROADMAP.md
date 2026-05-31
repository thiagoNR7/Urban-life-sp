# Roadmap — Urban Life SP: Produção

## Status atual
MVP funcional com bugs críticos corrigidos. Pronto para desenvolvimento das fases abaixo.

---

## Fase 1 — Segurança e Estabilidade (Semanas 1–2)
*Bloqueia o deploy em produção. Fazer antes de qualquer usuário real.*

### 1.1 Supabase RLS (Row Level Security)
Configurar políticas no banco para garantir isolamento de dados mesmo que o código falhe.

```sql
-- orders: usuário só vê os próprios pedidos
CREATE POLICY "user_own_orders" ON orders
  FOR ALL USING (auth.uid() = user_id);

-- order_items: apenas via pedidos do próprio usuário
CREATE POLICY "user_own_order_items" ON order_items
  FOR ALL USING (
    order_id IN (SELECT id FROM orders WHERE user_id = auth.uid())
  );

-- products: leitura pública, escrita apenas pelo produtor dono
CREATE POLICY "products_read" ON products FOR SELECT USING (true);
CREATE POLICY "products_write" ON products FOR ALL
  USING (producer_id IN (SELECT id FROM producers WHERE user_id = auth.uid()));

-- producers: leitura pública, escrita apenas pelo próprio
CREATE POLICY "producers_write" ON producers FOR ALL
  USING (user_id = auth.uid());

-- profiles: apenas o próprio usuário
CREATE POLICY "profiles_own" ON profiles
  FOR ALL USING (user_id = auth.uid());
```

### 1.2 Rotação de credenciais
- [ ] Rotacionar `VITE_SUPABASE_ANON_KEY` no painel do Supabase
- [ ] Verificar que `.env` está no `.gitignore` (já corrigido)
- [ ] Configurar variáveis no ambiente de deploy (Lovable/Vercel/Netlify)

### 1.3 Error Boundary global
Criar um componente de fallback para erros inesperados em produção.

```tsx
// src/components/ErrorBoundary.tsx
class ErrorBoundary extends React.Component {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError)
      return <div>Algo deu errado. <button onClick={() => location.reload()}>Recarregar</button></div>;
    return this.props.children;
  }
}
// Envolver <App /> no main.tsx
```

### 1.4 Validação de entrada no checkout
- [ ] Validar formato de CEP (8 dígitos)
- [ ] Validar formato de telefone
- [ ] Sanitizar campos de texto livre antes de salvar

---

## Fase 2 — Pagamento Real (Semanas 3–5)
*O fluxo atual só abre WhatsApp. Nenhuma transação é processada pelo sistema.*

### 2.1 Integrar gateway de pagamento
**Opção recomendada: MercadoPago (melhor para BR, sandbox gratuito)**

```
Alternativas: Stripe (suporte BRL), PagSeguro, Pagar.me
```

Fluxo esperado:
```
Cliente finaliza carrinho
  → Backend cria preferência de pagamento (MP API)
  → Redireciona para checkout MP
  → MP notifica via webhook (payment.approved)
  → Webhook atualiza orders.payment_status = 'paid'
  → Notificação enviada ao produtor
```

- [ ] Criar Edge Function no Supabase: `create-payment`
- [ ] Criar Edge Function no Supabase: `payment-webhook`
- [ ] Adicionar `payment_status`, `payment_id`, `payment_method` na tabela `orders`
- [ ] Atualizar `PaymentSuccessPage` para buscar status real do banco
- [ ] Remover o fluxo atual via WhatsApp (ou mantê-lo como fallback)

### 2.2 Salvar cupom e desconto no pedido
O campo `coupon_code` e `discount` existem na tabela mas não são salvos no insert atual.

```typescript
// CartPage.tsx — adicionar ao insert do pedido:
coupon_code: couponCode ?? null,
discount: discount,
```

---

## Fase 3 — Experiência do Usuário (Semanas 6–8)

### 3.1 Notificações em tempo real para consumidores
Hoje apenas o produtor recebe alertas. O consumidor não sabe que o status mudou.

- [ ] Supabase Realtime na `OrdersPage`: subscribe em `orders` filtrado por `user_id`
- [ ] Notificação push via Web Push API (ou apenas toast quando a tab está aberta)

### 3.2 Página de detalhe do pedido
Atualmente a lista de pedidos não tem uma tela de detalhe.

- [ ] Rota `/orders/:id`
- [ ] Timeline completa de status
- [ ] Botão de contato com o produtor
- [ ] Comprovante para download/impressão

### 3.3 Busca e filtros em produtos
`ProductsPage` não tem busca nem filtro por categoria/produtor.

- [ ] Campo de busca (filtra localmente por nome)
- [ ] Filtro por categoria (orgânico, convencional, etc.)
- [ ] Filtro por zona de entrega

### 3.4 Upload de imagens de produtos
Hoje os produtores inserem URL manualmente. Deveria ser upload direto.

- [ ] Supabase Storage bucket `product-images` (público, somente produtor escreve)
- [ ] Componente de upload com preview no `ProducerNewProduct`
- [ ] Redimensionamento automático via Supabase Image Transform

---

## Fase 4 — Infraestrutura e Observabilidade (Semanas 9–10)

### 4.1 Logging de erros
Sem logs, falhas em produção são invisíveis.

- [ ] Integrar **Sentry** (free tier suficiente para MVP)
  ```bash
  npm install @sentry/react
  ```
  ```typescript
  // main.tsx
  Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN, environment: "production" });
  ```
- [ ] Capturar erros de boundary + promises rejeitadas

### 4.2 Monitoramento de performance
- [ ] Supabase Dashboard: habilitar Query Performance Insights
- [ ] Adicionar índices nas queries mais frequentes:
  ```sql
  CREATE INDEX idx_orders_user_id ON orders(user_id);
  CREATE INDEX idx_order_items_order_id ON order_items(order_id);
  CREATE INDEX idx_order_items_product_id ON order_items(product_id);
  CREATE INDEX idx_products_producer_id ON products(producer_id);
  ```

### 4.3 Testes automatizados
O projeto tem Vitest configurado mas sem testes reais.

- [ ] Testes unitários das funções de negócio (formatação, validação de CEP, cálculo de frete)
- [ ] Testes de integração do `AuthContext` (mock do Supabase)
- [ ] Testes E2E com Playwright para o fluxo de checkout

### 4.4 CI/CD
- [ ] GitHub Actions: lint + build + test em cada PR
- [ ] Preview deploy automático para cada branch (Vercel/Netlify)
- [ ] Deploy em produção apenas na branch `main` após CI verde

---

## Fase 5 — Escalabilidade (Semanas 11–12)
*Relevante quando houver mais de 20 produtores ou 500 pedidos/mês.*

### 5.1 Tipagem completa do banco
Substituir todos os `any` pelos tipos gerados do Supabase:
```bash
npx supabase gen types typescript --project-id <id> > src/integrations/supabase/types.ts
```
Usar `Tables<"orders">`, `Tables<"products">`, etc. em vez de `any`.

### 5.2 Otimizar query de pedidos do produtor
Substituir as 2 queries sequenciais por uma única com join:
```typescript
await supabase
  .from("order_items")
  .select(`
    *,
    orders(id, total, status, created_at, delivery_address),
    products!inner(name, image_url, producer_id)
  `)
  .eq("products.producer_id", producerId)
```

### 5.3 Paginação
- [ ] `OrdersPage`: paginação ou scroll infinito (hoje carrega tudo)
- [ ] `ProductsPage`: paginação do catálogo
- [ ] `ProducerOrders`: paginação por status

### 5.4 Cache e CDN
- [ ] Configurar headers de cache para assets estáticos
- [ ] Imagens de produtos via Supabase Storage + CDN integrado
- [ ] Configurar `staleTime` adequado no React Query por recurso

---

## Prioridade resumida

| Fase | O que desbloqueia | Prazo sugerido |
|------|------------------|----------------|
| **1 — Segurança** | Deploy seguro, LGPD | Semanas 1–2 |
| **2 — Pagamento** | Receita real | Semanas 3–5 |
| **3 — UX** | Retenção de usuários | Semanas 6–8 |
| **4 — Infra** | Operação sustentável | Semanas 9–10 |
| **5 — Escala** | Crescimento | Semanas 11–12 |

**Não avançar para Fase 2 sem a Fase 1 concluída.**
