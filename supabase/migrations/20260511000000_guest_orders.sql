-- ======================================================
-- Urban Life SP — Migration: Guest Orders
-- Criada em: 2026-05-11
--
-- TABELAS REAIS confirmadas pelo código-fonte:
--   orders, order_items, producers, producer_items,
--   producer_item_images, delivery_zones,
--   coupons, reviews, profiles
--
-- COLUNAS CONFIRMADAS:
--   orders         : id, status, total, created_at, customer_name,
--                    customer_phone, customer_address, customer_cep,
--                    delivery_address, cep, delivery_zone,
--                    payment_status, coupon_code, discount,
--                    delivery_date, stripe_session_id
--                    (user_id NÃO existia — adicionado por esta migration)
--   producers      : id, user_id, name, location, story,
--                    featured_product, image_url, ...
--   order_items    : id, order_id, product_id, quantity, unit_price
--   producer_items : id, producer_id, name, category, unit,
--                    weight_grams, image_url, in_season, status, ...
--
-- NOTA: "products" e "user_roles" NÃO existem no banco.
--   Roles são armazenados em auth.users.raw_user_meta_data
--   e verificados em RLS com: (auth.jwt() -> 'user_metadata') ->> 'role'
--   Produtores são identificados por producers.user_id = auth.uid().
--
-- COMO EXECUTAR:
--   Supabase Dashboard → SQL Editor → Run
--   Ou: supabase db push (Supabase CLI)
-- ======================================================

BEGIN;

-- ======================================================
-- PRÉ-VOO: verifica que as tabelas esperadas existem
-- ======================================================

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'orders', 'order_items', 'producers', 'producer_items'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name   = tbl
    ) THEN
      RAISE EXCEPTION
        'PRÉ-VOO: tabela "%" não encontrada no schema public. '
        'Verifique se o banco foi configurado corretamente antes de rodar esta migration.',
        tbl;
    END IF;
  END LOOP;

  RAISE NOTICE 'PRÉ-VOO: todas as tabelas necessárias foram encontradas.';
END $$;

-- ======================================================
-- PARTE 1: SCHEMA — tabela orders
-- ======================================================

-- 1a. Adicionar user_id como nullable (visitantes não têm conta).
--     Se a coluna já existir, IF NOT EXISTS torna a operação idempotente.
--     Nunca tentamos DROP NOT NULL em uma coluna que pode não existir.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_id         uuid;

-- 1b. Adicionar colunas de identificação do cliente (idempotente)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_name    text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_phone   text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_address text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_cep     text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_zone    text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status   text DEFAULT 'pending';

-- 1c. Backfill — preencher linhas existentes antes de adicionar NOT NULL.
--     Usa EXECUTE para evitar erro de parse caso colunas legadas
--     (delivery_address, cep) não existam no schema atual.
DO $$
DECLARE
  has_delivery_address boolean;
  has_legacy_cep       boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name   = 'orders'
      AND column_name  = 'delivery_address'
  ) INTO has_delivery_address;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name   = 'orders'
      AND column_name  = 'cep'
  ) INTO has_legacy_cep;

  IF has_delivery_address AND has_legacy_cep THEN
    EXECUTE $sql$
      UPDATE orders SET
        customer_address = COALESCE(customer_address, delivery_address, 'Não informado'),
        customer_cep     = COALESCE(customer_cep, cep, '00000000'),
        customer_name    = COALESCE(customer_name,  'Pedido legado'),
        customer_phone   = COALESCE(customer_phone, '00000000000'),
        payment_status   = COALESCE(payment_status, 'pending')
      WHERE customer_address IS NULL
         OR customer_cep     IS NULL
         OR customer_name    IS NULL
         OR customer_phone   IS NULL
    $sql$;

  ELSIF has_delivery_address THEN
    EXECUTE $sql$
      UPDATE orders SET
        customer_address = COALESCE(customer_address, delivery_address, 'Não informado'),
        customer_cep     = COALESCE(customer_cep, '00000000'),
        customer_name    = COALESCE(customer_name,  'Pedido legado'),
        customer_phone   = COALESCE(customer_phone, '00000000000'),
        payment_status   = COALESCE(payment_status, 'pending')
      WHERE customer_address IS NULL
         OR customer_cep     IS NULL
         OR customer_name    IS NULL
         OR customer_phone   IS NULL
    $sql$;

  ELSE
    UPDATE orders SET
      customer_address = COALESCE(customer_address, 'Não informado'),
      customer_cep     = COALESCE(customer_cep,     '00000000'),
      customer_name    = COALESCE(customer_name,    'Pedido legado'),
      customer_phone   = COALESCE(customer_phone,   '00000000000'),
      payment_status   = COALESCE(payment_status,   'pending')
    WHERE customer_address IS NULL
       OR customer_cep     IS NULL
       OR customer_name    IS NULL
       OR customer_phone   IS NULL;
  END IF;
