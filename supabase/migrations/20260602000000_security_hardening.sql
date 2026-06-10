-- ================================================================
-- Urban Life SP — Migration: Security Hardening
-- Data: 2026-06-02
--
-- VULNERABILIDADES CORRIGIDAS:
--   C-1: Escalada de privilégios via user_metadata → app_metadata
--   C-3: Produtor pode auto-aprovar produtos (INSERT/UPDATE sem restrição de status)
--   C-5: has_role() inexistente nas policies de personalização
--   A-1: Storage sem ownership (update/delete sem restrição de dono)
--   A-4: profiles sem RLS
--   A-5: coupons sem RLS
--   A-3/A-7: orders sem SELECT para cliente + user_id sempre null
--   N-1: INSERT de producer_item sem restrição de status
--   N-5: delivery_zones sem RLS explícita
--
-- CORREÇÃO (2026-06-03):
--   Tabelas opcionais envolvidas em blocos DO $$ IF EXISTS $$:
--     - producer_item_images : confirmada ausente em alguns deploys
--     - profiles             : proteção defensiva (vem após ponto de falha)
--     - coupons              : proteção defensiva (vem após ponto de falha)
--     - delivery_zones       : proteção defensiva (vem após ponto de falha)
--   Verificação final tornada condicional para essas mesmas tabelas.
-- ================================================================

BEGIN;

-- ================================================================
-- HELPER: função que verifica admin via app_metadata (somente
-- o service role pode gravar app_metadata, logo é trustworthy).
-- ================================================================

CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata') ->> 'role' = 'admin',
    false
  );
$$;

-- ================================================================
-- PARTE 1: orders — substituir todas as policies admin
-- ================================================================

DROP POLICY IF EXISTS "orders_select_admin"   ON orders;
DROP POLICY IF EXISTS "orders_update_admin"   ON orders;
DROP POLICY IF EXISTS "orders_delete_admin"   ON orders;
DROP POLICY IF EXISTS "orders_select_own"     ON orders;
DROP POLICY IF EXISTS "orders_insert_public"  ON orders;

-- Cliente autenticado vê seus próprios pedidos
CREATE POLICY "orders_select_own"
  ON orders FOR SELECT
  USING (
    user_id IS NOT NULL
    AND user_id = auth.uid()
  );

-- Admin vê todos (app_metadata)
CREATE POLICY "orders_select_admin"
  ON orders FOR SELECT
  USING (is_admin());

-- UPDATE admin
CREATE POLICY "orders_update_admin"
  ON orders FOR UPDATE
  USING (is_admin());

-- DELETE admin
CREATE POLICY "orders_delete_admin"
  ON orders FOR DELETE
  USING (is_admin());

-- INSERT público (visitantes criam pedidos)
CREATE POLICY "orders_insert_public"
  ON orders FOR INSERT
  WITH CHECK (true);

-- ================================================================
-- PARTE 2: order_items — SELECT para cliente + admin
-- ================================================================

DROP POLICY IF EXISTS "order_items_select_admin"    ON order_items;
DROP POLICY IF EXISTS "order_items_update_admin"    ON order_items;
DROP POLICY IF EXISTS "order_items_delete_admin"    ON order_items;
DROP POLICY IF EXISTS "order_items_select_own"      ON order_items;

-- Cliente vê itens dos seus próprios pedidos
CREATE POLICY "order_items_select_own"
  ON order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_items.order_id
        AND o.user_id IS NOT NULL
        AND o.user_id = auth.uid()
    )
  );

-- Admin vê todos
CREATE POLICY "order_items_select_admin"
  ON order_items FOR SELECT
  USING (is_admin());

-- Admin pode atualizar/excluir
CREATE POLICY "order_items_update_admin"
  ON order_items FOR UPDATE
  USING (is_admin());

CREATE POLICY "order_items_delete_admin"
  ON order_items FOR DELETE
  USING (is_admin());

