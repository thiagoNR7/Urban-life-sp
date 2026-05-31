import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Star, Sprout, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Producer = {
  id: string;
  name: string;
  location: string | null;
  image_url: string | null;
  featured_product: string | null;
  main_products: string[] | null;
  years_active: number | null;
  featured_this_week: boolean | null;
};

type TopProducer = Producer & {
  rank: number;
  qualityScore: number;
  avgRating: number;
  mainBadge: string;
  allBadges: string[];
  weeksInTop7: number;
};

// Mock quality data for top 3 — substituir por dados reais quando disponível no DB
const TOP3_QUALITY = [
  {
    qualityScore: 94,
    avgRating: 4.9,
    mainBadge: "Orgânico Certificado",
    allBadges: ["Orgânico Certificado", "Top Frescor", "Favorito dos Clientes"],
    weeksInTop7: 12,
  },
  {
    qualityScore: 91,
    avgRating: 4.8,
    mainBadge: "Entrega Garantida",
    allBadges: ["Entrega Garantida", "Alta Qualidade"],
    weeksInTop7: 8,
  },
  {
    qualityScore: 88,
    avgRating: 4.7,
    mainBadge: "Frescor Premium",
    allBadges: ["Frescor Premium", "Sustentável"],
    weeksInTop7: 5,
  },
];

const RANK_STYLES = {
  1: {
    rankBadge: "bg-amber-400 text-white",
    score: "text-amber-600",
    border: "border-amber-200",
    ringHover: "hover:border-amber-300",
  },
  2: {
    rankBadge: "bg-zinc-400 text-white",
    score: "text-zinc-500",
    border: "border-zinc-200",
    ringHover: "hover:border-zinc-300",
  },
  3: {
    rankBadge: "bg-orange-300 text-white",
    score: "text-orange-500",
    border: "border-orange-200",
    ringHover: "hover:border-orange-300",
  },
} as const;