END $$;

-- 1d. Adicionar NOT NULL nas 4 colunas de cliente
ALTER TABLE orders ALTER COLUMN customer_name    SET NOT NULL;
ALTER TABLE orders ALTER COLUMN customer_phone   SET NOT NULL;
ALTER TABLE orders ALTER COLUMN customer_address SET NOT NULL;
ALTER TABLE orders ALTER COLUMN customer_cep     SET NOT NULL;

-- 1e. CHECK constraints de formato (idempotente — DROP antes de ADD)
ALTER TABLE orders
  DROP CONSTRAINT IF EXISTS chk_orders_customer_name_length,
  DROP CONSTRAINT IF EXISTS chk_orders_customer_phone_length,
  DROP CONSTRAINT IF EXISTS chk_orders_customer_cep_format;

ALTER TABLE orders
  ADD CONSTRAINT chk_orders_customer_name_length
    CHECK (char_length(trim(customer_name)) >= 2);

ALTER TABLE orders
  ADD CONSTRAINT chk_orders_customer_phone_length
    CHECK (char_length(regexp_replace(customer_phone, '[^0-9]', '', 'g')) >= 10);

ALTER TABLE orders
  ADD CONSTRAINT chk_orders_customer_cep_format
    CHECK (regexp_replace(customer_cep, '[^0-9]', '', 'g') ~ '^\d{8}$');

-- ======================================================
-- PARTE 1b: SCHEMA — tabela producers
-- ======================================================
-- A tabela producers não possui coluna user_id no banco atual.
-- Sem ela não há como vincular um produtor ao seu usuário autenticado,
-- o que impede o acesso ao painel do produtor e a criação de RLS segura.
--
-- Adicionamos a coluna aqui, antes das policies, para que o banco a conheça
-- quando o PostgreSQL compilar as queries dos CREATE POLICY abaixo.
--
-- ON DELETE SET NULL: se o auth user for removido, o registro do produtor
-- é preservado (apenas user_id vira NULL).
--
-- Produtores já cadastrados terão user_id = NULL.
-- Eles devem ser vinculados manualmente via Supabase Dashboard
-- (UPDATE producers SET user_id = '<auth-user-uuid>' WHERE id = '<producer-id>')
-- ou recadastrar o perfil pelo fluxo da aplicação.
ALTER TABLE producers
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- ======================================================
-- PARTE 2: ÍNDICES para performance das policies RLS
-- ======================================================

-- orders
CREATE INDEX IF NOT EXISTS idx_orders_user_id
  ON orders(user_id) WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_status
  ON orders(status);

CREATE INDEX IF NOT EXISTS idx_orders_created_at
  ON orders(created_at DESC);

-- order_items: joins principais das policies
CREATE INDEX IF NOT EXISTS idx_order_items_order_id
  ON order_items(order_id);

CREATE INDEX IF NOT EXISTS idx_order_items_product_id
  ON order_items(product_id);

-- Índice composto — acelera a subquery de produtor nas policies
CREATE INDEX IF NOT EXISTS idx_order_items_product_order
  ON order_items(product_id, order_id);

-- producer_items: lookup por produtor
CREATE INDEX IF NOT EXISTS idx_producer_items_producer_id
  ON producer_items(producer_id);

-- producers: mapeamento user → produtor
--   Coluna user_id adicionada na Parte 1b — garantidamente existe aqui.
CREATE INDEX IF NOT EXISTS idx_producers_user_id
  ON producers(user_id);