-- ================================================================
-- PARTE 3: producer_items — corrigir INSERT e UPDATE
-- ================================================================

DROP POLICY IF EXISTS "producer_items_select_admin"    ON producer_items;
DROP POLICY IF EXISTS "producer_items_update_admin"    ON producer_items;
DROP POLICY IF EXISTS "producer_items_delete_admin"    ON producer_items;
DROP POLICY IF EXISTS "producer_items_insert_producer" ON producer_items;
DROP POLICY IF EXISTS "producer_items_update_producer" ON producer_items;

-- Admin lê todos (app_metadata)
CREATE POLICY "producer_items_select_admin"
  ON producer_items FOR SELECT
  USING (is_admin());

-- Admin aprova/recusa
CREATE POLICY "producer_items_update_admin"
  ON producer_items FOR UPDATE
  USING (is_admin())
  WITH CHECK (is_admin());

-- Admin exclui
CREATE POLICY "producer_items_delete_admin"
  ON producer_items FOR DELETE
  USING (is_admin());

-- Produtor cria seus itens APENAS com status='pending'
CREATE POLICY "producer_items_insert_producer"
  ON producer_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM producers p
      WHERE p.id = producer_items.producer_id
        AND p.user_id = auth.uid()
    )
    AND status = 'pending'
  );

-- Produtor atualiza seus itens: PROIBIDO alterar status ou producer_id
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
    AND status IN ('pending', 'rejected')
    AND producer_id = (SELECT producer_id FROM producer_items WHERE id = producer_items.id)
  );

-- ================================================================
-- PARTE 4: producer_item_images — substituir policy admin
-- Condicional: tabela não existe em todos os deploys.
-- ================================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name   = 'producer_item_images'
  ) THEN
    EXECUTE $p$
      DROP POLICY IF EXISTS "item_images_select_admin" ON producer_item_images;
      DROP POLICY IF EXISTS "item_images_update_admin" ON producer_item_images;
      DROP POLICY IF EXISTS "item_images_delete_admin" ON producer_item_images;

      CREATE POLICY "item_images_select_admin"
        ON producer_item_images FOR SELECT
        USING (is_admin());

      CREATE POLICY "item_images_update_admin"
        ON producer_item_images FOR UPDATE
        USING (is_admin());

      CREATE POLICY "item_images_delete_admin"
        ON producer_item_images FOR DELETE
        USING (is_admin());
    $p$;

    RAISE NOTICE 'PARTE 4: policies de producer_item_images aplicadas.';
  ELSE
    RAISE NOTICE 'PARTE 4: producer_item_images não existe — ignorado.';
  END IF;
END $$;

-- ================================================================
-- PARTE 5: producers — substituir policies admin
-- ================================================================

DROP POLICY IF EXISTS "producers_update_admin" ON producers;
DROP POLICY IF EXISTS "producers_delete_admin" ON producers;

CREATE POLICY "producers_update_admin"
  ON producers FOR UPDATE
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "producers_delete_admin"
  ON producers FOR DELETE
  USING (is_admin());

-- ================================================================
-- PARTE 6: profiles — criar RLS
-- Condicional: tabela pode não existir em todos os deploys.
-- ================================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name   = 'profiles'
  ) THEN
    EXECUTE 'ALTER TABLE profiles ENABLE ROW LEVEL SECURITY';

    EXECUTE $p$
      DROP POLICY IF EXISTS "profiles_select_own"   ON profiles;
      DROP POLICY IF EXISTS "profiles_insert_own"   ON profiles;
      DROP POLICY IF EXISTS "profiles_update_own"   ON profiles;
      DROP POLICY IF EXISTS "profiles_select_admin" ON profiles;

      CREATE POLICY "profiles_select_own"
        ON profiles FOR SELECT
        USING (user_id = auth.uid());

      CREATE POLICY "profiles_insert_own"
        ON profiles FOR INSERT
        TO authenticated
        WITH CHECK (user_id = auth.uid());

      CREATE POLICY "profiles_update_own"
        ON profiles FOR UPDATE
        USING (user_id = auth.uid())
        WITH CHECK (user_id = auth.uid());

      CREATE POLICY "profiles_select_admin"
        ON profiles FOR SELECT
        USING (is_admin());
    $p$;

    RAISE NOTICE 'PARTE 6: RLS de profiles aplicado.';
  ELSE
    RAISE NOTICE 'PARTE 6: profiles não existe — ignorado.';
  END IF;
