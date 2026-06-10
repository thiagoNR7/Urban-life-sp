import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SwapModal, { type SwapItem } from "@/components/basket/SwapModal";
import {
  ChevronLeft,
  ShoppingCart,
  Leaf,
  ChevronRight,
  Scale,
  ArrowLeftRight,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";

import imgSitio from "@/assets/producer-sitio-raizes.jpg";
import imgJorge from "@/assets/producer-horta-jorge.jpg";
import imgCooperativa from "@/assets/producer-cooperativa.jpg";

// ─── Types ───────────────────────────────────────────────────────────────────

type ProductType = "fresh" | "special";

interface BasketItem extends SwapItem {
  product_type: ProductType;
}

// ─── Config ──────────────────────────────────────────────────────────────────

const fallbackImages: Record<string, string> = {
  "Sítio Raízes Vivas": imgSitio,
  "Horta do Seu Jorge": imgJorge,
  "Cooperativa Terra Fértil": imgCooperativa,
};

const basketConfig = {
  cesta_pequena: {
    title: "Cesta Pequena",
    units: 6,
    audience: "1 pessoa",
    weight: "~5 kg",
    price: 59.9,
    maxSwaps: 1,
    description: "Ideal para 1 pessoa ou consumo leve semanal.",
  },
  cesta_media: {
    title: "Cesta Média",
    units: 9,
    audience: "Casal",
    weight: "~7 kg",
    price: 89.9,
    maxSwaps: 2,
    description: "Ideal para casais ou consumo semanal equilibrado.",
  },
  mix_curado: {
    title: "Cesta Grande",
    units: 14,
    audience: "Famílias",
    weight: "~10 kg",
    price: 129.9,
    maxSwaps: 2,
    description: "Ideal para famílias ou maior consumo semanal.",
  },
};

// ─── Weekly Basket Compositions ──────────────────────────────────────────────

const BASKET_COMPOSITIONS: Record<string, BasketItem[]> = {
  cesta_pequena: [
    { id: "couve", name: "Couve", emoji: "🥬", product_type: "fresh" },
    { id: "alface", name: "Alface Americana", emoji: "🥗", product_type: "fresh" },
    { id: "rucula", name: "Rúcula", emoji: "🌿", product_type: "fresh" },
    { id: "cenoura", name: "Cenoura", emoji: "🥕", product_type: "fresh" },
    { id: "beterraba", name: "Beterraba", emoji: "🫐", product_type: "fresh" },
    { id: "maca", name: "Maçã Fuji", emoji: "🍎", product_type: "fresh" },
  ],
  cesta_media: [
    { id: "couve", name: "Couve", emoji: "🥬", product_type: "fresh" },
    { id: "alface", name: "Alface Americana", emoji: "🥗", product_type: "fresh" },
    { id: "rucula", name: "Rúcula", emoji: "🌿", product_type: "fresh" },
    { id: "cenoura", name: "Cenoura", emoji: "🥕", product_type: "fresh" },
    { id: "beterraba", name: "Beterraba", emoji: "🫐", product_type: "fresh" },
    { id: "maca", name: "Maçã Fuji", emoji: "🍎", product_type: "fresh" },
    { id: "cebolinha", name: "Cebolinha", emoji: "🌱", product_type: "fresh" },
    { id: "tomate", name: "Tomate Cereja", emoji: "🍅", product_type: "fresh" },
    { id: "pepino", name: "Pepino Japonês", emoji: "🥒", product_type: "fresh" },
  ],
  mix_curado: [
    { id: "couve", name: "Couve", emoji: "🥬", product_type: "fresh" },
    { id: "alface", name: "Alface Americana", emoji: "🥗", product_type: "fresh" },
    { id: "rucula", name: "Rúcula", emoji: "🌿", product_type: "fresh" },
    { id: "cenoura", name: "Cenoura", emoji: "🥕", product_type: "fresh" },
    { id: "beterraba", name: "Beterraba", emoji: "🫐", product_type: "fresh" },
    { id: "maca", name: "Maçã Fuji", emoji: "🍎", product_type: "fresh" },
    { id: "cebolinha", name: "Cebolinha", emoji: "🌱", product_type: "fresh" },
    { id: "tomate", name: "Tomate Cereja", emoji: "🍅", product_type: "fresh" },
    { id: "pepino", name: "Pepino Japonês", emoji: "🥒", product_type: "fresh" },
    { id: "brocolis", name: "Brócolis", emoji: "🥦", product_type: "fresh" },
    { id: "espinafre", name: "Espinafre", emoji: "🍃", product_type: "fresh" },
    { id: "mel", name: "Mel Silvestre 200g", emoji: "🍯", product_type: "special" },
    { id: "ervilha", name: "Ervilha Torta", emoji: "🫛", product_type: "fresh" },
    { id: "pesto", name: "Pesto de Manjericão", emoji: "🫙", product_type: "special" },
  ],
};

// Available fresh products for swapping (weekly pool)
const FRESH_SWAP_POOL: SwapItem[] = [
  { id: "manga", name: "Manga", emoji: "🥭" },
  { id: "banana", name: "Banana Prata", emoji: "🍌" },
  { id: "abacate", name: "Abacate", emoji: "🥑" },
  { id: "abobrinha", name: "Abobrinha", emoji: "🥒" },
  { id: "batata_doce", name: "Batata Doce", emoji: "🍠" },
  { id: "agriao", name: "Agrião", emoji: "🌿" },
  { id: "pimentao", name: "Pimentão Vermelho", emoji: "🫑" },
  { id: "repolho", name: "Repolho", emoji: "🥬" },
  { id: "chuchu", name: "Chuchu", emoji: "🫒" },
  { id: "salsinha", name: "Salsinha", emoji: "🌱" },
  { id: "quiabo", name: "Quiabo", emoji: "🫛" },
  { id: "mostarda", name: "Mostarda", emoji: "🌿" },
  { id: "alho", name: "Alho", emoji: "🧄" },
  { id: "ora_pro_nobis", name: "Ora-pro-nóbis", emoji: "🌿" },
];

// ─── Component ────────────────────────────────────────────────────────────────

const AssembleBasketPage = () => {
  const { producerId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [currentImage, setCurrentImage] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // swaps: maps basket item id → chosen replacement SwapItem
  const [swaps, setSwaps] = useState<Record<string, SwapItem>>({});
  const [swapTarget, setSwapTarget] = useState<BasketItem | null>(null);

  const skuType = searchParams.get("sku") || "cesta_pequena";
  const basket = basketConfig[skuType as keyof typeof basketConfig];
  const basketItems = BASKET_COMPOSITIONS[skuType] ?? BASKET_COMPOSITIONS.cesta_pequena;

  const maxSwaps = basket.maxSwaps;
  const swapsUsed = Object.keys(swaps).length;
  const swapsLeft = maxSwaps - swapsUsed;

  const { data: producer, isLoading } = useQuery({
    queryKey: ["producer", producerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("producers")
        .select("*")
        .eq("id", producerId!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!producerId,
  });

  const mainImage =
    producer?.image_url || fallbackImages[producer?.name || ""] || imgSitio;

  const carouselImages = [
    { src: mainImage, label: "Colheita da semana" },
    { src: imgSitio, label: "Cesta montada" },
    { src: imgJorge, label: "Produtor parceiro" },
    { src: imgCooperativa, label: producer?.featured_product || "Produto destaque" },
  ];

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % carouselImages.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [isPaused, carouselImages.length]);

  // Build the list of swap options: pool minus items already in basket (by name), minus already-chosen replacements
  const getAvailableForSwap = (targetItem: BasketItem): SwapItem[] => {
    const basketNames = new Set(
      basketItems
        .filter((i) => i.id !== targetItem.id)
        .map((i) => {
          const swapped = swaps[i.id];
          return swapped ? swapped.name : i.name;
        })
    );
    const chosenReplacements = new Set(
      Object.entries(swaps)
        .filter(([id]) => id !== targetItem.id)
        .map(([, v]) => v.name)
    );

    return FRESH_SWAP_POOL.filter(
      (p) => !basketNames.has(p.name) && !chosenReplacements.has(p.name)
    );
  };

  const handleOpenSwap = (item: BasketItem) => {
    if (swapsLeft <= 0 && !swaps[item.id]) {
      toast.error(`Você já usou todas as ${maxSwaps} trocas disponíveis.`);
      return;
    }
    setSwapTarget(item);
  };

  const handleConfirmSwap = (replacement: SwapItem) => {
    if (!swapTarget) return;
    setSwaps((prev) => ({ ...prev, [swapTarget.id]: replacement }));
    setSwapTarget(null);
    toast.success(`${swapTarget.name} substituído por ${replacement.name}.`);
  };

  const handleRevertSwap = (itemId: string) => {
    setSwaps((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  };

  const handleAddToCart = () => {
    if (!producer) return;

    const swapList = Object.entries(swaps).map(([originalId, replacement]) => {
      const original = basketItems.find((i) => i.id === originalId)!;
      return { original: original.name, replacement: replacement.name };
    });

    addItem({
      product_id: `${producer.id}-${skuType}`,
      name: `${basket.title} - ${producer.name}`,
      price: basket.price,
      producer_name: producer.name,
      image_url: mainImage,
      sku_type: skuType,
      customizations: swapList.length > 0 ? swapList : undefined,
    });

    toast.success("Cesta adicionada ao carrinho!");
    navigate("/cart");
  };

  if (isLoading) return <div>Carregando...</div>;
  if (!producer) return <div>Produtor não encontrado</div>;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="container py-10 flex-1">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" /> Voltar
        </button>

        <div className="grid lg:grid-cols-2 gap-10">

          {/* CARROSSEL */}
          <div
            className="rounded-2xl border border-border overflow-hidden bg-card"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div className="relative h-[380px]">
              {carouselImages.map((img, i) => (
                <img
                  key={i}
                  src={img.src}
                  alt={img.label}
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                    i === currentImage ? "opacity-100" : "opacity-0"
                  }`}
                />
              ))}

              <div className="absolute top-4 left-4 bg-background/90 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs font-medium text-foreground shadow">
                {carouselImages[currentImage].label}
              </div>

              <button
                onClick={() =>
                  setCurrentImage((prev) =>
                    prev === 0 ? carouselImages.length - 1 : prev - 1
                  )
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 bg-background/90 backdrop-blur-sm p-2 rounded-full shadow hover:bg-background transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() =>
                  setCurrentImage((prev) => (prev + 1) % carouselImages.length)
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-background/90 backdrop-blur-sm p-2 rounded-full shadow hover:bg-background transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
                {carouselImages.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentImage(i)}
                    className={`rounded-full transition-all duration-300 ${
                      i === currentImage
                        ? "w-6 h-2 bg-white"
                        : "w-2 h-2 bg-white/40"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 p-3 bg-card">
              {carouselImages.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentImage(i)}
                  className={`relative h-18 overflow-hidden rounded-lg transition-all ${
                    i === currentImage
                      ? "ring-2 ring-primary"
                      : "opacity-60 hover:opacity-100"
                  }`}
                >
                  <img
                    src={img.src}
                    alt={img.label}
                    className="w-full h-20 object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* COMPOSIÇÃO */}
          <div className="flex flex-col gap-5">

            {/* Header */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-3 text-primary">
                <Leaf className="h-4 w-4" />
                <span className="text-xs font-semibold tracking-widest uppercase">
                  Seleção fresca da semana
                </span>
              </div>

              <h1 className="text-2xl font-bold text-foreground mb-1">{basket.title}</h1>
              <p className="text-sm text-muted-foreground mb-4">{basket.description}</p>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-secondary/50 rounded-xl p-3">
                  <p className="text-lg font-bold text-foreground">{basket.units}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Itens</p>
                </div>
                <div className="bg-secondary/50 rounded-xl p-3">
                  <p className="text-lg font-bold text-foreground">{basket.audience}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Para</p>
                </div>
                <div className="bg-secondary/50 rounded-xl p-3">
                  <div className="flex items-center justify-center gap-1">
                    <Scale className="h-3.5 w-3.5 text-primary" />
                    <p className="text-sm font-bold text-foreground">{basket.weight}</p>
                  </div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Aprox.</p>
                </div>
              </div>

              <p className="text-[10px] text-muted-foreground mt-2 text-center">
                Peso aproximado — pode variar conforme sazonalidade
              </p>
            </div>

            {/* Personalização Inteligente */}
            <div className="bg-card border border-border rounded-2xl p-6">
              {/* Banner de trocas */}
              <div
                className={`flex items-center gap-3 rounded-xl px-4 py-3 mb-5 ${
                  swapsLeft === 0
                    ? "bg-secondary/50 border border-border"
                    : "bg-primary/5 border border-primary/20"
                }`}
              >
                <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-primary/10 shrink-0">
                  <Sparkles className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    Personalização Inteligente
                  </p>
                  {swapsLeft > 0 ? (
                    <p className="text-xs text-primary font-medium">
                      🔄 Você possui {swapsLeft} troca{swapsLeft !== 1 ? "s" : ""} disponíve{swapsLeft !== 1 ? "is" : "l"}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Trocas utilizadas ({maxSwaps}/{maxSwaps})
                    </p>
                  )}
                </div>
                {swapsUsed > 0 && (
                  <Badge variant="secondary" className="shrink-0 text-[10px]">
                    {swapsUsed} troca{swapsUsed !== 1 ? "s" : ""}
                  </Badge>
                )}
              </div>

              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-foreground">Composição da semana</h2>
                <span className="text-xs text-muted-foreground bg-secondary px-2.5 py-1 rounded-full">
                  {basket.units} itens
                </span>
              </div>

              <div className="space-y-2">
                {basketItems.map((item) => {
                  const replacement = swaps[item.id];
                  const isSwapped = !!replacement;
                  const isFresh = item.product_type === "fresh";

                  return (
                    <div
                      key={item.id}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all ${
                        isSwapped
                          ? "border-primary/30 bg-primary/5"
                          : "border-border/60 bg-secondary/20"
                      }`}
                    >
                      {/* Emoji + name */}
                      <span className="text-lg leading-none shrink-0">
                        {isSwapped ? replacement.emoji : item.emoji}
                      </span>
                      <div className="flex-1 min-w-0">
                        {isSwapped ? (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-semibold text-primary truncate">
                              {replacement.name}
                            </span>
                            <span className="text-[10px] text-muted-foreground line-through">
                              {item.name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm font-medium text-foreground/80 truncate block">
                            {item.name}
                          </span>
                        )}
                      </div>

                      {/* Badge tipo */}
                      {item.product_type === "special" && (
                        <Badge
                          variant="outline"
                          className="text-[10px] border-amber-300 text-amber-700 bg-amber-50 shrink-0"
                        >
                          Especial
                        </Badge>
                      )}

                      {/* Ações */}
                      {isFresh && (
                        <div className="shrink-0">
                          {isSwapped ? (
                            <button
                              onClick={() => handleRevertSwap(item.id)}
                              className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-secondary"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Desfazer
                            </button>
                          ) : (
                            <button
                              onClick={() => handleOpenSwap(item)}
                              disabled={swapsLeft <= 0}
                              className={`flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-all ${
                                swapsLeft > 0
                                  ? "text-primary border-primary/30 hover:bg-primary/5"
                                  : "text-muted-foreground border-border/40 cursor-not-allowed opacity-50"
                              }`}
                            >
                              <ArrowLeftRight className="h-3 w-3" />
                              Trocar
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Legenda */}
              <p className="text-[11px] text-muted-foreground mt-4 text-center leading-relaxed">
                Substitua produtos frescos por outros frescos disponíveis na semana.
                Produtos especiais não participam das trocas.
              </p>
            </div>

            {/* Preço e CTA */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-end justify-between mb-5">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Valor total</p>
                  <p className="text-3xl font-bold text-foreground">
                    R$ {basket.price.toFixed(2).replace(".", ",")}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground text-right">
                  Horta:<br />
                  <strong className="text-foreground/80">{producer.name}</strong>
                </p>
              </div>

              {swapsUsed > 0 && (
                <div className="mb-4 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2.5">
                  <p className="text-xs font-semibold text-primary mb-1">
                    Personalização aplicada
                  </p>
                  {Object.entries(swaps).map(([originalId, replacement]) => {
                    const original = basketItems.find((i) => i.id === originalId)!;
                    return (
                      <p key={originalId} className="text-xs text-muted-foreground">
                        {original.emoji} {original.name} → {replacement.emoji} {replacement.name}
                      </p>
                    );
                  })}
                </div>
              )}

              <Button onClick={handleAddToCart} size="lg" className="w-full gap-2">
                <ShoppingCart className="h-4 w-4" />
                Adicionar ao carrinho
              </Button>
            </div>

            {/* Embalagem kraft */}
            <div className="rounded-2xl border border-border/60 bg-secondary/30 p-5">
              <div className="flex items-start gap-3 mb-3">
                <div
                  className="h-9 w-9 rounded-lg flex items-center justify-center text-lg shrink-0"
                  style={{ backgroundColor: "#C8A07A22" }}
                >
                  📦
                </div>
                <div>
                  <p className="font-semibold text-sm text-foreground">Embalagem kraft premium</p>
                  <p className="text-xs text-muted-foreground">Sacola artesanal, minimalista e sustentável</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {["Colhido hoje 🌱", "QR code da horta", "Carimbo artesanal", "100% sustentável"].map(
                  (tag) => (
                    <span
                      key={tag}
                      className="text-xs border border-primary/20 text-primary/70 px-2.5 py-1 rounded-full bg-primary/5"
                    >
                      {tag}
                    </span>
                  )
                )}
              </div>
              <p className="text-xs text-muted-foreground italic">
                "Alimentos frescos de hortas urbanas de São Paulo — entregue fresco no mesmo dia"
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />

      {/* Swap Modal */}
      {swapTarget && (
        <SwapModal
          open={!!swapTarget}
          currentItem={swapTarget}
          availableItems={getAvailableForSwap(swapTarget)}
          onConfirm={handleConfirmSwap}
          onClose={() => setSwapTarget(null)}
        />
      )}
    </div>
  );
};

export default AssembleBasketPage;
