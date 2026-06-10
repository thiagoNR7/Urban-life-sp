import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tag, X, CheckCircle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface CouponInputProps {
  subtotal: number;
  onApply: (code: string, discount: number) => void;
  onRemove: () => void;
  appliedCode: string | null;
  discount: number;
}

// Valida o cupom via RPC para não expor a tabela coupons ao cliente.
// O desconto exibido é apenas indicativo — o valor real é recalculado
// no servidor em create_order_secure() no momento do pedido.
async function validateCouponPreview(
  code: string,
  subtotal: number
): Promise<{ valid: boolean; discount: number; error?: string }> {
  const { data, error } = await supabase.rpc("validate_coupon_preview", {
    p_code: code.toUpperCase().trim(),
    p_subtotal: subtotal,
  });

  if (error) {
    // Se a função RPC ainda não existir, cai em modo degradado (sem preview)
    if (error.code === "PGRST202" || error.message?.includes("not found")) {
      return { valid: false, discount: 0, error: "Serviço de cupom indisponível" };
    }
    return { valid: false, discount: 0, error: "Cupom inválido" };
  }

  const result = data as { valid: boolean; discount: number; message?: string } | null;
  if (!result || !result.valid) {
    return { valid: false, discount: 0, error: result?.message ?? "Cupom inválido" };
  }

  return { valid: true, discount: result.discount };
}

const CouponInput = ({
  subtotal,
  onApply,
  onRemove,
  appliedCode,
  discount,
}: CouponInputProps) => {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  const handleApply = async () => {
    if (!code.trim()) return;
    setChecking(true);
    setError("");

    const result = await validateCouponPreview(code, subtotal);

    if (!result.valid) {
      setError(result.error ?? "Cupom inválido");
    } else {
      onApply(code.toUpperCase().trim(), result.discount);
    }

    setChecking(false);
  };

  if (appliedCode) {
    return (
      <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary/20">
        <div className="flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium text-foreground">{appliedCode}</span>
          <span className="text-xs text-primary">
            -R$ {discount.toFixed(2).replace(".", ",")}
          </span>
        </div>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onRemove}>
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              setError("");
            }}
            placeholder="Cupom de desconto"
            className="pl-9 uppercase"
            onKeyDown={(e) => e.key === "Enter" && handleApply()}
          />
        </div>
        <Button
          variant="outline"
          onClick={handleApply}
          disabled={checking || !code.trim()}
        >
          {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : "Aplicar"}
        </Button>
      </div>
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  );
};

export default CouponInput;