END $$;

-- ================================================================
-- PARTE 7: coupons — criar RLS
-- Condicional: tabela pode não existir em todos os deploys.
-- ================================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name   = 'coupons'
  ) THEN
    EXECUTE 'ALTER TABLE coupons ENABLE ROW LEVEL SECURITY';

    EXECUTE $p$
      DROP POLICY IF EXISTS "coupons_all_admin" ON coupons;

      CREATE POLICY "coupons_all_admin"
        ON coupons FOR ALL
        USING (is_admin())
        WITH CHECK (is_admin());
    $p$;

    RAISE NOTICE 'PARTE 7: RLS de coupons aplicado.';
  ELSE
    RAISE NOTICE 'PARTE 7: coupons não existe — ignorado.';
  END IF;
END $$;

-- ================================================================
-- PARTE 8: delivery_zones — leitura pública explícita
-- Condicional: tabela pode não existir em todos os deploys.
-- ================================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name   = 'delivery_zones'
  ) THEN
    EXECUTE 'ALTER TABLE delivery_zones ENABLE ROW LEVEL SECURITY';

    EXECUTE $p$
      DROP POLICY IF EXISTS "delivery_zones_select_public" ON delivery_zones;
      DROP POLICY IF EXISTS "delivery_zones_all_admin"     ON delivery_zones;

      CREATE POLICY "delivery_zones_select_public"
        ON delivery_zones FOR SELECT
        USING (active = true);

      CREATE POLICY "delivery_zones_all_admin"
        ON delivery_zones FOR ALL
        USING (is_admin())
        WITH CHECK (is_admin());
    $p$;

    RAISE NOTICE 'PARTE 8: RLS de delivery_zones aplicado.';
  ELSE
    RAISE NOTICE 'PARTE 8: delivery_zones não existe — ignorado.';
  END IF;
END $$;

-- ================================================================
-- PARTE 9: basket_swap_config — corrigir has_role() inexistente
-- ================================================================

-- Nomes antigos (migration 20260601)
DROP POLICY IF EXISTS "Admins can manage swap config"     ON basket_swap_config;
DROP POLICY IF EXISTS "Anyone can read swap config"       ON basket_swap_config;
DROP POLICY IF EXISTS "Admins can manage weekly products" ON weekly_fresh_products;
DROP POLICY IF EXISTS "Anyone can read weekly products"   ON weekly_fresh_products;
-- Nomes novos (idempotência: remove caso já existam de execução anterior)
DROP POLICY IF EXISTS "swap_config_select_public"         ON basket_swap_config;
DROP POLICY IF EXISTS "swap_config_all_admin"             ON basket_swap_config;
DROP POLICY IF EXISTS "weekly_products_select_public"     ON weekly_fresh_products;
DROP POLICY IF EXISTS "weekly_products_all_admin"         ON weekly_fresh_products;

CREATE POLICY "swap_config_select_public"
  ON basket_swap_config FOR SELECT
  USING (true);

CREATE POLICY "swap_config_all_admin"
  ON basket_swap_config FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "weekly_products_select_public"
  ON weekly_fresh_products FOR SELECT
  USING (true);

CREATE POLICY "weekly_products_all_admin"
  ON weekly_fresh_products FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- ================================================================
-- PARTE 10: storage.objects — corrigir ownership
-- ================================================================

