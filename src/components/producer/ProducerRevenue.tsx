import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DollarSign, ShoppingCart, BarChart3, TrendingUp } from "lucide-react";

interface ProducerRevenueProps {
  producerId: string;
}

const ProducerRevenue = ({ producerId }: ProducerRevenueProps) => {
  const { data: salesData, isLoading } = useQuery({
    queryKey: ["producer-sales", producerId],
    queryFn: async () => {
      const { data: products } = await supabase
        .from("producer_items")
        .select("id, name")
        .eq("producer_id", producerId);

      if (!products || products.length === 0) {
        return { totalRevenue: 0, totalOrders: 0, topProducts: [] };
      }

      const productIds = products.map((p) => p.id);
      const productNames: Record<string, string> = {};
      products.forEach((p) => (productNames[p.id] = p.name));

      // Seleciona apenas campos necessários — sem dados pessoais do cliente
      const { data: orderItems } = await supabase
        .from("order_items")
        .select("id, order_id, product_id, quantity, price, orders(id, status, delivery_zone)")
        .in("product_id", productIds);

      if (!orderItems || orderItems.length === 0) {
        return { totalRevenue: 0, totalOrders: 0, topProducts: [] };
      }

      const totalRevenue = orderItems.reduce(
        (sum, oi) => sum + oi.price * oi.quantity,
        0
      );

      const orderIds = new Set(orderItems.map((oi) => oi.order_id));

      const productCounts: Record<string, { name: string; qty: number; revenue: number }> = {};
      orderItems.forEach((oi) => {
        const name = productNames[oi.product_id] || "Produto";
        if (!productCounts[oi.product_id]) {
          productCounts[oi.product_id] = { name, qty: 0, revenue: 0 };
        }
        productCounts[oi.product_id].qty += oi.quantity;
        productCounts[oi.product_id].revenue += oi.price * oi.quantity;
      });

      const topProducts = Object.values(productCounts)
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 5);

      return { totalRevenue, totalOrders: orderIds.size, topProducts };
    },
    enabled: !!producerId,
  });

  return (
    <div className="space-y-6">
      <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
        <TrendingUp className="h-5 w-5 text-primary" />
        Meu Faturamento
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-xl p-6 text-center">
          <DollarSign className="h-6 w-6 text-primary mx-auto mb-2" />
          <span className="text-3xl font-bold text-foreground">
            R$ {(salesData?.totalRevenue || 0).toFixed(2)}
          </span>
          <p className="text-sm text-muted-foreground mt-1">Receita total</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-6 text-center">
          <ShoppingCart className="h-6 w-6 text-primary mx-auto mb-2" />
          <span className="text-3xl font-bold text-foreground">
            {salesData?.totalOrders || 0}
          </span>
          <p className="text-sm text-muted-foreground mt-1">Pedidos recebidos</p>
        </div>
      </div>

      {salesData?.topProducts && salesData.topProducts.length > 0 ? (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            Produtos Mais Vendidos
          </h3>
          <div className="space-y-3">
            {salesData.topProducts.map((p, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-primary w-5">{i + 1}.</span>
                  <span className="text-foreground">{p.name}</span>
                </div>
                <div className="flex items-center gap-4 text-muted-foreground">
                  <span>{p.qty} vendidos</span>
                  <span className="font-medium text-foreground">
                    R$ {p.revenue.toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : !isLoading ? (
        <div className="bg-secondary/30 border border-border rounded-xl p-8 text-center">
          <ShoppingCart className="h-10 w-10 mx-auto mb-3 opacity-40 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Ainda não há vendas registradas. Seus dados aparecerão aqui quando clientes
            comprarem seus produtos.
          </p>
        </div>
      ) : null}
    </div>
  );
};

export default ProducerRevenue;
