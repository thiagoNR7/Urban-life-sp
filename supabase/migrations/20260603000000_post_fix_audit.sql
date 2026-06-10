-- ================================================================
-- Urban Life SP — Migration: Post-Fix Audit Corrections
-- Data: 2026-06-03
--
-- VULNERABILIDADES NOVAS ENCONTRADAS NA AUDITORIA PÓS-CORREÇÃO:
--
-- H-1 (ALTO): TOCTOU race condition na aplicação de cupom
--     create_order_secure() faz SELECT sem FOR UPDATE — duas transações
--     simultâneas podem ambas aplicar desconto do mesmo cupom max_uses=1.
--
-- H-2 (ALTO, Regressão): producer_items_update WITH CHECK quebra in_season
--     A cláusula "status IN ('pending','rejected')" impede qualquer update
--     em itens aprovados, incluindo o toggle in_season. Regressão funcional.
--
-- H-3 (ALTO): Storage INSERT sem restrição de path
--     A policy de INSERT só verifica bucket_id. Qualquer autenticado pode
--     fazer upload para producers/OUTRO_USER_ID/... ou products/OUTRO_PROD/.
--
-- H-4 (ALTO): orders_update_producer sem restrição de colunas
--     Produtores podem alterar total, customer_name, customer_phone e outros
--     campos sensíveis do pedido — não apenas o status.
--
-- M-1 (MÉDIO): orders_insert_public WITH CHECK(true) permite bypass do RPC
--     Atacante pode criar pedidos diretamente sem passar por create_order_secure.
--
-- M-2 (MÉDIO): producers_insert_auth permite user_id IS NULL
--     Qualquer autenticado pode criar perfis de produtor órfãos (sem user).
--
-- M-3 (BAIXO): Sem limite de itens em create_order_secure (DoS)
--
-- M-4 (BAIXO): profiles sem DELETE policy (LGPD — direito ao esquecimento)
--
-- CORREÇÕES APLICADAS:
--   - NOT NULL removido dos parâmetros de função (inválido em PostgreSQL);
--     validação equivalente feita no corpo com RAISE EXCEPTION explícito.
--   - FIX M-4 (profiles) envolvido em DO $$ IF EXISTS $$ — tabela pode
--     não existir em todos os deploys.
-- ================================================================

BEGIN;

-- ================================================================
-- FIX H-1: TOCTOU race condition — recriar create_order_secure com
-- SELECT ... FOR UPDATE no cupom.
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
  v_item_count integer;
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

  -- FIX M-3: Limite máximo de itens para evitar DoS
  v_item_count := jsonb_array_length(p_items);
  IF v_item_count > 20 THEN
    RAISE EXCEPTION 'Número máximo de itens por pedido excedido (máx 20, recebido %)', v_item_count;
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

  -- ── Validar e aplicar cupom com bloqueio de linha ─────────────
  -- FIX H-1: SELECT ... FOR UPDATE garante exclusão mútua.
  -- Se duas transações chegam simultaneamente com o mesmo cupom:
  -- T1 bloqueia a linha; T2 espera. Após T1 incrementar e commitar,
  -- T2 revalida o WHERE — se current_uses >= max_uses, NOT FOUND.

  IF p_coupon_code IS NOT NULL AND trim(p_coupon_code) != '' THEN
    SELECT * INTO v_coupon
    FROM coupons
    WHERE code         = upper(trim(p_coupon_code))
      AND active       = true
      AND (expires_at  IS NULL OR expires_at > now())
      AND (max_uses    IS NULL OR current_uses < max_uses)
      AND (min_order   IS NULL OR v_subtotal >= min_order)
    FOR UPDATE;

    IF FOUND THEN
      IF v_coupon.discount_percent IS NOT NULL AND v_coupon.discount_percent > 0 THEN
        v_discount := round(v_subtotal * (v_coupon.discount_percent / 100.0), 2);
      ELSIF v_coupon.discount_amount IS NOT NULL AND v_coupon.discount_amount > 0 THEN
        v_discount := LEAST(v_coupon.discount_amount, v_subtotal);
      END IF;

      -- Incremento atômico — seguro pois a linha está bloqueada
      UPDATE coupons
      SET current_uses = current_uses + 1
      WHERE id = v_coupon.id;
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
-- FIX H-2: Regressão na policy producer_items_update_producer
-- A cláusula anterior "status IN ('pending','rejected')" impedia
-- qualquer update em items com status='approved', quebrando o
-- toggle in_season de ProducerProducts.
-- Nova lógica: o produtor não pode MUDAR status para 'approved',
-- mas pode manter 'approved' (e editar outros campos como in_season).
-- ================================================================