-- ======================================================
-- PARTE 3: RLS — tabela orders
-- ======================================================

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Remover policies anteriores (idempotente)
DROP POLICY IF EXISTS "user_own_orders"         ON orders;
DROP POLICY IF EXISTS "producer_reads_orders"   ON orders;
DROP POLICY IF EXISTS "anyone_creates_order"    ON orders;
DROP POLICY IF EXISTS "staff_updates_order"     ON orders;
DROP POLICY IF EXISTS "orders_insert_public"    ON orders;
DROP POLICY IF EXISTS "orders_select_admin"     ON orders;
DROP POLICY IF EXISTS "orders_select_producer"  ON orders;
DROP POLICY IF EXISTS "orders_update_producer"  ON orders;
DROP POLICY IF EXISTS "orders_update_admin"     ON orders;
DROP POLICY IF EXISTS "orders_delete_admin"     ON orders;

-- INSERT: qualquer visitante pode criar um pedido.
CREATE POLICY "orders_insert_public"
  ON orders
  FOR INSERT
  WITH CHECK (true);

-- SELECT admin: lê todos os pedidos.
--   Role lido de raw_user_meta_data (definido no signUp via options.data.role).
CREATE POLICY "orders_select_admin"
  ON orders
  FOR SELECT
  USING (
    (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
  );

-- SELECT produtor: lê apenas pedidos que contenham ao menos um item
--   cujo produto pertença a este produtor.
--   Join: orders → order_items → producer_items → producers → auth.uid()
CREATE POLICY "orders_select_producer"
  ON orders
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM   order_items   oi
      JOIN   producer_items pi ON pi.id::text = oi.product_id::text
      JOIN   producers      pr ON pr.id::text = pi.producer_id::text
      WHERE  oi.order_id::text = orders.id::text
        AND  pr.user_id::text  = auth.uid()::text
    )
  );

-- UPDATE produtor: atualiza status de pedidos com seus produtos.
CREATE POLICY "orders_update_producer"
  ON orders
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1
      FROM   order_items   oi
      JOIN   producer_items pi ON pi.id::text = oi.product_id::text
      JOIN   producers      pr ON pr.id::text = pi.producer_id::text
      WHERE  oi.order_id::text = orders.id::text
        AND  pr.user_id::text  = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM   order_items   oi
      JOIN   producer_items pi ON pi.id::text = oi.product_id::text
      JOIN   producers      pr ON pr.id::text = pi.producer_id::text
      WHERE  oi.order_id::text = orders.id::text
        AND  pr.user_id::text  = auth.uid()::text
    )
  );

-- UPDATE admin: pode atualizar qualquer pedido.
CREATE POLICY "orders_update_admin"
  ON orders
  FOR UPDATE
  USING (
    (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
  );

-- DELETE: somente admin pode excluir pedidos.
CREATE POLICY "orders_delete_admin"
  ON orders
  FOR DELETE
  USING (
    (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
  );

-- ======================================================
-- PARTE 4: RLS — tabela order_items
-- ======================================================

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_own_order_items"        ON order_items;
DROP POLICY IF EXISTS "order_items_insert_public"   ON order_items;
DROP POLICY IF EXISTS "order_items_select_producer" ON order_items;
DROP POLICY IF EXISTS "order_items_select_admin"    ON order_items;
DROP POLICY IF EXISTS "order_items_update_admin"    ON order_items;
DROP POLICY IF EXISTS "order_items_delete_admin"    ON order_items;

-- INSERT: visitante pode adicionar itens apenas em pedidos
--   criados nos últimos 15 minutos (anti-injeção em pedidos antigos).
CREATE POLICY "order_items_insert_public"
  ON order_items
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM   orders o
      WHERE  o.id::text   = order_items.order_id::text
        AND  o.created_at > NOW() - INTERVAL '15 minutes'
    )
  );

-- SELECT produtor: vê itens dos seus próprios produtos.
CREATE POLICY "order_items_select_producer"
  ON order_items
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM   producer_items pi
      JOIN   producers      pr ON pr.id::text = pi.producer_id::text
      WHERE  pi.id::text      = order_items.product_id::text
        AND  pr.user_id::text = auth.uid()::text
    )
  );

