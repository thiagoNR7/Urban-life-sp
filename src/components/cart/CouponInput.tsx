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

const CouponInput = ({ subtotal, onApply, onRemove, appliedCode, discount }: CouponInputProps) => {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  const handleApply = async () => {
    if (!code.trim()) return;
    setChecking(true);
    setError("");

    try {
      const { data: coupon } = await supabase
        .from("coupons")
        .select("*")
        .eq("code", code.toUpperCase().trim())
        .eq("active", true)
        .maybeSingle();

      if (!coupon) {
        setError("Cupom inválido");
        return;
      }

      const now = new Date();
      if (coupon.expires_at && new Date(coupon.expires_at) < now) {
        setError("Cupom expirado");
        return;
      }
      if (coupon.max_uses && coupon.current_uses >= coupon.max_uses) {
        setError("Cupom esgotado");
        return;
      }
      if (coupon.min_order && subtotal < Number(coupon.min_order)) {
        setError(`Pedido mínimo: R$ ${Number(coupon.min_order).toFixed(2).replace(".", ",")}`);
        return;
      }

      let disc = 0;
      if (coupon.discount_percent && Number(coupon.discount_percent) > 0) {
        disc = subtotal * (Number(coupon.discount_percent) / 100);
      } else if (coupon.discount_amount && Number(coupon.discount_amount) > 0) {
        disc = Math.min(Number(coupon.discount_amount), subtotal);
      }

      onApply(coupon.code, disc);
    } catch {
      setError("Erro ao verificar cupom");
    } finally {
      setChecking(false);
    }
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
            onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(""); }}
            placeholder="Cupom de desconto"
            className="pl-9 uppercase"
            onKeyDown={(e) => e.key === "Enter" && handleApply()}
          />
        </div>
        <Button variant="outline" onClick={handleApply} disabled={checking || !code.trim()}>
          {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : "Aplicar"}
        </Button>
      </div>
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  );
};

export default CouponInput;
