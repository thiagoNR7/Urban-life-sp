-- ================================================================
-- Urban Life SP — Migration: Deploy Validation Fixes
-- Data: 2026-06-03
--
-- PROBLEMAS ENCONTRADOS NA VALIDAÇÃO FINAL DE DEPLOY:
--
-- 1. orders_update_producer: customer_address ausente do WITH CHECK
--    Produtor podia alterar o endereço de entrega do cliente.
--
-- 2. order_items_insert_public ainda ativa: após adoção de
--    create_order_secure(), insert direto em order_items é
--    desnecessário e representa superfície de ataque residual.
-- ================================================================

BEGIN;

-- ================================================================
-- FIX 1: orders_update_producer — adicionar customer_address
-- ================================================================

DROP POLICY IF EXISTS "orders_update_producer" ON orders;

CREATE POLICY "orders_update_producer"
  ON orders FOR UPDATE
  USING (
    EXISTS (
      SELECT 1
      FROM   order_items   oi
      JOIN   producer_items pi ON pi.id::text = oi.product_id::text
      JOIN   producers      pr ON pr.id::text = pi.producer_id::text
      WHERE  oi.order_id::text = orders.id::text
        AND  pr.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM   order_items   oi
      JOIN   producer_items pi ON pi.id::text = oi.product_id::text
      JOIN   producers      pr ON pr.id::text = pi.producer_id::text
      WHERE  oi.order_id::text = orders.id::text
        AND  pr.user_id = auth.uid()
    )
    -- Produtor só pode avançar o status do pedido
    AND status IN ('confirmed', 'preparing', 'delivering', 'delivered')
    -- Campos financeiros e PII são imutáveis pelo produtor
    AND total            = (SELECT o.total            FROM orders o WHERE o.id = orders.id)
    AND customer_name    = (SELECT o.customer_name    FROM orders o WHERE o.id = orders.id)
    AND customer_phone   = (SELECT o.customer_phone   FROM orders o WHERE o.id = orders.id)
    AND customer_address = (SELECT o.customer_address FROM orders o WHERE o.id = orders.id)
    AND customer_cep     = (SELECT o.customer_cep     FROM orders o WHERE o.id = orders.id)
    AND delivery_zone    = (SELECT o.delivery_zone    FROM orders o WHERE o.id = orders.id)
  );

-- ================================================================
-- FIX 2: Remover order_items_insert_public
-- Toda inserção de itens ocorre dentro de create_order_secure()
-- que é SECURITY DEFINER e não depende de RLS.
-- ================================================================

DROP POLICY IF EXISTS "order_items_insert_public" ON order_items;

-- ================================================================
-- VERIFICAÇÃO FINAL
-- ================================================================

DO $$
DECLARE
  v_count int;
BEGIN
  -- orders_update_producer deve existir
  SELECT COUNT(*) INTO v_count FROM pg_policies
  WHERE schemaname = 'public' AND tablename = 'orders' AND policyname = 'orders_update_producer';
  IF v_count = 0 THEN RAISE EXCEPTION 'ASSERT: orders_update_producer não existe'; END IF;

  -- order_items_insert_public deve ter sido removida
  SELECT COUNT(*) INTO v_count FROM pg_policies
  WHERE schemaname = 'public' AND tablename = 'order_items' AND policyname = 'order_items_insert_public';
  IF v_count > 0 THEN RAISE EXCEPTION 'ASSERT: order_items_insert_public ainda existe'; END IF;

  RAISE NOTICE '✓ Deploy validation fixes aplicados com sucesso.';
END $$;

COMMIT;
