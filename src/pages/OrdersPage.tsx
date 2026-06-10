import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Navigate } from "react-router-dom";
import { Package, Clock, CheckCircle, Truck, ChefHat, XCircle } from "lucide-react";

const statusConfig: Record<string, { label: string; color: string; icon: typeof Package }> = {
  pending:    { label: "Pendente",    color: "text-accent",       icon: Clock },
  confirmed:  { label: "Confirmado",  color: "text-primary",      icon: CheckCircle },
  preparing:  { label: "Preparando",  color: "text-accent",       icon: ChefHat },
  delivering: { label: "Em entrega",  color: "text-primary",      icon: Truck },
  delivered:  { label: "Entregue",    color: "text-primary",      icon: CheckCircle },
  cancelled:  { label: "Cancelado",   color: "text-destructive",  icon: XCircle },
};

const statusOrder = ["pending", "confirmed", "preparing", "delivering", "delivered"];

const OrderTimeline = ({ currentStatus }: { currentStatus: string }) => {
  if (currentStatus === "cancelled") {
    return (
      <div className="flex items-center gap-1.5 text-xs text-destructive">
        <XCircle className="h-3.5 w-3.5" /> Pedido cancelado
      </div>
    );
  }

  const currentIdx = statusOrder.indexOf(currentStatus);

  return (
    <div className="flex items-center gap-1 mt-3">
      {statusOrder.map((s, i) => {
        const cfg = statusConfig[s];
        const active = i <= currentIdx;
        return (
          <div key={s} className="flex items-center gap-1">
            <div
              className={`h-2 w-2 rounded-full ${active ? "bg-primary" : "bg-muted"}`}
              title={cfg.label}
            />
            {i < statusOrder.length - 1 && (
              <div className={`h-0.5 w-4 sm:w-6 ${i < currentIdx ? "bg-primary" : "bg-muted"}`} />
            )}
          </div>
        );
      })}
      <span className="text-[10px] text-muted-foreground ml-1">
        {statusConfig[currentStatus]?.label}
      </span>
    </div>
  );
};

const OrdersPage = () => {
  const { user, loading: authLoading } = useAuth();

  const { data: orders, isLoading } = useQuery({
    queryKey: ["orders", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, status, total, created_at, delivery_zone, coupon_code, discount")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: allOrderItems } = useQuery({
    queryKey: ["order-items", user?.id],
    queryFn: async () => {
      if (!orders || orders.length === 0) return {};
      const orderIds = orders.map((o) => o.id);
      const { data, error } = await supabase
        .from("order_items")
        .select("id, order_id, quantity, price, producer_items(name, image_url)")
        .in("order_id", orderIds);
      if (error) throw error;

      const grouped: Record<string, typeof data> = {};
      data?.forEach((item) => {
        if (!grouped[item.order_id]) grouped[item.order_id] = [];
        grouped[item.order_id].push(item);
      });
      return grouped;
    },
    enabled: !!orders && orders.length > 0,
  });

  if (authLoading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container py-10">
        <h1 className="font-display text-3xl font-bold text-foreground mb-8">Meus Pedidos</h1>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
                <div className="h-5 bg-muted rounded w-1/3 mb-3" />
                <div className="h-4 bg-muted rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : orders?.length === 0 ? (
          <div className="text-center py-16">
            <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">Nenhum pedido ainda.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders?.map((order) => {
              const status = statusConfig[order.status] || statusConfig.pending;
              const StatusIcon = status.icon;
              const items = allOrderItems?.[order.id] || [];

              return (
                <div key={order.id} className="rounded-xl border border-border bg-card p-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs text-muted-foreground">
                      {new Date(order.created_at).toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    <div className={`flex items-center gap-1.5 text-sm font-medium ${status.color}`}>
                      <StatusIcon className="h-4 w-4" />
                      {status.label}
                    </div>
                  </div>

                  {items.length > 0 && (
                    <div className="flex flex-wrap gap-2 my-3">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50 text-xs"
                        >
                          {item.producer_items?.image_url && (
                            <img
                              src={item.producer_items.image_url}
                              alt={item.producer_items?.name}
                              className="h-6 w-6 rounded object-cover"
                            />
                          )}
                          <span className="text-foreground font-medium">
                            {item.quantity}x {item.producer_items?.name || "Produto"}
                          </span>
                          <span className="text-muted-foreground">
                            R$ {(item.price * item.quantity).toFixed(2).replace(".", ",")}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <div>
                      {order.delivery_zone && (
                        <p className="text-xs text-muted-foreground">
                          📍 {order.delivery_zone}
                        </p>
                      )}
                      {order.coupon_code && (
                        <p className="text-xs text-primary mt-0.5">
                          Cupom: {order.coupon_code} (-R${" "}
                          {Number(order.discount || 0).toFixed(2).replace(".", ",")})
                        </p>
                      )}
                    </div>
                    <p className="font-display text-xl font-bold text-foreground">
                      R$ {Number(order.total).toFixed(2).replace(".", ",")}
                    </p>
                  </div>

                  <OrderTimeline currentStatus={order.status} />
                </div>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default OrdersPage;
