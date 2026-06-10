-- Configuração de trocas por tipo de cesta
CREATE TABLE IF NOT EXISTS basket_swap_config (
  id          uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  sku_type    text        NOT NULL UNIQUE,
  max_swaps   integer     NOT NULL DEFAULT 1 CHECK (max_swaps >= 0 AND max_swaps <= 10),
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);

INSERT INTO basket_swap_config (sku_type, max_swaps) VALUES
  ('cesta_pequena', 1),
  ('cesta_media',   2),
  ('mix_curado',    2)
ON CONFLICT (sku_type) DO NOTHING;

-- Catálogo semanal de produtos frescos disponíveis para troca
CREATE TABLE IF NOT EXISTS weekly_fresh_products (
  id            uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  name          text        NOT NULL,
  emoji         text        NOT NULL DEFAULT '🌿',
  product_type  text        NOT NULL DEFAULT 'fresh' CHECK (product_type IN ('fresh', 'special')),
  available     boolean     NOT NULL DEFAULT true,
  week_start    date        NOT NULL DEFAULT CURRENT_DATE,
  stock_units   integer     NOT NULL DEFAULT 100,
  created_at    timestamptz DEFAULT now()
);

-- Seed do catálogo padrão de frescos
INSERT INTO weekly_fresh_products (name, emoji, product_type, available, week_start) VALUES
  ('Manga',            '🥭', 'fresh', true,  CURRENT_DATE),
  ('Banana Prata',     '🍌', 'fresh', true,  CURRENT_DATE),
  ('Abacate',          '🥑', 'fresh', true,  CURRENT_DATE),
  ('Abobrinha',        '🥒', 'fresh', true,  CURRENT_DATE),
  ('Batata Doce',      '🍠', 'fresh', true,  CURRENT_DATE),
  ('Agrião',           '🌿', 'fresh', true,  CURRENT_DATE),
  ('Pimentão Vermelho','🫑', 'fresh', true,  CURRENT_DATE),
  ('Repolho',          '🥬', 'fresh', true,  CURRENT_DATE),
  ('Chuchu',           '🫒', 'fresh', true,  CURRENT_DATE),
  ('Salsinha',         '🌱', 'fresh', true,  CURRENT_DATE),
  ('Quiabo',           '🫛', 'fresh', false, CURRENT_DATE),
  ('Mostarda',         '🌿', 'fresh', true,  CURRENT_DATE),
  ('Alho',             '🧄', 'fresh', true,  CURRENT_DATE),
  ('Ora-pro-nóbis',    '🌿', 'fresh', false, CURRENT_DATE);

-- RLS: leitura pública; gestão admin criada em 20260602000000_security_hardening
-- (is_admin() ainda não existe neste ponto da sequência de migrations)
ALTER TABLE basket_swap_config    ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_fresh_products ENABLE ROW LEVEL SECURITY;

-- Limpar policies residuais de execuções anteriores
DROP POLICY IF EXISTS "Admins can manage swap config"     ON basket_swap_config;
DROP POLICY IF EXISTS "Anyone can read swap config"       ON basket_swap_config;
DROP POLICY IF EXISTS "Admins can manage weekly products" ON weekly_fresh_products;
DROP POLICY IF EXISTS "Anyone can read weekly products"   ON weekly_fresh_products;

CREATE POLICY "Anyone can read swap config"
  ON basket_swap_config FOR SELECT
  USING (true);

CREATE POLICY "Anyone can read weekly products"
  ON weekly_fresh_products FOR SELECT
  USING (true);
