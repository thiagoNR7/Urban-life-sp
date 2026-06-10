-- ================================================================
-- Urban Life SP — Migration: validate_coupon_preview RPC
-- Data: 2026-06-02
--
-- Fornece validação de cupom sem expor a tabela coupons ao cliente.
-- Retorna apenas: valid, discount, message.
-- Não incrementa current_uses — isso é feito em create_order_secure().
-- ================================================================

BEGIN;

CREATE OR REPLACE FUNCTION validate_coupon_preview(
  p_code     text,
  p_subtotal numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_coupon  record;
  v_disc    numeric := 0;
BEGIN
  SELECT * INTO v_coupon
  FROM coupons
  WHERE code     = upper(trim(p_code))
    AND active   = true
    AND (expires_at IS NULL OR expires_at > now())
    AND (max_uses   IS NULL OR current_uses < max_uses);

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'discount', 0, 'message', 'Cupom inválido ou expirado');
  END IF;

  IF v_coupon.min_order IS NOT NULL AND p_subtotal < v_coupon.min_order THEN
    RETURN jsonb_build_object(
      'valid',    false,
      'discount', 0,
      'message',  format('Pedido mínimo: R$ %s', to_char(v_coupon.min_order, 'FM999990D00'))
    );
  END IF;

  IF v_coupon.discount_percent IS NOT NULL AND v_coupon.discount_percent > 0 THEN
    v_disc := round(p_subtotal * (v_coupon.discount_percent / 100.0), 2);
  ELSIF v_coupon.discount_amount IS NOT NULL AND v_coupon.discount_amount > 0 THEN
    v_disc := LEAST(v_coupon.discount_amount, p_subtotal);
  END IF;

  RETURN jsonb_build_object('valid', true, 'discount', v_disc, 'message', 'OK');
END;
$$;

GRANT EXECUTE ON FUNCTION validate_coupon_preview TO anon, authenticated;

COMMIT;