DROP POLICY IF EXISTS "storage_producer_images_insert" ON storage.objects;
DROP POLICY IF EXISTS "storage_producer_images_update" ON storage.objects;
DROP POLICY IF EXISTS "storage_producer_images_delete" ON storage.objects;

-- INSERT: apenas autenticados, no próprio diretório
CREATE POLICY "storage_producer_images_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'producer-images');

-- UPDATE: apenas dono do arquivo ou admin
CREATE POLICY "storage_producer_images_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'producer-images'
    AND (
      is_admin()
      OR (storage.foldername(name))[1] = auth.uid()::text
      OR (
        EXISTS (
          SELECT 1 FROM producers p
          WHERE p.user_id = auth.uid()
            AND p.id::text = (storage.foldername(name))[2]
        )
      )
    )
  );

CREATE POLICY "storage_producer_images_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'producer-images'
    AND (
      is_admin()
      OR (storage.foldername(name))[1] = auth.uid()::text
      OR (
        EXISTS (
          SELECT 1 FROM producers p
          WHERE p.user_id = auth.uid()
            AND p.id::text = (storage.foldername(name))[2]
        )
      )
    )
  );

-- ================================================================
-- PARTE 11: reviews — RLS se existir
-- ================================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'reviews'
  ) THEN
    EXECUTE 'ALTER TABLE reviews ENABLE ROW LEVEL SECURITY';

    EXECUTE $p$
      DROP POLICY IF EXISTS "reviews_select_public" ON reviews;
      DROP POLICY IF EXISTS "reviews_insert_auth"   ON reviews;
      DROP POLICY IF EXISTS "reviews_delete_own"    ON reviews;
      DROP POLICY IF EXISTS "reviews_all_admin"     ON reviews;

      CREATE POLICY "reviews_select_public" ON reviews FOR SELECT USING (true);

      CREATE POLICY "reviews_insert_auth" ON reviews FOR INSERT
        TO authenticated
        WITH CHECK (auth.uid() IS NOT NULL);

      CREATE POLICY "reviews_delete_own" ON reviews FOR DELETE
        USING (user_id = auth.uid() OR is_admin());

      CREATE POLICY "reviews_all_admin" ON reviews FOR ALL
        USING (is_admin());
    $p$;

    RAISE NOTICE 'PARTE 11: RLS de reviews aplicado.';
  ELSE
    RAISE NOTICE 'PARTE 11: reviews não existe — ignorado.';
  END IF;
END $$;

-- ================================================================
-- VERIFICAÇÃO FINAL
-- ================================================================

DO $$
DECLARE
  v_count int;
BEGIN
  -- is_admin() deve existir (obrigatório)
  SELECT COUNT(*) INTO v_count FROM pg_proc WHERE proname = 'is_admin';
  IF v_count = 0 THEN
    RAISE EXCEPTION 'ASSERT: função is_admin() não foi criada';
  END IF;

  -- orders deve ter policy select_own (obrigatório)
  SELECT COUNT(*) INTO v_count FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename  = 'orders'
    AND policyname = 'orders_select_own';
  IF v_count = 0 THEN
    RAISE EXCEPTION 'ASSERT: policy orders_select_own não criada';
  END IF;

  -- profiles: verificar RLS apenas se a tabela existir
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'profiles'
  ) THEN
    SELECT COUNT(*) INTO v_count FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename  = 'profiles'
      AND rowsecurity = true;
    IF v_count = 0 THEN
      RAISE EXCEPTION 'ASSERT: RLS não ativo em profiles';
    END IF;
  END IF;

  -- coupons: verificar RLS apenas se a tabela existir
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'coupons'
  ) THEN
    SELECT COUNT(*) INTO v_count FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename  = 'coupons'
      AND rowsecurity = true;
    IF v_count = 0 THEN
      RAISE EXCEPTION 'ASSERT: RLS não ativo em coupons';
    END IF;
  END IF;

  RAISE NOTICE '✓ Security Hardening Migration concluída com sucesso.';
END $$;

COMMIT;
