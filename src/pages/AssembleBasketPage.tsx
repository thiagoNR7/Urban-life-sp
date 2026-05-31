import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ChevronLeft, ShoppingCart, Leaf, ChevronRight, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";

import imgSitio from "@/assets/producer-sitio-raizes.jpg";
import imgJorge from "@/assets/producer-horta-jorge.jpg";
import imgCooperativa from "@/assets/producer-cooperativa.jpg";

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
    description: "Ideal para 1 pessoa ou consumo leve semanal.",
  },
  cesta_media: {
    title: "Cesta Média",
    units: 9,
    audience: "Casal",
    weight: "~7 kg",
    price: 89.9,
    description: "Ideal para casais ou consumo semanal equilibrado.",
  },
  mix_curado: {
    title: "Cesta Grande",
    units: 14,
    audience: "Famílias",
    weight: "~10 kg",
    price: 129.9,
    description: "Ideal para famílias ou maior consumo semanal.",
  },
};

const weeklyBasketItems = [
  { name: "Couve", emoji: "🥬" },
  { name: "Alface Americana", emoji: "🥗" },
  { name: "Rúcula", emoji: "🌿" },
  { name: "Cenoura", emoji: "🥕" },
  { name: "Beterraba", emoji: "🫐" },
  { name: "Maçã Fuji", emoji: "🍎" },
  { name: "Cebolinha", emoji: "🌱" },
  { name: "Tomate Cereja", emoji: "🍅" },
  { name: "Pepino Japonês", emoji: "🥒" },
  { name: "Brócolis", emoji: "🥦" },
  { name: "Espinafre", emoji: "🍃" },
  { name: "Alho", emoji: "🧄" },
  { name: "Ervilha Torta", emoji: "🫛" },
  { name: "Ora-pro-nóbis", emoji: "🌿" },
];

const AssembleBasketPage = () => {
  const { producerId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [currentImage, setCurrentImage] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const skuType = searchParams.get("sku") || "cesta_pequena";
  const basket = basketConfig[skuType as keyof typeof basketConfig];
  const basketItems = weeklyBasketItems.slice(0, basket.units);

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

  const handleAddToCart = () => {
    if (!producer) return;
    addItem({
      product_id: `${producer.id}-${skuType}`,
      name: `${basket.title} - ${producer.name}`,
      price: basket.price,
      producer_name: producer.name,
      image_url: mainImage,
      sku_type: skuType,
    });
    toast.success("Cesta adicionada!");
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

          {/* CARROSSEL PREMIUM */}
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

              {/* Label */}
              <div className="absolute top-4 left-4 bg-background/90 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs font-medium text-foreground shadow">
                {carouselImages[currentImage].label}
              </div>

              {/* Arrows */}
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

              {/* Dots */}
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

            {/* Thumbnails */}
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

          {/* COMPOSIÇÃO PREMIUM */}
          <div className="flex flex-col gap-5">

            {/* Header info */}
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

            {/* Composição da semana */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-foreground">Composição da semana</h2>
                <span className="text-xs text-muted-foreground bg-secondary px-2.5 py-1 rounded-full">
                  {basket.units} itens
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {basketItems.map((item) => (
                  <span
                    key={item.name}
                    className="flex items-center gap-1.5 text-sm bg-secondary border border-border/60 px-3 py-1.5 rounded-full text-foreground/80"
                  >
                    <span>{item.emoji}</span>
                    {item.name}
                  </span>
                ))}
              </div>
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

              <Button
                onClick={handleAddToCart}
                size="lg"
                className="w-full gap-2"
              >
                <ShoppingCart className="h-4 w-4" />
                Adicionar ao carrinho
              </Button>
            </div>

            {/* Embalagem kraft premium */}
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
    </div>
  );
};

export default AssembleBasketPage;
