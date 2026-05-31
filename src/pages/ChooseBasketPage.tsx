import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  MapPin,
  Sprout,
  ChevronLeft,
  Users,
  Scale,
  ShoppingCart,
  BadgeCheck,
  CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import imgSitio from "@/assets/producer-sitio-raizes.jpg";
import imgJorge from "@/assets/producer-horta-jorge.jpg";
import imgCooperativa from "@/assets/producer-cooperativa.jpg";

const fallbackImages: Record<string, string> = {
  "Sítio Raízes Vivas": imgSitio,
  "Horta do Seu Jorge": imgJorge,
  "Cooperativa Terra Fértil": imgCooperativa,
};

const basketOptions = [
  {
    sku_type: "cesta_pequena",
    title: "Cesta Pequena",
    units: 6,
    audience: "1 pessoa",
    description: "Ideal para 1 pessoa ou consumo leve semanal.",
    weight: "~5 kg",
    price: 59.9,
    badge: null,
    featured: false,
  },
  {
    sku_type: "cesta_media",
    title: "Cesta Média",
    units: 9,
    audience: "Casal",
    description: "Ideal para casais ou consumo semanal equilibrado.",
    weight: "~7 kg",
    price: 89.9,
    badge: "Mais pedida 🌱",
    featured: true,
  },
  {
    sku_type: "mix_curado",
    title: "Cesta Grande",
    units: 14,
    audience: "Famílias",
    description: "Ideal para famílias ou maior consumo semanal.",
    weight: "~10 kg",
    price: 129.9,
    badge: null,
    featured: false,
  },
];

const ChooseBasketPage = () => {
  const { producerId } = useParams<{ producerId: string }>();
  const navigate = useNavigate();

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

  const handleChooseBasket = (basket: (typeof basketOptions)[0]) => {
    navigate(`/producers/${producerId}/assemble?sku=${basket.sku_type}`);
  };

  const imageUrl =
    producer?.image_url ||
    fallbackImages[producer?.name || ""] ||
    imgSitio;

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-10">
          <p>Carregando...</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!producer) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-10 text-center">
          <p>Produtor não encontrado.</p>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        <div className="container pt-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/producers")}
          >
            <ChevronLeft /> Voltar
          </Button>
        </div>

        <section className="container py-6">
          <img
            src={imageUrl}
            alt={producer.name}
            className="w-full h-48 object-cover rounded-xl mb-4"
          />

          <h1 className="text-2xl font-bold">{producer.name}</h1>

          <p className="text-muted-foreground flex items-center gap-2">
            <MapPin size={16} /> {producer.location}
          </p>

          {/* 👇 CORREÇÃO AQUI */}
          <div className="mt-3 space-y-1">
            {producer.main_products && (
              <p className="text-sm text-muted-foreground">
                🌿 Principais cultivos: {producer.main_products.join(", ")}
              </p>
            )}

            {producer.years_active && (
              <p className="text-sm text-muted-foreground">
                🧑‍🌾 {producer.years_active} anos de experiência
              </p>
            )}
          </div>
        </section>

        <section className="container pb-12">
          <h2 className="text-xl font-bold mb-2">
            Seleção fresca da semana
          </h2>
          <p className="text-sm text-muted-foreground mb-8">
            Alimentos frescos de hortas urbanas de São Paulo, curados com cuidado para cada perfil.
          </p>

          <div className="grid md:grid-cols-3 gap-6 items-stretch">
            {basketOptions.map((basket) => (
              <div
                key={basket.sku_type}
                className={`relative rounded-2xl p-6 flex flex-col transition-all duration-300 ${
                  basket.featured
                    ? "border-2 border-primary shadow-xl scale-[1.03] bg-card"
                    : "border border-border bg-card/60 hover:shadow-md"
                }`}
              >
                {basket.badge && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-semibold px-4 py-1 rounded-full shadow">
                    {basket.badge}
                  </span>
                )}

                <h3 className="text-xl font-bold mb-1 mt-2">
                  {basket.title}
                </h3>

                <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
                  {basket.description}
                </p>

                <div className="text-sm space-y-2 mb-5 text-foreground/80">
                  <p className="flex items-center gap-2">
                    <span className="text-base">👥</span>
                    <span>{basket.audience}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <span className="text-base">🌿</span>
                    <span>{basket.units} itens selecionados</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <span className="text-base">⚖️</span>
                    <span>Peso aproximado: {basket.weight}</span>
                  </p>
                </div>

                <div className="mt-auto">
                  <p className="text-3xl font-bold mb-4 text-foreground">
                    R$ {basket.price.toFixed(2).replace(".", ",")}
                  </p>

                  <Button
                    className={`w-full gap-2 ${basket.featured ? "bg-primary text-primary-foreground hover:bg-primary/90" : ""}`}
                    variant={basket.featured ? "default" : "outline"}
                    onClick={() => handleChooseBasket(basket)}
                  >
                    <ShoppingCart className="h-4 w-4" />
                    Escolher esta cesta
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Entrega programada */}
          <div className="mt-10 rounded-2xl border border-border bg-card/60 p-6">
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" />
              Entrega programada por região
            </h3>
            <div className="grid sm:grid-cols-2 gap-3 text-sm text-muted-foreground">
              <div className="flex items-center gap-3">
                <BadgeCheck className="h-4 w-4 text-primary shrink-0" />
                <span><strong className="text-foreground">Zona Norte</strong> → quarta-feira</span>
              </div>
              <div className="flex items-center gap-3">
                <BadgeCheck className="h-4 w-4 text-primary shrink-0" />
                <span><strong className="text-foreground">Centro Expandido</strong> → quinta-feira</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default ChooseBasketPage;