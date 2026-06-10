import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/contexts/CartContext";
import { Button } from "@/components/ui/button";
import { ShoppingCart, MapPin, Leaf } from "lucide-react";
import { toast } from "sonner";
import ProductReviews from "@/components/ProductReviews";

const categoryLabels: Record<string, string> = {
  folhosa: "Folhosa",
  legume: "Legume",
  fruta: "Fruta",
  tempero: "Tempero",
  raiz: "Raiz",
};

const categoryEmoji: Record<string, string> = {
  folhosa: "🥬",
  legume: "🥦",
  fruta: "🍅",
  tempero: "🌿",
  raiz: "🥕",
};

interface ProductWithProducer {
  id: string;
  name: string;
  price: number | null;
  category: string;
  weight_grams: number | null;
  unit: string;
  image_url: string | null;
  in_season: boolean;
  producers: {
    name: string;
    location: string;
    origin_seal: string | null;
  } | null;
}

const ProductCard = ({ product }: { product: ProductWithProducer }) => {
  const { addItem } = useCart();

  const handleAdd = () => {
    addItem({
      product_id: product.id,
      name: product.name,
      price: Number(product.price ?? 0),
      producer_name: product.producers?.name ?? "Produtor",
      sku_type: product.category ?? "folhosa",
      image_url: product.image_url ?? undefined,
    });
    toast.success(`${product.name} adicionado à cesta!`);
  };

  return (
    <div className="group rounded-2xl border border-border bg-card overflow-hidden transition-all hover:shadow-lg hover:-translate-y-1">
      <div className="relative aspect-square overflow-hidden bg-secondary/20 flex items-center justify-center">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <span className="text-6xl">
            {categoryEmoji[product.category] ?? "🌱"}
          </span>
        )}
        {product.in_season && (
          <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            <Leaf className="h-3 w-3" /> Na temporada
          </span>
        )}
        <span className="absolute top-3 right-3 rounded-full bg-background/90 px-3 py-1 text-xs font-medium text-foreground">
          {categoryLabels[product.category] ?? product.category}
        </span>
      </div>
      <div className="p-5">
        <h3 className="font-display text-lg font-semibold text-foreground mb-1">{product.name}</h3>
        {product.weight_grams && (
          <p className="text-sm text-muted-foreground mb-3">
            {product.weight_grams}g · {product.unit}
          </p>
        )}

        {product.producers && (
          <div className="flex items-center gap-2 mb-4 p-2.5 rounded-lg bg-primary/5 border border-primary/10">
            <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-foreground truncate">{product.producers.name}</p>
              <p className="text-xs text-muted-foreground truncate">{product.producers.location}</p>
            </div>
            {product.producers.origin_seal && (
              <span className="ml-auto shrink-0 text-[10px] font-medium text-primary bg-primary/10 rounded-full px-2 py-0.5">
                {product.producers.origin_seal}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-muted-foreground">Consulte o preço na cesta</p>
          <Button onClick={handleAdd} size="sm" className="gap-2 bg-primary text-primary-foreground hover:bg-olive-light">
            <ShoppingCart className="h-4 w-4" /> Adicionar
          </Button>
        </div>

        <ProductReviews productId={product.id} />
      </div>
    </div>
  );
};

const ProductGrid = () => {
  const { data: products, isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("producer_items")
        .select("*, producers(name, location, origin_seal)")
        .eq("status", "approved")
        .eq("in_season", true)
        .order("category");
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-border bg-card animate-pulse">
            <div className="aspect-square bg-muted rounded-t-2xl" />
            <div className="p-5 space-y-3">
              <div className="h-5 bg-muted rounded w-3/4" />
              <div className="h-4 bg-muted rounded w-full" />
              <div className="h-10 bg-muted rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!products || products.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <span className="text-5xl mb-4 block">🌱</span>
        <p className="text-lg font-medium">Seleção da semana em preparação.</p>
        <p className="text-sm mt-1">Novos alimentos frescos chegam toda semana — volte em breve!</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
};

export default ProductGrid;
