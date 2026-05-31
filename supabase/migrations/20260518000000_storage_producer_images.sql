-- ======================================================
-- Urban Life SP — Migration: Storage bucket producer-images
-- Criada em: 2026-05-18
--
-- PROBLEMA RESOLVIDO:
--   "new row violates row-level security policy"
--   Bucket "product-images" não existia; sem policies de storage.
--
-- O QUE ESTA MIGRATION FAZ:
--   1. Cria (ou atualiza) o bucket "producer-images" como público
--   2. Define as 4 policies de RLS no storage.objects
--
-- COMO EXECUTAR:
--   Supabase Dashboard → SQL Editor → New query → Cole e clique Run
-- ======================================================

-- ======================================================
-- 1. CRIAR O BUCKET (idempotente)
-- ======================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'producer-images',
  'producer-images',
  true,                                           -- leitura pública (getPublicUrl funciona)
  5242880,                                        -- 5 MB por arquivo
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public           = true,
  file_size_limit  = 5242880;

-- ======================================================
-- 2. POLICIES DE STORAGE (idempotente — drop antes de criar)
-- ======================================================

-- Limpar policies antigas para evitar conflito
DROP POLICY IF EXISTS "storage_producer_images_select" ON storage.objects;
DROP POLICY IF EXISTS "storage_producer_images_insert" ON storage.objects;
DROP POLICY IF EXISTS "storage_producer_images_update" ON storage.objects;
DROP POLICY IF EXISTS "storage_producer_images_delete" ON storage.objects;

-- SELECT: qualquer pessoa pode visualizar imagens (necessário para getPublicUrl)
CREATE POLICY "storage_producer_images_select"
ON storage.objects
FOR SELECT
USING (bucket_id = 'producer-images');

-- INSERT: somente usuários autenticados podem fazer upload
CREATE POLICY "storage_producer_images_insert"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'producer-images');

-- UPDATE: usuários autenticados podem atualizar arquivos do bucket
CREATE POLICY "storage_producer_images_update"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'producer-images');

-- DELETE: usuários autenticados podem remover arquivos do bucket
CREATE POLICY "storage_producer_images_delete"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'producer-images');

-- ======================================================
-- 3. VERIFICAÇÃO FINAL
-- ======================================================

DO $$
DECLARE
  v_count  int;
  v_public boolean;
BEGIN
  -- Bucket deve existir
  SELECT COUNT(*) INTO v_count
  FROM storage.buckets
  WHERE id = 'producer-images';

  IF v_count = 0 THEN
    RAISE EXCEPTION 'ASSERT: bucket producer-images não foi criado.';
  END IF;

  -- Bucket deve ser público
  SELECT public INTO v_public
  FROM storage.buckets
  WHERE id = 'producer-images';

  IF v_public IS NOT TRUE THEN
    RAISE EXCEPTION 'ASSERT: bucket producer-images não está configurado como público.';
  END IF;

  -- As 4 policies devem existir
  SELECT COUNT(*) INTO v_count
  FROM pg_policies
  WHERE schemaname = 'storage'
    AND tablename  = 'objects'
    AND policyname LIKE 'storage_producer_images_%';

  IF v_count < 4 THEN
    RAISE EXCEPTION 'ASSERT: policies de storage incompletas (% de 4 criadas).', v_count;
  END IF;

  RAISE NOTICE '✓ Bucket producer-images criado e policies configuradas com sucesso.';
END $$;
