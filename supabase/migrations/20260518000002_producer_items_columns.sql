-- ================================================================
-- Urban Life SP — Migration: Colunas obrigatórias em producer_items
-- Criada em: 2026-05-18
--
-- PROBLEMA RESOLVIDO:
--   image_url vinha NULL no painel admin porque a coluna pode não
--   existir em instâncias criadas antes desta migration, ou o UPDATE
--   falhava silenciosamente quando a coluna não era conhecida pelo
--   Supabase TypeScript SDK.
--
-- O QUE ESTA MIGRATION FAZ:
--   Garante que producer_items possua todas as colunas necessárias
--   para o fluxo produtor → admin → aprovação.
--
-- COMO EXECUTAR:
--   Supabase Dashboard → SQL Editor → Cole e clique em Run
-- ================================================================

-- image_url: URL pública da imagem principal do produto
ALTER TABLE producer_items
  ADD COLUMN IF NOT EXISTS image_url text;

-- status: estado de moderação do produto
ALTER TABLE producer_items
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending';

-- submitted_at: quando o produtor enviou para revisão
ALTER TABLE producer_items
  ADD COLUMN IF NOT EXISTS submitted_at timestamptz;

-- reviewed_at: quando o admin aprovou/recusou
ALTER TABLE producer_items
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;

-- review_notes: motivo de recusa (opcional)
ALTER TABLE producer_items
  ADD COLUMN IF NOT EXISTS review_notes text;

-- Garante default 'pending' mesmo em tabelas que já possuem a coluna
ALTER TABLE producer_items
  ALTER COLUMN status SET DEFAULT 'pending';

-- Backfill: itens sem status recebem 'pending'
UPDATE producer_items
SET status = 'pending'
WHERE status IS NULL;

-- Índice para queries de admin filtradas por status
CREATE INDEX IF NOT EXISTS idx_producer_items_status
  ON producer_items(status);

-- Índice para ordenação por data de envio
CREATE INDEX IF NOT EXISTS idx_producer_items_submitted_at
  ON producer_items(submitted_at DESC NULLS LAST);

-- ================================================================
-- VERIFICAÇÃO FINAL
-- ================================================================

DO $$
DECLARE
  v_col text;
BEGIN
  FOREACH v_col IN ARRAY ARRAY[
    'image_url', 'status', 'submitted_at', 'reviewed_at', 'review_notes'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name   = 'producer_items'
        AND column_name  = v_col
    ) THEN
      RAISE EXCEPTION 'ASSERT: coluna producer_items.% não existe após a migration.', v_col;
    END IF;
  END LOOP;

  RAISE NOTICE '✓ Todas as colunas de producer_items verificadas com sucesso.';
END $$;
