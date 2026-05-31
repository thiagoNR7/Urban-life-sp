import { useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useCart } from "@/contexts/CartContext";

const PaymentSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("order_id");
  const { clearCart } = useCart();

  useEffect(() => {
    clearCart();
  }, [clearCart]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container py-20 flex flex-col items-center justify-center text-center">
        <CheckCircle className="h-16 w-16 text-primary mb-6" />
        <h1 className="font-display text-3xl font-bold text-foreground mb-3">
          Pagamento confirmado! 🌱
        </h1>
        <p className="text-muted-foreground mb-2">
          Seu pedido foi realizado com sucesso.
        </p>
        {orderId && (
          <p className="text-sm text-muted-foreground mb-8">
            Código do pedido: <span className="font-mono font-medium text-foreground">{orderId.slice(0, 8)}</span>
          </p>
        )}
        <p className="text-sm text-muted-foreground mb-8">
          Em breve você receberá uma confirmação. Fique de olho no WhatsApp!
        </p>
        <Link to="/products">
          <Button className="bg-primary text-primary-foreground hover:bg-olive-light">
            Continuar Comprando
          </Button>
        </Link>
      </main>
      <Footer />
    </div>
  );
};

export default PaymentSuccessPage;
