-- ================================================================
-- Urban Life SP — Migration: Basket Prices (Server-Side Validation)
-- Data: 2026-06-02
--
-- VULNERABILIDADE CORRIGIDA:
--   C-2: Preço do pedido manipulável pelo cliente
--   C-4: Cupom max_uses nunca decrementado
--
-- Cria:
--   1. Tabela basket_prices (fonte única de verdade para preços)
--   2. Função create_order_secure() — valida preços e cupom no servidor
--      e cria pedido + itens em uma única transação
--
-- CORREÇÃO (2026-06-03):
--   PostgreSQL não aceita NOT NULL em parâmetros de função.
--   Removido NOT NULL de todos os parâmetros; validação equivalente
--   adicionada no corpo da função com RAISE EXCEPTION explícito.
-- ================================================================

BEGIN;

-- ================================================================
-- 1. Tabela de preços das cestas
-- ================================================================

CREATE TABLE IF NOT EXISTS basket_prices (
  id         uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  sku_type   text          NOT NULL UNIQUE,
  label      text          NOT NULL,
  price      numeric(10,2) NOT NULL CHECK (price > 0),
  active     boolean       NOT NULL DEFAULT true,
  updated_at timestamptz   DEFAULT now()
);

INSERT INTO basket_prices (sku_type, label, price) VALUES
  ('cesta_pequena', 'Cesta Pequena', 59.90),
  ('cesta_media',   'Cesta Média',   89.90),
  ('mix_curado',    'Cesta Grande',  129.90)
ON CONFLICT (sku_type) DO UPDATE SET
  price      = EXCLUDED.price,
  label      = EXCLUDED.label,
  updated_at = now();

ALTER TABLE basket_prices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "basket_prices_select_public" ON basket_prices;
DROP POLICY IF EXISTS "basket_prices_all_admin"     ON basket_prices;

CREATE POLICY "basket_prices_select_public"
  ON basket_prices FOR SELECT
  USING (active = true);

CREATE POLICY "basket_prices_all_admin"
  ON basket_prices FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- ================================================================
-- 2. Taxa de entrega por zona (move valor do frontend para o banco)
-- ================================================================

ALTER TABLE delivery_zones ADD COLUMN IF NOT EXISTS delivery_fee numeric(10,2);

UPDATE delivery_zones SET delivery_fee = CASE zone_name
  WHEN 'Centro'      THEN 7.00
  WHEN 'Zona Norte'  THEN 8.00
  WHEN 'Zona Leste'  THEN 9.00
  WHEN 'Zona Sul'    THEN 8.00
  WHEN 'Zona Oeste'  THEN 10.00
  ELSE 8.00
END
WHERE delivery_fee IS NULL;

-- ================================================================
-- 3. Função segura de criação de pedido
--    SECURITY DEFINER: executa como owner (bypass RLS para INSERT),
--    mas valida tudo internamente.
--    auth.uid() disponível via JWT dentro da função.
--
--    NOTA: PostgreSQL não suporta NOT NULL em parâmetros de função.
--    A obrigatoriedade é garantida pelas validações no corpo abaixo.
-- ================================================================