DROP POLICY IF EXISTS "producer_items_update_producer" ON producer_items;

CREATE POLICY "producer_items_update_producer"
  ON producer_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM producers p
      WHERE p.id = producer_items.producer_id
        AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM producers p
      WHERE p.id = producer_items.producer_id
        AND p.user_id = auth.uid()
    )
    AND producer_id = (SELECT pi.producer_id FROM producer_items pi WHERE pi.id = producer_items.id)
    AND (
      status = (SELECT pi.status FROM producer_items pi WHERE pi.id = producer_items.id)
      OR status != 'approved'
    )
  );

-- ================================================================
-- FIX H-3: Storage INSERT — adicionar restrição de path
-- ================================================================

DROP POLICY IF EXISTS "storage_producer_images_insert" ON storage.objects;

CREATE POLICY "storage_producer_images_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'producer-images'
    AND (
      is_admin()
      OR (
        (storage.foldername(name))[1] = 'producers'
        AND (storage.foldername(name))[2] = auth.uid()::text
      )
      OR (
        (storage.foldername(name))[1] = 'products'
        AND EXISTS (
          SELECT 1 FROM producers p
          WHERE p.id::text = (storage.foldername(name))[2]
            AND p.user_id = auth.uid()
        )
      )
    )
  );

-- ================================================================
-- FIX H-4: orders_update_producer — restringir colunas modificáveis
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
    AND status IN ('confirmed', 'preparing', 'delivering', 'delivered')
    AND total          = (SELECT o.total          FROM orders o WHERE o.id = orders.id)
    AND customer_name  = (SELECT o.customer_name  FROM orders o WHERE o.id = orders.id)
    AND customer_phone = (SELECT o.customer_phone FROM orders o WHERE o.id = orders.id)
    AND customer_cep   = (SELECT o.customer_cep   FROM orders o WHERE o.id = orders.id)
    AND delivery_zone  = (SELECT o.delivery_zone  FROM orders o WHERE o.id = orders.id)
  );

-- ================================================================
-- FIX M-1: Remover orders_insert_public — toda criação de pedido
-- deve passar por create_order_secure() (SECURITY DEFINER).
-- ================================================================

DROP POLICY IF EXISTS "orders_insert_public" ON orders;

-- ================================================================
-- FIX M-2: producers_insert_auth — remover permissão de user_id IS NULL
-- ================================================================

DROP POLICY IF EXISTS "producers_insert_auth" ON producers;

CREATE POLICY "producers_insert_auth"
  ON producers FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- ================================================================
-- FIX M-4: profiles — adicionar DELETE policy (LGPD)
-- Condicional: tabela pode não existir em todos os deploys.
-- ================================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name   = 'profiles'
  ) THEN
    EXECUTE $p$
      DROP POLICY IF EXISTS "profiles_delete_own" ON profiles;

      CREATE POLICY "profiles_delete_own"
        ON profiles FOR DELETE
        USING (user_id = auth.uid());
    $p$;

    RAISE NOTICE 'FIX M-4: policy profiles_delete_own criada.';
  ELSE
    RAISE NOTICE 'FIX M-4: profiles não existe — ignorado.';
  END IF;
END $$;

-- ================================================================
-- VERIFICAÇÃO FINAL
-- ================================================================

DO $$
DECLARE
  v_count int;
BEGIN
  -- orders_insert_public deve ter sido removida
  SELECT COUNT(*) INTO v_count FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename  = 'orders'
    AND policyname = 'orders_insert_public';
  IF v_count > 0 THEN
    RAISE EXCEPTION 'ASSERT: orders_insert_public ainda existe';
  END IF;

  -- producer_items_update_producer deve existir
  SELECT COUNT(*) INTO v_count FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename  = 'producer_items'
    AND policyname = 'producer_items_update_producer';
  IF v_count = 0 THEN
    RAISE EXCEPTION 'ASSERT: producer_items_update_producer não existe';
  END IF;

  -- orders_update_producer deve existir
  SELECT COUNT(*) INTO v_count FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename  = 'orders'
    AND policyname = 'orders_update_producer';
  IF v_count = 0 THEN
    RAISE EXCEPTION 'ASSERT: orders_update_producer não existe';
  END IF;

  RAISE NOTICE '✓ Post-Fix Audit corrections aplicadas com sucesso.';
END $$;

COMMIT;