-- SELECT admin: lê todos os itens.
CREATE POLICY "order_items_select_admin"
  ON order_items
  FOR SELECT
  USING (
    (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
  );

-- UPDATE / DELETE: somente admin.
CREATE POLICY "order_items_update_admin"
  ON order_items
  FOR UPDATE
  USING (
    (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
  );

CREATE POLICY "order_items_delete_admin"
  ON order_items
  FOR DELETE
  USING (
    (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
  );

-- ======================================================
-- PARTE 5: VERIFICAÇÃO FINAL
--   Falha e reverte TUDO se qualquer assertion falhar.
-- ======================================================

DO $$
DECLARE
  v_nullable text;
  v_col      text;
  v_count    int;
BEGIN
  -- 5a. user_id deve existir e ser nullable
  SELECT is_nullable INTO v_nullable
  FROM   information_schema.columns
  WHERE  table_schema = 'public'
    AND  table_name   = 'orders'
    AND  column_name  = 'user_id';

  IF v_nullable IS NULL THEN
    RAISE EXCEPTION
      'ASSERT: orders.user_id não existe após a migration.';
  END IF;

  IF v_nullable IS DISTINCT FROM 'YES' THEN
    RAISE EXCEPTION
      'ASSERT: orders.user_id ainda é NOT NULL após a migration.';
  END IF;

  -- 5b. As 4 colunas de cliente devem ser NOT NULL
  FOREACH v_col IN ARRAY ARRAY[
    'customer_name', 'customer_phone',
    'customer_address', 'customer_cep'
  ]
  LOOP
    SELECT is_nullable INTO v_nullable
    FROM   information_schema.columns
    WHERE  table_schema = 'public'
      AND  table_name   = 'orders'
      AND  column_name  = v_col;

    IF v_nullable IS DISTINCT FROM 'NO' THEN
      RAISE EXCEPTION
        'ASSERT: orders.% não é NOT NULL após a migration.', v_col;
    END IF;
  END LOOP;

  -- 5c. RLS deve estar ativo em orders
  SELECT COUNT(*) INTO v_count
  FROM   pg_tables
  WHERE  schemaname = 'public'
    AND  tablename  = 'orders'
    AND  rowsecurity = true;

  IF v_count = 0 THEN
    RAISE EXCEPTION
      'ASSERT: RLS não está ativo em orders após a migration.';
  END IF;

  -- 5d. RLS deve estar ativo em order_items
  SELECT COUNT(*) INTO v_count
  FROM   pg_tables
  WHERE  schemaname = 'public'
    AND  tablename  = 'order_items'
    AND  rowsecurity = true;

  IF v_count = 0 THEN
    RAISE EXCEPTION
      'ASSERT: RLS não está ativo em order_items após a migration.';
  END IF;

  -- 5e. Policies obrigatórias devem existir
  FOREACH v_col IN ARRAY ARRAY[
    'orders_insert_public',
    'orders_select_admin',
    'orders_select_producer',
    'order_items_insert_public',
    'order_items_select_producer'
  ]
  LOOP
    SELECT COUNT(*) INTO v_count
    FROM   pg_policies
    WHERE  schemaname = 'public'
      AND  policyname = v_col;

    IF v_count = 0 THEN
      RAISE EXCEPTION
        'ASSERT: policy "%" não foi criada.', v_col;
    END IF;
  END LOOP;

  -- 5f. producers.user_id deve existir e ser nullable
  SELECT is_nullable INTO v_nullable
  FROM   information_schema.columns
  WHERE  table_schema = 'public'
    AND  table_name   = 'producers'
    AND  column_name  = 'user_id';

  IF v_nullable IS NULL THEN
    RAISE EXCEPTION
      'ASSERT: producers.user_id não existe após a migration.';
  END IF;

  IF v_nullable IS DISTINCT FROM 'YES' THEN
    RAISE EXCEPTION
      'ASSERT: producers.user_id não é nullable após a migration.';
  END IF;

  RAISE NOTICE '✓ Todas as verificações passaram. Migration concluída com sucesso.';
END $$;

COMMIT;
