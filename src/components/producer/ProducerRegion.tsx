import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MapPin, Save, Truck, Package, Clock, CheckCircle, XCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

const orderStatusMap: Record<string, { label: string; color: string; icon: typeof Package }> = {
  pending:    { label: "Pendente",   color: "text-accent",      icon: Clock },
  confirmed:  { label: "Confirmado", color: "text-primary",     icon: CheckCircle },
  preparing:  { label: "Preparando", color: "text-accent",      icon: Package },
  delivering: { label: "Em entrega", color: "text-primary",     icon: Truck },
  delivered:  { label: "Entregue",   color: "text-primary",     icon: CheckCircle },
  cancelled:  { label: "Cancelado",  color: "text-destructive", icon: XCircle },
};

interface ProducerRegionProps {
  producerId: string;
  currentLocation: string;
}

interface OrderEntry {
  id: string;
  status: string;
  created_at: string;
  delivery_zone: string | null;
  delivery_date: string | null;
}

interface OrderItemRegionEntry {
  id: string;
  quantity: number;
  producer_items: { name: string; producer_id: string } | null;
}

const ProducerRegion = ({ producerId, currentLocation }: ProducerRegionProps) => {
  const queryClient = useQueryClient();
  const [location, setLocation] = useState(currentLocation);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLocation(currentLocation);
  }, [currentLocation]);

  const { data: zones } = useQuery({
    queryKey: ["delivery-zones"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("delivery_zones")
        .select("id, zone_name, cep_prefix, minimum_order")
        .eq("active", true)
        .order("zone_name");
      if (error) throw error;
      return data;
    },
  });

  const { data: activeOrders } = useQuery({
    queryKey: ["producer-active-orders-region", producerId],
    queryFn: async () => {
      // Busca apenas campos necessários — sem dados pessoais do cliente
      const { data: producerItems } = await supabase
        .from("producer_items")
        .select("id")
        .eq("producer_id", producerId);

      if (!producerItems || producerItems.length === 0) return [];

      const productIds = producerItems.map((p) => p.id);

      const { data: orderItems, error } = await supabase
        .from("order_items")
        .select(
          "id, order_id, quantity, producer_items(name, producer_id), orders(id, status, created_at, delivery_zone, delivery_date)"
        )
        .in("product_id", productIds);

      if (error) throw error;

      // Agrupar itens por pedido
      const ordersMap: Record<string, { order: OrderEntry; items: OrderItemRegionEntry[] }> = {};
      (orderItems || []).forEach((oi) => {
        const o = oi.orders as OrderEntry | null;
        if (!o) return;
        if (!["pending", "confirmed", "preparing", "delivering"].includes(o.status)) return;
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

  const handleSaveLocation = async () => {
    if (!location.trim()) return toast.error("Localização é obrigatória.");
    setSaving(true);
    const { error } = await supabase
      .from("producers")
      .update({ location })
      .eq("id", producerId);
    if (error) {
      toast.error("Erro ao salvar: " + error.message);
    } else {
      toast.success("Localização atualizada!");
      queryClient.invalidateQueries({ queryKey: ["my-producer"] });
    }
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
        <MapPin className="h-5 w-5 text-primary" />
        Região de Atendimento
      </h2>

      <div className="bg-card border border-border rounded-xl p-5 space-y-4">
        <div>
          <Label className="text-sm font-semibold">Sua localização</Label>
          <p className="text-xs text-muted-foreground mb-2">
            Endereço ou bairro onde sua horta está localizada.
          </p>
          <div className="flex gap-2">
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ex: Zona Sul – São Paulo, SP"
              className="flex-1"
            />
            <Button
              size="sm"
              onClick={handleSaveLocation}
              disabled={saving || location === currentLocation}
              className="gap-1.5"
            >
              <Save className="h-4 w-4" />
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-1 flex items-center gap-2">
          <Package className="h-4 w-4 text-primary" />
          Rastreamento de Pedidos
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          Acompanhe os pedidos que contêm seus produtos.
        </p>

        {activeOrders && activeOrders.length > 0 ? (
          <div className="space-y-3">
            {activeOrders.map(({ order, items }) => {
              const statusInfo = orderStatusMap[order.status] || orderStatusMap.pending;
              const StatusIcon = statusInfo.icon;

              return (
                <div
                  key={order.id}
                  className="border border-border rounded-lg p-4 bg-secondary/10 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      {new Date(order.created_at).toLocaleDateString("pt-BR")}
                      {order.delivery_zone ? ` · ${order.delivery_zone}` : ""}
                    </p>
                    <Badge variant="outline" className={`gap-1 ${statusInfo.color}`}>
                      <StatusIcon className="h-3 w-3" />
                      {statusInfo.label}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((item) => (
                      <span
                        key={item.id}
                        className="text-xs bg-primary/10 text-primary rounded-full px-2 py-0.5"
                      >
                        {item.producer_items?.name} × {item.quantity}
                      </span>
                    ))}
                  </div>
                  {order.delivery_date && (
                    <p className="text-xs text-muted-foreground">
                      Entrega prevista:{" "}
                      {new Date(order.delivery_date + "T00:00:00").toLocaleDateString("pt-BR")}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-secondary/30 rounded-lg p-6 text-center">
            <CheckCircle className="h-8 w-8 mx-auto mb-2 opacity-40 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Nenhum pedido em andamento no momento.
            </p>
          </div>
        )}
      </div>

      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-1 flex items-center gap-2">
          <Truck className="h-4 w-4 text-primary" />
          Zonas de entrega da plataforma
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          Confira as regiões atendidas pela Urban Life. Entregas nas terças e sextas.
        </p>

        {zones && zones.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {zones.map((zone) => (
              <div key={zone.id} className="border border-border rounded-lg p-3 bg-secondary/20">
                <p className="font-medium text-sm text-foreground">{zone.zone_name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  CEP: {zone.cep_prefix}xxx · Pedido mín. R${" "}
                  {Number(zone.minimum_order).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-secondary/30 rounded-lg p-6 text-center">
            <MapPin className="h-8 w-8 mx-auto mb-2 opacity-40 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Nenhuma zona de entrega configurada ainda.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProducerRegion;