CREATE OR REPLACE FUNCTION create_order_secure(
  p_items          jsonb,
  p_coupon_code    text DEFAULT NULL,
  p_customer_name  text DEFAULT NULL,
  p_customer_phone text DEFAULT NULL,
  p_customer_addr  text DEFAULT NULL,
  p_customer_cep   text DEFAULT NULL,
  p_delivery_addr  text DEFAULT NULL,
  p_delivery_zone  text DEFAULT NULL,
  p_delivery_date  text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id   uuid;
  v_item       jsonb;
  v_sku        text;
  v_price      numeric;
  v_subtotal   numeric := 0;
  v_fee        numeric := 0;
  v_discount   numeric := 0;
  v_total      numeric;
  v_coupon     record;
  v_qty        integer;
BEGIN
  -- ── Validar presença dos campos obrigatórios ──────────────────
  -- (substitui NOT NULL nos parâmetros, que é inválido em PostgreSQL)

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Nenhum item no pedido';
  END IF;

  IF p_customer_name IS NULL OR trim(p_customer_name) = '' THEN
    RAISE EXCEPTION 'Nome do cliente é obrigatório';
  END IF;

  IF p_customer_phone IS NULL OR trim(p_customer_phone) = '' THEN
    RAISE EXCEPTION 'Telefone é obrigatório';
  END IF;

  IF p_customer_addr IS NULL OR trim(p_customer_addr) = '' THEN
    RAISE EXCEPTION 'Endereço é obrigatório';
  END IF;

  IF p_customer_cep IS NULL OR trim(p_customer_cep) = '' THEN
    RAISE EXCEPTION 'CEP é obrigatório';
  END IF;

  IF p_delivery_addr IS NULL OR trim(p_delivery_addr) = '' THEN
    RAISE EXCEPTION 'Endereço de entrega é obrigatório';
  END IF;

  IF p_delivery_zone IS NULL OR trim(p_delivery_zone) = '' THEN
    RAISE EXCEPTION 'Zona de entrega é obrigatória';
  END IF;

  -- ── Validar formato dos campos ────────────────────────────────

  IF char_length(trim(p_customer_name)) < 2 THEN
    RAISE EXCEPTION 'Nome do cliente inválido';
  END IF;

  IF char_length(regexp_replace(p_customer_phone, '[^0-9]', '', 'g')) < 10 THEN
    RAISE EXCEPTION 'Telefone inválido';
  END IF;

  IF regexp_replace(p_customer_cep, '[^0-9]', '', 'g') !~ '^\d{8}$' THEN
    RAISE EXCEPTION 'CEP inválido';
  END IF;

  -- ── Calcular subtotal com preços do banco ─────────────────────

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_sku := v_item ->> 'sku_type';
    v_qty := COALESCE((v_item ->> 'quantity')::integer, 1);

    IF v_qty < 1 OR v_qty > 10 THEN
      RAISE EXCEPTION 'Quantidade inválida para item %', v_sku;
    END IF;

    SELECT price INTO v_price
    FROM basket_prices
    WHERE sku_type = v_sku AND active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Tipo de cesta inválido: %', v_sku;
    END IF;

    v_subtotal := v_subtotal + v_price * v_qty;
  END LOOP;

  -- ── Taxa de entrega (do banco) ────────────────────────────────

  SELECT COALESCE(delivery_fee, 8.00) INTO v_fee
  FROM delivery_zones
  WHERE zone_name = p_delivery_zone AND active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Zona de entrega inválida: %', p_delivery_zone;
  END IF;

  -- ── Validar e aplicar cupom ───────────────────────────────────

  IF p_coupon_code IS NOT NULL AND trim(p_coupon_code) != '' THEN
    SELECT * INTO v_coupon
    FROM coupons
    WHERE code         = upper(trim(p_coupon_code))
      AND active       = true
      AND (expires_at  IS NULL OR expires_at > now())
      AND (max_uses    IS NULL OR current_uses < max_uses)
      AND (min_order   IS NULL OR v_subtotal >= min_order);

    IF FOUND THEN
      IF v_coupon.discount_percent IS NOT NULL AND v_coupon.discount_percent > 0 THEN
        v_discount := round(v_subtotal * (v_coupon.discount_percent / 100.0), 2);
      ELSIF v_coupon.discount_amount IS NOT NULL AND v_coupon.discount_amount > 0 THEN
        v_discount := LEAST(v_coupon.discount_amount, v_subtotal);
      END IF;

      UPDATE coupons
      SET current_uses = current_uses + 1
      WHERE code = v_coupon.code
        AND (max_uses IS NULL OR current_uses < max_uses);
    END IF;
  END IF;

  v_total := GREATEST(0, v_subtotal - v_discount) + v_fee;

  -- ── Inserir pedido ────────────────────────────────────────────

  INSERT INTO orders (
    user_id,
    customer_name,
    customer_phone,
    customer_address,
    customer_cep,
    delivery_address,
    cep,
    delivery_zone,
    total,
    status,
    payment_status,
    coupon_code,
    discount
  ) VALUES (
    auth.uid(),
    trim(p_customer_name),
    regexp_replace(p_customer_phone, '[^0-9]', '', 'g'),
    trim(p_customer_addr),
    regexp_replace(p_customer_cep, '[^0-9]', '', 'g'),
    p_delivery_addr,
    regexp_replace(p_customer_cep, '[^0-9]', '', 'g'),
    p_delivery_zone,
    v_total,
    'pending',
    'pending',
    NULLIF(upper(trim(COALESCE(p_coupon_code, ''))), ''),
    CASE WHEN v_discount > 0 THEN v_discount ELSE NULL END
  )
  RETURNING id INTO v_order_id;

  -- ── Inserir itens com preços validados ────────────────────────

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_sku := v_item ->> 'sku_type';
    v_qty := COALESCE((v_item ->> 'quantity')::integer, 1);

    SELECT price INTO v_price
    FROM basket_prices
    WHERE sku_type = v_sku AND active = true;

    INSERT INTO order_items (order_id, product_id, name, price, quantity)
    VALUES (
      v_order_id,
      v_item ->> 'product_id',
      v_item ->> 'name',
      v_price,
      v_qty
    );
  END LOOP;

  RETURN jsonb_build_object(
    'order_id',     v_order_id,
    'subtotal',     v_subtotal,
    'delivery_fee', v_fee,
    'discount',     v_discount,
    'total',        v_total
  );
END;
$$;

GRANT EXECUTE ON FUNCTION create_order_secure TO anon, authenticated;

-- ================================================================
-- VERIFICAÇÃO FINAL
-- ================================================================

DO $$
DECLARE
  v_count int;
BEGIN
  SELECT COUNT(*) INTO v_count FROM basket_prices;
  IF v_count < 3 THEN
    RAISE EXCEPTION 'ASSERT: basket_prices não populado (% linhas)', v_count;
  END IF;

  SELECT COUNT(*) INTO v_count FROM pg_proc WHERE proname = 'create_order_secure';
  IF v_count = 0 THEN
    RAISE EXCEPTION 'ASSERT: create_order_secure não criada';
  END IF;

  RAISE NOTICE '✓ basket_prices e create_order_secure criados com sucesso.';
END $$;

COMMIT;
