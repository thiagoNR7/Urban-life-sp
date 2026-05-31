import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Package, Plus, Trash2, Clock } from "lucide-react";

const categoryLabels: Record<string, string> = {
  folhosa: "🥬 Folhosa",
  legume: "🥦 Legume",
  fruta: "🍅 Fruta",
  tempero: "🌿 Tempero",
  raiz: "🥕 Raiz",
};

const statusLabels: Record<string, { label: string; color: string }> = {
  pending: { label: "Pendente", color: "bg-yellow-100 text-yellow-800" },
  approved: { label: "Aprovado", color: "bg-green-100 text-green-800" },
  rejected: { label: "Rejeitado", color: "bg-red-100 text-red-800" },
};

interface ProducerProductsProps {
  producerId: string;
}

const ProducerProducts = ({ producerId }: ProducerProductsProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: items } = useQuery({
    queryKey: ["my-producer-items", producerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("producer_items")
        .select("*")
        .eq("producer_id", producerId)
        .order("category")
        .order("name");
      if (error) throw error;
      return data;
    },
    enabled: !!producerId,
  });

  const toggleSeason = useMutation({
    mutationFn: async ({ id, in_season }: { id: string; in_season: boolean }) => {
      const { error } = await supabase
        .from("producer_items")
        .update({ in_season })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-producer-items"] }),
  });

  const deleteItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("producer_items")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-producer-items"] });
    },
  });

  const pendingItems = items?.filter((i: any) => i.status === "pending") || [];

  return (
    <div className="space-y-6">
      {/* Pending alert */}
      {pendingItems.length > 0 && (
        <div className="bg-accent/30 border border-accent rounded-xl p-4 flex items-start gap-3">
          <Clock className="h-5 w-5 text-accent-foreground shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-foreground">
              {pendingItems.length} produto{pendingItems.length > 1 ? "s" : ""} aguardando aprovação
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Nosso time revisa em até 4 horas.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold text-foreground">Meus Produtos</h2>
        <Button size="sm" className="gap-1.5" onClick={() => navigate("/producer/new-product")}>
          <Plus className="h-4 w-4" />
          Novo Produto
        </Button>
      </div>

      {/* Items list */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {items?.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <Package className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p>Nenhum produto cadastrado ainda.</p>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 gap-1.5"
              onClick={() => navigate("/producer/new-product")}
            >
              <Plus className="h-4 w-4" />
              Cadastrar primeiro produto
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {items?.map((item) => {
              const status = (item as any).status || "approved";
              const statusInfo = statusLabels[status] || statusLabels.approved;

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between px-4 py-3 hover:bg-secondary/30 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-lg">
                      {categoryLabels[item.category]?.split(" ")[0] || "🌱"}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm text-foreground truncate">{item.name}</p>
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${statusInfo.color}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {item.weight_grams}g · {item.unit} · {categoryLabels[item.category]?.split(" ")[1] || item.category}
                      </p>
                      {(item as any).review_notes && status === "rejected" && (
                        <p className="text-xs text-destructive mt-0.5">
                          Motivo: {(item as any).review_notes}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {status === "approved" && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">Na temporada</span>
                        <Switch
                          checked={item.in_season}
                          onCheckedChange={(checked) =>
                            toggleSeason.mutate({ id: item.id, in_season: checked })
                          }
                        />
                      </div>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => deleteItem.mutate(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProducerProducts;