// ---------------------------------------------------------------------------
// Podium Card
// ---------------------------------------------------------------------------
const PodiumCard = ({
  producer,
  onDetails,
}: {
  producer: TopProducer;
  onDetails: () => void;
}) => {
  const navigate = useNavigate();
  const s = RANK_STYLES[producer.rank as keyof typeof RANK_STYLES];
  const isFirst = producer.rank === 1;

  return (
    <div
      className={`
        flex flex-col rounded-2xl border bg-card overflow-hidden
        shadow-sm transition-all duration-300
        ${s.border} ${s.ringHover}
        hover:shadow-md
        ${isFirst ? "md:-mt-8 relative z-10" : ""}
      `}
    >
      {/* Image */}
      <div className={`relative overflow-hidden ${isFirst ? "h-56" : "h-44"}`}>
        {producer.image_url ? (
          <img
            src={producer.image_url}
            alt={producer.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-primary/5 flex items-center justify-center">
            <Sprout className="h-10 w-10 text-primary/25" />
          </div>
        )}

        {/* Rank badge */}
        <div
          className={`absolute top-3 left-3 h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold shadow ${s.rankBadge}`}
        >
          {producer.rank}
        </div>

        {/* Main badge — anchored at bottom with gradient */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/45 to-transparent pt-6 pb-3 px-3">
          <span className="bg-white/90 backdrop-blur-sm text-foreground text-xs px-2.5 py-1 rounded-full font-medium shadow-sm">
            {producer.mainBadge}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-5 flex flex-col flex-1">
        <h3
          className={`font-bold text-foreground leading-snug mb-1 ${
            isFirst ? "text-xl" : "text-lg"
          }`}
        >
          {producer.name}
        </h3>

        {producer.location && (
          <p className="text-xs text-muted-foreground flex items-center gap-1 mb-4">
            <MapPin className="h-3 w-3 shrink-0" />
            {producer.location}
          </p>
        )}

        {/* Rating + Score */}
        <div className="flex items-end justify-between mb-5">
          <div className="flex items-center gap-1.5">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="text-sm font-semibold">{producer.avgRating}</span>
            <span className="text-xs text-muted-foreground">/5</span>
          </div>
          <div className="text-right">
            <p className={`text-3xl font-bold leading-none ${s.score}`}>
              {producer.qualityScore}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">Quality Score</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 mt-auto">
          <Button
            size="sm"
            className="flex-1"
            onClick={() => navigate(`/producers/${producer.id}/baskets`)}
          >
            Ver Horta
          </Button>
          <button
            onClick={onDetails}
            className="px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground border border-border/70 rounded-lg transition-colors whitespace-nowrap"
          >
            Ver detalhes
          </button>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Detail Modal
// ---------------------------------------------------------------------------
const ProducerModal = ({
  producer,
  onClose,
}: {
  producer: TopProducer | null;
  onClose: () => void;
}) => {
  const navigate = useNavigate();
  if (!producer) return null;
  const s = RANK_STYLES[producer.rank as keyof typeof RANK_STYLES];

  return (
    <Dialog open={!!producer} onOpenChange={onClose}>
      <DialogContent className="max-w-sm rounded-2xl p-0 overflow-hidden gap-0">
        {/* Image header */}
        <div className="relative h-44 shrink-0">
          {producer.image_url ? (
            <img
              src={producer.image_url}
              alt={producer.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-primary/5 flex items-center justify-center">
              <Sprout className="h-12 w-12 text-primary/25" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          <div
            className={`absolute top-4 left-4 h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold shadow ${s.rankBadge}`}
          >
            {producer.rank}
          </div>
        </div>

        <div className="p-6">
          <DialogHeader className="mb-5 text-left">
            <DialogTitle className="text-xl font-bold">{producer.name}</DialogTitle>
            {producer.location && (
              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {producer.location}
              </p>
            )}
          </DialogHeader>

          {/* Score row */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-muted/40 mb-5">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Quality Score</p>
              <p className={`text-3xl font-bold ${s.score}`}>{producer.qualityScore}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground mb-1">Avaliação média</p>
              <div className="flex items-center gap-1 justify-end">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="text-xl font-bold">{producer.avgRating}</span>
              </div>
            </div>
          </div>

          {/* Selos */}
          <div className="mb-5">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
              Selos
            </p>
            <div className="flex flex-wrap gap-1.5">
              {producer.allBadges.map((badge) => (
                <span
                  key={badge}
                  className="text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full font-medium"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>

          {/* Produtos */}
          {(producer.featured_product || producer.main_products?.length) && (
            <div className="mb-5">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                Produtos principais
              </p>
              <div className="flex flex-wrap gap-1.5">
                {producer.featured_product && (
                  <span className="text-xs bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full font-medium">
                    ★ {producer.featured_product}
                  </span>
                )}
                {producer.main_products?.slice(0, 4).map((p) => (
                  <span
                    key={p}
                    className="text-xs bg-muted text-muted-foreground px-2.5 py-1 rounded-full"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="p-3 rounded-xl bg-muted/40 text-center">
              <p className={`text-2xl font-bold ${s.score}`}>{producer.weeksInTop7}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Semanas no Top 7</p>
            </div>
            <div className="p-3 rounded-xl bg-muted/40 text-center">
              <p className={`text-2xl font-bold ${s.score}`}>#{producer.rank}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Posição atual</p>
            </div>
          </div>

          <Button
            className="w-full"
            onClick={() => navigate(`/producers/${producer.id}/baskets`)}
          >
            Ver Horta e Cestas
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
const ProducerList = () => {
  const navigate = useNavigate();
  const [producers, setProducers] = useState<Producer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProducer, setSelectedProducer] = useState<TopProducer | null>(null);

  useEffect(() => {
    const fetchProducers = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("producers")
        .select(
          "id, name, location, image_url, featured_product, main_products, years_active, featured_this_week"
        )
        .order("featured_this_week", { ascending: false });

      if (error) {
        setError("Erro ao carregar produtores");
      } else {
        setProducers(data || []);
      }
      setLoading(false);
    };

    fetchProducers();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <p className="text-sm text-muted-foreground">Carregando produtores...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20">
        <p className="text-sm text-destructive">{error}</p>
      </div>
    );
  }

  if (producers.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-sm text-muted-foreground">Nenhum produtor encontrado.</p>
      </div>
    );
  }

  // Top 3 with merged quality data
  const top3: TopProducer[] = producers.slice(0, 3).map((p, i) => ({
    ...p,
    rank: i + 1,
    ...TOP3_QUALITY[i],
  }));

  // Remaining producers (position 4+)
  const rest = producers.slice(3);

  // Podium visual order: [2nd, 1st, 3rd]
  const podiumOrder = [
    top3.find((p) => p.rank === 2),
    top3.find((p) => p.rank === 1),
    top3.find((p) => p.rank === 3),
  ].filter((p): p is TopProducer => !!p);

  return (
    <>
      {/* Section label */}
      <div className="flex items-center gap-4 mb-8">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-widest mb-0.5">
            Esta semana
          </p>
          <p className="font-semibold text-foreground">Top 3 Produtores</p>
        </div>
        <div className="h-px flex-1 bg-border/50" />
        <span className="text-xs text-muted-foreground">Atualizado semanalmente</span>
      </div>

      {/* Podium */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end mb-16">
        {podiumOrder.map((producer) => (
          <PodiumCard
            key={producer.id}
            producer={producer}
            onDetails={() => setSelectedProducer(producer)}
          />
        ))}
      </div>

      {/* Outros produtores */}
      {rest.length > 0 && (
        <>
          <div className="flex items-center gap-4 mb-6">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest whitespace-nowrap">
              Outros produtores
            </p>
            <div className="h-px flex-1 bg-border/50" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {rest.map((producer) => (
              <button
                key={producer.id}
                type="button"
                className="flex items-center gap-4 p-4 rounded-xl border border-border/60 bg-card hover:shadow-sm hover:border-border transition-all text-left"
                onClick={() => navigate(`/producers/${producer.id}/baskets`)}
              >
                <div className="h-12 w-12 rounded-lg overflow-hidden bg-primary/5 shrink-0">
                  {producer.image_url ? (
                    <img
                      src={producer.image_url}
                      alt={producer.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Sprout className="h-5 w-5 text-primary/25" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground text-sm truncate">
                    {producer.name}
                  </p>
                  {producer.location && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {producer.location}
                    </p>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground/50 shrink-0" />
              </button>
            ))}
          </div>
        </>
      )}

      {/* Detail modal */}
      <ProducerModal
        producer={selectedProducer}
        onClose={() => setSelectedProducer(null)}
      />
    </>
  );
};

export default ProducerList;
