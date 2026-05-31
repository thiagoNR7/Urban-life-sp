-- ================================================================
-- Urban Life SP — Migration: Colunas image_url_2 e image_url_3
-- Criada em: 2026-05-18
--
-- DECISÃO TÉCNICA:
--   Armazenar até 3 imagens por produto diretamente em
--   producer_items, sem tabela separada de imagens.
--
-- COMO EXECUTAR:
--   Supabase Dashboard → SQL Editor → Cole e clique em Run
-- ================================================================

ALTER TABLE producer_items
  ADD COLUMN IF NOT EXISTS image_url_2 text,
  ADD COLUMN IF NOT EXISTS image_url_3 text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name   = 'producer_items'
      AND column_name  = 'image_url_2'
  ) THEN
    RAISE EXCEPTION 'ASSERT: image_url_2 não existe após a migration.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name   = 'producer_items'
      AND column_name  = 'image_url_3'
  ) THEN
    RAISE EXCEPTION 'ASSERT: image_url_3 não existe após a migration.';
  END IF;

  RAISE NOTICE '✓ image_url_2 e image_url_3 adicionados a producer_items.';
END $$;
