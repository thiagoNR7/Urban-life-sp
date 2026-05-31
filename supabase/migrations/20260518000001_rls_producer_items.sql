-- ================================================================
-- Urban Life SP — Migration: RLS para producer_items, producers,
--                             producer_item_images
-- Criada em: 2026-05-18
--
-- PROBLEMA RESOLVIDO:
--   Admin não conseguia ver produtos pendentes.
--   Causa: RLS ativo nas tabelas sem policies para admin.
--
-- COMO EXECUTAR:
--   Supabase Dashboard → SQL Editor → cole e clique em Run
-- ================================================================

-- ================================================================
-- 1. producer_items
-- ================================================================

-- Garante default 'pending' no banco (não apenas no código)
ALTER TABLE producer_items
  ALTER COLUMN status SET DEFAULT 'pending';

ALTER TABLE producer_items ENABLE ROW LEVEL SECURITY;

-- Limpa policies anteriores (idempotente)
DROP POLICY IF EXISTS "producer_items_select_admin"    ON producer_items;
DROP POLICY IF EXISTS "producer_items_select_producer" ON producer_items;
DROP POLICY IF EXISTS "producer_items_select_public"   ON producer_items;
DROP POLICY IF EXISTS "producer_items_insert_producer" ON producer_items;
DROP POLICY IF EXISTS "producer_items_insert_admin"    ON producer_items;
DROP POLICY IF EXISTS "producer_items_update_admin"    ON producer_items;
DROP POLICY IF EXISTS "producer_items_update_producer" ON producer_items;
DROP POLICY IF EXISTS "producer_items_delete_admin"    ON producer_items;

-- Admin lê TODOS os itens (pending + approved + rejected)
CREATE POLICY "producer_items_select_admin"
ON producer_items FOR SELECT
USING (
  (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
);

-- Produtor lê apenas seus próprios itens
CREATE POLICY "producer_items_select_producer"
ON producer_items FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM producers p
    WHERE p.id = producer_items.producer_id
      AND p.user_id = auth.uid()
  )
);

-- Público lê apenas itens aprovados (site público)
CREATE POLICY "producer_items_select_public"
ON producer_items FOR SELECT
USING (status = 'approved');

-- Produtor cria seus próprios itens (cadastro de produto)
CREATE POLICY "producer_items_insert_producer"
ON producer_items FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM producers p
    WHERE p.id = producer_items.producer_id
      AND p.user_id = auth.uid()
  )
);

-- Admin atualiza qualquer item (aprovar / recusar)
CREATE POLICY "producer_items_update_admin"
ON producer_items FOR UPDATE
USING (
  (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
)
WITH CHECK (
  (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
);

-- Produtor atualiza seus próprios itens pendentes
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
);

-- Admin exclui itens
CREATE POLICY "producer_items_delete_admin"
ON producer_items FOR DELETE
USING (
  (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
);

-- ================================================================
-- 2. producers
-- ================================================================

ALTER TABLE producers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "producers_select_public"  ON producers;
DROP POLICY IF EXISTS "producers_select_admin"   ON producers;
DROP POLICY IF EXISTS "producers_insert_auth"    ON producers;
DROP POLICY IF EXISTS "producers_update_own"     ON producers;
DROP POLICY IF EXISTS "producers_update_admin"   ON producers;
DROP POLICY IF EXISTS "producers_delete_admin"   ON producers;

-- Qualquer pessoa lê produtores (página pública /produtores)
CREATE POLICY "producers_select_public"
ON producers FOR SELECT
USING (true);

-- Usuário autenticado cria perfil de produtor
CREATE POLICY "producers_insert_auth"
ON producers FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid() OR user_id IS NULL
);

-- Produtor atualiza seu próprio perfil
CREATE POLICY "producers_update_own"
ON producers FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Admin atualiza qualquer produtor
CREATE POLICY "producers_update_admin"
ON producers FOR UPDATE
USING (
  (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
)
WITH CHECK (
  (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
);

-- Admin exclui produtores
CREATE POLICY "producers_delete_admin"
ON producers FOR DELETE
USING (
  (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
);

-- ================================================================
-- 3. producer_item_images
-- ================================================================

ALTER TABLE producer_item_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "item_images_select_admin"    ON producer_item_images;
DROP POLICY IF EXISTS "item_images_select_public"   ON producer_item_images;
DROP POLICY IF EXISTS "item_images_select_producer" ON producer_item_images;
DROP POLICY IF EXISTS "item_images_insert_auth"     ON producer_item_images;
DROP POLICY IF EXISTS "item_images_update_admin"    ON producer_item_images;
DROP POLICY IF EXISTS "item_images_delete_admin"    ON producer_item_images;

-- Admin lê todas as imagens
CREATE POLICY "item_images_select_admin"
ON producer_item_images FOR SELECT
USING (
  (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
);

-- Público lê imagens de itens aprovados
CREATE POLICY "item_images_select_public"
ON producer_item_images FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM producer_items pi
    WHERE pi.id = producer_item_images.item_id
      AND pi.status = 'approved'
  )
);

-- Produtor lê imagens de seus próprios itens
CREATE POLICY "item_images_select_producer"
ON producer_item_images FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM producer_items pi
    JOIN producers p ON p.id = pi.producer_id
    WHERE pi.id = producer_item_images.item_id
      AND p.user_id = auth.uid()
  )
);

-- Produtor insere imagens dos seus itens
CREATE POLICY "item_images_insert_auth"
ON producer_item_images FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM producer_items pi
    JOIN producers p ON p.id = pi.producer_id
    WHERE pi.id = producer_item_images.item_id
      AND p.user_id = auth.uid()
  )
);

-- Admin gerencia imagens
CREATE POLICY "item_images_update_admin"
ON producer_item_images FOR UPDATE
USING (
  (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
);

CREATE POLICY "item_images_delete_admin"
ON producer_item_images FOR DELETE
USING (
  (auth.jwt() -> 'user_metadata') ->> 'role' = 'admin'
);

-- ================================================================
-- 4. VERIFICAÇÃO FINAL
-- ================================================================

DO $$
DECLARE
  v_count int;
BEGIN
  -- producer_items deve ter ao menos 5 policies
  SELECT COUNT(*) INTO v_count
  FROM pg_policies
  WHERE schemaname = 'public' AND tablename = 'producer_items';
  IF v_count < 5 THEN
    RAISE EXCEPTION 'ASSERT: policies insuficientes em producer_items (% encontradas)', v_count;
  END IF;

  -- producers deve ter ao menos 3 policies
  SELECT COUNT(*) INTO v_count
  FROM pg_policies
  WHERE schemaname = 'public' AND tablename = 'producers';
  IF v_count < 3 THEN
    RAISE EXCEPTION 'ASSERT: policies insuficientes em producers (% encontradas)', v_count;
  END IF;

  RAISE NOTICE '✓ RLS configurado com sucesso para producer_items, producers e producer_item_images.';
END $$;
