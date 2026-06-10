import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Package, Clock, CheckCircle, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface ProducerOrdersProps {
  producerId: string;
}

const statusLabels: Record<string, { label: string; color: string }> = {
  pending:    { label: "Pendente",   color: "text-accent" },
  confirmed:  { label: "Confirmado", color: "text-primary" },
  preparing:  { label: "Preparando", color: "text-accent" },
  delivering: { label: "Em entrega", color: "text-primary" },
  delivered:  { label: "Entregue",   color: "text-primary" },
  cancelled:  { label: "Cancelado",  color: "text-destructive" },
};

interface OrderSummary {
  id: string;
  total: number;
  status: string;
  created_at: string;
  delivery_zone: string | null;
}

interface OrderItemEntry {
  id: string;
  quantity: number;
  price: number;
  producer_items: { name: string; image_url: string | null } | null;
}

const ProducerOrders = ({ producerId }: ProducerOrdersProps) => {
  const queryClient = useQueryClient();

  const { data: orders, isLoading } = useQuery({
    queryKey: ["producer-active-orders", producerId],
    queryFn: async () => {
      const { data: producerItems, error: productsError } = await supabase
        .from("producer_items")
        .select("id")
        .eq("producer_id", producerId);

      if (productsError) throw productsError;
      if (!producerItems || producerItems.length === 0) return [];

      const productIds = producerItems.map((p) => p.id);

      // Seleciona apenas campos necessários do pedido — sem dados pessoais do cliente
      const { data: orderItems, error: itemsError } = await supabase
        .from("order_items")
        .select(
          "id, order_id, quantity, price, orders(id, total, status, created_at, delivery_zone), producer_items(name, image_url)"
        )
        .in("product_id", productIds);

      if (itemsError) throw itemsError;
      if (!orderItems) return [];

      const ordersMap: Record<string, { order: OrderSummary; items: OrderItemEntry[] }> = {};
      orderItems.forEach((oi) => {
        const o = oi.orders as OrderSummary | null;
        if (!o) return;
        if (!ordersMap[o.id]) ordersMap[o.id] = { order: o, items: [] };
        ordersMap[o.id].items.push(oi);
      });

      return Object.values(ordersMap).sort(
        (a, b) =>
          new Date(b.order.created_at).getTime() - new Date(a.order.created_at).getTime()
      );
    },
    enabled: !!producerId,
  });

  const updateStatus = useMutation({
    mutationFn: async ({
      orderId,
      status,
    }: {
      orderId: string;
      status: "confirmed" | "preparing" | "delivering" | "delivered";
    }) => {
      const { error } = await supabase
        .from("orders")
        .update({ status })
        .eq("id", orderId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Status atualizado!");
      queryClient.invalidateQueries({ queryKey: ["producer-active-orders"] });
    },
    onError: () => toast.error("Erro ao atualizar status"),
  });

  const nextStatus: Record<string, string> = {
    confirmed:  "preparing",
    preparing:  "delivering",
    delivering: "delivered",
  };

  const nextLabel: Record<string, string> = {
    confirmed:  "Iniciar Preparo",
    preparing:  "Enviar para Entrega",
    delivering: "Marcar como Entregue",
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-5 animate-pulse">
            <div className="h-5 bg-muted rounded w-1/3 mb-3" />
            <div className="h-4 bg-muted rounded w-2/3" />
          </div>
        ))}
      </div>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <div className="bg-secondary/30 border border-border rounded-xl p-8 text-center">
        <Package className="h-10 w-10 mx-auto mb-3 opacity-40 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Nenhum pedido recebido ainda.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
        <Package className="h-5 w-5 text-primary" />
        Pedidos Recebidos
      </h2>
      {orders.map(({ order, items }) => {
        const st = statusLabels[order.status] || statusLabels.pending;
        const next = nextStatus[order.status];

        return (
          <div key={order.id} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs text-muted-foreground">
                  {new Date(order.created_at).toLocaleDateString("pt-BR", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                {order.delivery_zone && (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    📍 {order.delivery_zone}
                  </p>
                )}
              </div>
              <span className={`text-sm font-medium ${st.color}`}>{st.label}</span>
            </div>

            <div className="space-y-1.5 mb-3">
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-sm">
                  <span className="text-foreground">
                    {item.quantity}x {item.producer_items?.name}
                  </span>
                  <span className="text-muted-foreground">
                    R$ {(item.price * item.quantity).toFixed(2).replace(".", ",")}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <p className="font-display font-bold text-foreground">
                R$ {Number(order.total).toFixed(2).replace(".", ",")}
              </p>
              {next && (
                <Button
                  size="sm"
                  onClick={() =>
                    updateStatus.mutate({
                      orderId: order.id,
                      status: next as "confirmed" | "preparing" | "delivering" | "delivered",
                    })
                  }
                  disabled={updateStatus.isPending}
                >
                  {nextLabel[order.status]}
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ProducerOrders;
