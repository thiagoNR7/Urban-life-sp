import { useAuth } from "@/contexts/AuthContext";
import { Navigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  Shield,
  Check,
  X,
  Clock,
  Package,
  Search,
  RefreshCw,
  CheckCircle,
  XCircle,
  Hourglass,
  Layers,
  ChevronRight,
  ChevronLeft,
  Eye,
  ImageOff,
  Sparkles,
  ArrowLeftRight,
  Minus,
  Plus,
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

// ─── Types ───────────────────────────────────────────────────────────────────

type StatusFilter = "all" | "pending" | "approved" | "rejected";

interface ProducerItem {
  id: string;
  name: string;
  category: string;
  unit: string;
  weight_grams: number | null;
  image_url: string | null;
  image_url_2: string | null;
  image_url_3: string | null;
  in_season: boolean;
  status: string;
  review_notes: string | null;
  reviewed_at: string | null;
  submitted_at: string | null;
  created_at: string;
  producers: {
    id: string;
    name: string;
    location: string;
  } | null;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  folhosa: "Folhosa",
  legume: "Legume",
  fruta: "Fruta",
  tempero: "Tempero",
  raiz: "Raiz",
};

const CATEGORY_EMOJI: Record<string, string> = {
  folhosa: "🥬",
  legume: "🥦",
  fruta: "🍅",
  tempero: "🌿",
  raiz: "🥕",
};

const STATUS_CONFIG = {
  pending: {
    label: "Pendente",
    variant: "outline" as const,
    icon: Hourglass,
    color: "text-amber-600",
    bg: "bg-amber-50 border-amber-200",
  },
  approved: {
    label: "Aprovado",
    variant: "default" as const,
    icon: CheckCircle,
    color: "text-primary",
    bg: "bg-primary/5 border-primary/20",
  },
  rejected: {
    label: "Recusado",
    variant: "destructive" as const,
    icon: XCircle,
    color: "text-destructive",
    bg: "bg-destructive/5 border-destructive/20",
  },
};

// ─── Personalization Panel ───────────────────────────────────────────────────

const SWAP_CONFIG_DEFAULTS = {
  cesta_pequena: { label: "Cesta Pequena", maxSwaps: 1 },
  cesta_media: { label: "Cesta Média", maxSwaps: 2 },
  mix_curado: { label: "Cesta Grande", maxSwaps: 2 },
};

const INITIAL_FRESH_POOL = [
  { id: "manga", name: "Manga", emoji: "🥭", available: true },
  { id: "banana", name: "Banana Prata", emoji: "🍌", available: true },
  { id: "abacate", name: "Abacate", emoji: "🥑", available: true },
  { id: "abobrinha", name: "Abobrinha", emoji: "🥒", available: true },
  { id: "batata_doce", name: "Batata Doce", emoji: "🍠", available: true },
  { id: "agriao", name: "Agrião", emoji: "🌿", available: true },
  { id: "pimentao", name: "Pimentão Vermelho", emoji: "🫑", available: true },
  { id: "repolho", name: "Repolho", emoji: "🥬", available: true },
  { id: "chuchu", name: "Chuchu", emoji: "🫒", available: true },
  { id: "salsinha", name: "Salsinha", emoji: "🌱", available: true },
  { id: "quiabo", name: "Quiabo", emoji: "🫛", available: false },
  { id: "mostarda", name: "Mostarda", emoji: "🌿", available: true },
  { id: "alho", name: "Alho", emoji: "🧄", available: true },
  { id: "ora_pro_nobis", name: "Ora-pro-nóbis", emoji: "🌿", available: false },
];

const PersonalizationPanel = () => {
  const [swapConfig, setSwapConfig] = useState(SWAP_CONFIG_DEFAULTS);
  const [freshPool, setFreshPool] = useState(INITIAL_FRESH_POOL);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    toast.success("Configurações de personalização salvas!");
    setTimeout(() => setSaved(false), 2000);
  };

  const adjustSwaps = (sku: keyof typeof SWAP_CONFIG_DEFAULTS, delta: number) => {
    setSwapConfig((prev) => ({
      ...prev,
      [sku]: {
        ...prev[sku],
        maxSwaps: Math.min(5, Math.max(0, prev[sku].maxSwaps + delta)),
      },
    }));
  };

  const togglePool = (id: string) => {
    setFreshPool((prev) =>
      prev.map((p) => (p.id === id ? { ...p, available: !p.available } : p))
    );
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <Sparkles className="h-4.5 w-4.5 text-primary" />
          </div>
          <div>
            <h2 className="font-semibold text-foreground">Personalização Inteligente</h2>
            <p className="text-xs text-muted-foreground">Configure trocas e catálogo semanal de frescos</p>
          </div>
        </div>
        <Button size="sm" onClick={handleSave} className="gap-1.5">
          {saved ? <Check className="h-3.5 w-3.5" /> : null}
          {saved ? "Salvo" : "Salvar configurações"}
        </Button>
      </div>

      {/* Divider */}
      <div className="border-t border-border" />

      {/* Swap count per basket */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <ArrowLeftRight className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Trocas por tipo de cesta</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(Object.entries(swapConfig) as [keyof typeof SWAP_CONFIG_DEFAULTS, { label: string; maxSwaps: number }][]).map(
            ([sku, config]) => (
              <div key={sku} className="rounded-xl border border-border bg-secondary/30 p-4">
                <p className="text-xs text-muted-foreground mb-3 font-medium">{config.label}</p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => adjustSwaps(sku, -1)}
                    disabled={config.maxSwaps <= 0}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-border hover:bg-secondary transition-colors disabled:opacity-40"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="text-xl font-bold text-foreground w-5 text-center">
                    {config.maxSwaps}
                  </span>
                  <button
                    onClick={() => adjustSwaps(sku, 1)}
                    disabled={config.maxSwaps >= 5}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-border hover:bg-secondary transition-colors disabled:opacity-40"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                  <span className="text-xs text-muted-foreground">
                    troca{config.maxSwaps !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            )
          )}
        </div>
      </div>

      {/* Fresh pool */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Frescos disponíveis esta semana</h3>
          </div>
          <span className="text-xs text-muted-foreground">
            {freshPool.filter((p) => p.available).length} de {freshPool.length} ativos
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {freshPool.map((item) => (
            <button
              key={item.id}
              onClick={() => togglePool(item.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm font-medium transition-all duration-150 ${
                item.available
                  ? "border-primary/30 bg-primary/5 text-primary hover:bg-primary/10"
                  : "border-border/50 bg-secondary/30 text-muted-foreground line-through hover:bg-secondary/50"
              }`}
            >
              <span>{item.emoji}</span>
              {item.name}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          Clique em um produto para ativar ou desativar sua disponibilidade para trocas nesta semana.
        </p>
      </div>

      {/* Rules recap */}
      <div className="rounded-xl border border-border/60 bg-secondary/20 p-4 space-y-1.5">
        <p className="text-xs font-semibold text-foreground mb-2">Regras do sistema</p>
        <p className="text-xs text-muted-foreground">• Produtos frescos podem ser trocados por outros frescos disponíveis na semana.</p>
        <p className="text-xs text-muted-foreground">• Produtos especiais (mel, geleias, pestos, conservas) não participam das trocas.</p>
        <p className="text-xs text-muted-foreground">• Cesta Pequena: 1 troca | Cesta Média: 2 trocas | Cesta Grande: 2 trocas.</p>
      </div>
    </section>
  );
};

// ─── Stat Card ────────────────────────────────────────────────────────────────

const StatCard = ({
  label,
  value,
  icon: Icon,
  active,
  onClick,
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  active: boolean;
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-4 rounded-2xl border p-5 text-left transition-all duration-200 w-full hover:shadow-md ${
      active
        ? "border-primary bg-primary text-primary-foreground shadow-md"
        : "border-border bg-card hover:border-primary/30"
    }`}
  >
    <div
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
        active ? "bg-white/15" : "bg-primary/10"
      }`}
    >
      <Icon className={`h-5 w-5 ${active ? "text-primary-foreground" : "text-primary"}`} />
    </div>
    <div>
      <p className={`text-2xl font-bold ${active ? "text-primary-foreground" : "text-foreground"}`}>
        {value}
      </p>
      <p className={`text-xs ${active ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
        {label}
      </p>
    </div>
  </button>
);

// ─── Skeleton Card ────────────────────────────────────────────────────────────

const SkeletonCard = () => (
  <div className="rounded-2xl border border-border bg-card overflow-hidden">
    <Skeleton className="h-44 w-full rounded-none" />
    <div className="p-5 space-y-3">
      <div className="flex gap-2">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-1/3" />
      <div className="pt-2 flex gap-2">
        <Skeleton className="h-9 flex-1 rounded-lg" />
        <Skeleton className="h-9 flex-1 rounded-lg" />
      </div>
    </div>
  </div>
);

// ─── Product Card ─────────────────────────────────────────────────────────────

const ProductCard = ({
  item,
  onOpenDetail,
  onApprove,
  onRejectClick,
  isUpdating,
}: {
  item: ProducerItem;
  onOpenDetail: () => void;
  onApprove: (id: string) => void;
  onRejectClick: (item: ProducerItem) => void;
  isUpdating: boolean;
}) => {
  const [imgError, setImgError] = useState(false);

  const statusCfg = STATUS_CONFIG[item.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.pending;
  const StatusIcon = statusCfg.icon;
  const emoji = CATEGORY_EMOJI[item.category] ?? "🌱";
  const categoryLabel = CATEGORY_LABELS[item.category] ?? item.category;

  const submittedAt = item.submitted_at ?? item.created_at;
  const relativeTime = formatDistanceToNow(new Date(submittedAt), {
    addSuffix: true,
    locale: ptBR,
  });

  const extraPhotos = [item.image_url_2, item.image_url_3].filter(Boolean).length;
  const showImg = !!item.image_url && !imgError;

  return (
    <div
      className="group flex flex-col rounded-2xl border border-border bg-card overflow-hidden transition-all duration-200 hover:shadow-lg hover:border-primary/20 hover:-translate-y-0.5 cursor-pointer"
      onClick={onOpenDetail}
    >
      {/* ── Image ── */}
      <div className="relative h-52 overflow-hidden bg-gradient-to-br from-secondary/70 to-secondary/40">
        {showImg ? (
          <>
            <img
              src={item.image_url!}
              alt={item.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              onError={() => setImgError(true)}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/10 pointer-events-none" />
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-background/50 border border-border/50 flex items-center justify-center shadow-sm">
              <span className="text-3xl">{emoji}</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground/50">
              <ImageOff className="h-3.5 w-3.5" />
              <span className="text-xs font-medium">Sem imagem disponível</span>
            </div>
          </div>
        )}

        {/* Extra photos badge */}
        {extraPhotos > 0 && (
          <div className="absolute bottom-3 left-3 bg-black/50 backdrop-blur-sm text-white text-[10px] font-semibold px-2 py-0.5 rounded-full z-10">
            +{extraPhotos} foto{extraPhotos > 1 ? "s" : ""}
          </div>
        )}

        {/* Status badge */}
        <div className={`absolute top-3 right-3 flex items-center gap-1.5 border px-2.5 py-1 rounded-full text-xs font-medium backdrop-blur-sm ${statusCfg.bg} ${statusCfg.color}`}>
          <StatusIcon className="h-3 w-3" />
          {statusCfg.label}
        </div>

        {/* Category badge */}
        <div className="absolute top-3 left-3 bg-background/90 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-medium text-foreground">
          {emoji} {categoryLabel}
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5">
        <h3 className="font-display font-semibold text-foreground text-base mb-1 leading-snug">
          {item.name}
        </h3>

        <div className="flex flex-col gap-1 mb-4">
          {item.producers && (
            <p className="text-sm text-muted-foreground flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary/50 shrink-0" />
              {item.producers.name}
              <span className="text-muted-foreground/50">·</span>
              <span className="truncate text-xs">{item.producers.location}</span>
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            {item.weight_grams ? `${item.weight_grams}g` : "—"} · {item.unit}
          </p>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3 shrink-0" />
            Enviado {relativeTime}
          </p>
        </div>

        {/* Review notes if present */}
        {item.review_notes && (
          <div className="mb-4 rounded-lg bg-secondary/50 border border-border/60 px-3 py-2">
            <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide mb-0.5">
              Observação
            </p>
            <p className="text-xs text-foreground/80 leading-relaxed">{item.review_notes}</p>
          </div>
        )}

        {/* Actions */}
        <div className="mt-auto">
          {item.status === "pending" ? (
            <div className="flex gap-2">
              <Button
                size="sm"
                className="flex-1 gap-1.5 text-xs"
                onClick={(e) => { e.stopPropagation(); onApprove(item.id); }}
                disabled={isUpdating}
              >
                <Check className="h-3.5 w-3.5" />
                Aprovar
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1 gap-1.5 text-xs border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive"
                onClick={(e) => { e.stopPropagation(); onRejectClick(item); }}
                disabled={isUpdating}
              >
                <X className="h-3.5 w-3.5" />
                Recusar
              </Button>
            </div>
          ) : (
            <div className={`rounded-lg border px-3 py-2 text-center text-xs font-medium ${statusCfg.bg} ${statusCfg.color}`}>
              {item.status === "approved" ? "✓ Aprovado e visível no site" : "✕ Produto recusado"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Empty State ──────────────────────────────────────────────────────────────

const EmptyState = ({ filter }: { filter: StatusFilter }) => {
  const messages: Record<StatusFilter, { icon: string; title: string; desc: string }> = {
    all: { icon: "📦", title: "Nenhum produto cadastrado", desc: "Os produtos enviados pelos produtores aparecerão aqui." },
    pending: { icon: "🌱", title: "Fila limpa!", desc: "Não há produtos aguardando revisão no momento." },
    approved: { icon: "✅", title: "Nenhum produto aprovado", desc: "Produtos aprovados aparecerão aqui após a curadoria." },
    rejected: { icon: "📋", title: "Nenhum produto recusado", desc: "Produtos recusados aparecem aqui para referência." },
  };
  const msg = messages[filter];
  return (
    <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
      <span className="text-5xl mb-4">{msg.icon}</span>
      <p className="font-display text-lg font-semibold text-foreground mb-1">{msg.title}</p>
      <p className="text-sm text-muted-foreground max-w-xs">{msg.desc}</p>
    </div>
  );
};

// ─── Product Detail Modal ─────────────────────────────────────────────────────

const ProductDetailModal = ({
  item,
  open,
  onClose,
  onApprove,
  onRejectConfirm,
  isUpdating,
}: {
  item: ProducerItem | null;
  open: boolean;
  onClose: () => void;
  onApprove: (id: string) => void;
  onRejectConfirm: (id: string, notes: string) => void;
  isUpdating: boolean;
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});
  const [showReject, setShowReject] = useState(false);
  const [rejectNotes, setRejectNotes] = useState("");

  useEffect(() => {
    if (item?.id) {
      setActiveIdx(0);
      setImgErrors({});
      setShowReject(false);
      setRejectNotes("");
    }
  }, [item?.id]);

  if (!item) return null;

  const images = [item.image_url, item.image_url_2, item.image_url_3].filter((u): u is string => !!u);
  const emoji = CATEGORY_EMOJI[item.category] ?? "🌱";
  const categoryLabel = CATEGORY_LABELS[item.category] ?? item.category;
  const statusCfg = STATUS_CONFIG[item.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.pending;
  const StatusIcon = statusCfg.icon;
  const submittedAt = item.submitted_at ?? item.created_at;
  const relativeTime = formatDistanceToNow(new Date(submittedAt), { addSuffix: true, locale: ptBR });
  const clamp = Math.min(activeIdx, Math.max(0, images.length - 1));

  const handleApprove = () => { onApprove(item.id); onClose(); };
  const handleReject = () => { onRejectConfirm(item.id, rejectNotes.trim()); onClose(); };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden max-h-[90vh] flex flex-col gap-0">
        {/* ── Gallery ── */}
        <div className="relative shrink-0 bg-gradient-to-br from-secondary/80 to-secondary/40">
          <div className="relative h-72">
            {images.length > 0 && !imgErrors[clamp] ? (
              <img
                key={images[clamp]}
                src={images[clamp]}
                alt={`${item.name} — foto ${clamp + 1}`}
                className="w-full h-full object-cover"
                onError={() => setImgErrors((prev) => ({ ...prev, [clamp]: true }))}
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                <div className="w-20 h-20 rounded-2xl bg-background/50 border border-border/50 flex items-center justify-center">
                  <span className="text-4xl">{emoji}</span>
                </div>
                <div className="flex items-center gap-1.5 text-muted-foreground/60">
                  <ImageOff className="h-4 w-4" />
                  <span className="text-sm">Sem imagem disponível</span>
                </div>
              </div>
            )}

            {images.length > 0 && !imgErrors[clamp] && (
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10 pointer-events-none" />
            )}

            {/* Navigation arrows */}
            {images.length > 1 && clamp > 0 && (
              <button
                onClick={() => setActiveIdx((i) => i - 1)}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center hover:bg-black/70 transition-colors z-10"
              >
                <ChevronLeft className="h-5 w-5 text-white" />
              </button>
            )}
            {images.length > 1 && clamp < images.length - 1 && (
              <button
                onClick={() => setActiveIdx((i) => i + 1)}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center hover:bg-black/70 transition-colors z-10"
              >
                <ChevronRight className="h-5 w-5 text-white" />
              </button>
            )}

            {/* Counter */}
            {images.length > 1 && (
              <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm text-white text-xs font-semibold px-2.5 py-1 rounded-full z-10">
                {clamp + 1}/{images.length}
              </div>
            )}

            {/* Status badge */}
            <div className={`absolute top-3 left-3 flex items-center gap-1.5 border px-2.5 py-1 rounded-full text-xs font-medium backdrop-blur-sm ${statusCfg.bg} ${statusCfg.color}`}>
              <StatusIcon className="h-3 w-3" />
              {statusCfg.label}
            </div>
          </div>

          {/* Thumbnail strip */}
          {images.length > 1 && (
            <div className="flex justify-center gap-2.5 px-4 py-3 bg-black/20 backdrop-blur-sm">
              {images.map((url, i) => (
                <button
                  key={i}
                  onClick={() => setActiveIdx(i)}
                  className={`relative h-14 w-20 rounded-xl overflow-hidden border-2 transition-all duration-200 ${
                    i === clamp
                      ? "border-white shadow-lg scale-105 opacity-100"
                      : "border-white/20 opacity-50 hover:opacity-80 hover:scale-102"
                  }`}
                >
                  {!imgErrors[i] ? (
                    <img
                      src={url}
                      alt={`Miniatura ${i + 1}`}
                      className="w-full h-full object-cover"
                      onError={() => setImgErrors((prev) => ({ ...prev, [i]: true }))}
                    />
                  ) : (
                    <div className="w-full h-full bg-secondary/60 flex items-center justify-center">
                      <span className="text-xl">{emoji}</span>
                    </div>
                  )}
                  {i === 0 && (
                    <span className="absolute bottom-0.5 left-0.5 text-[8px] font-bold text-white bg-black/50 px-1 rounded leading-tight">
                      CAPA
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Details ── */}
        <div className="overflow-y-auto flex-1 p-6 space-y-4">
          {/* Name + category */}
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-base">{emoji}</span>
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {categoryLabel}
              </span>
            </div>
            <h2 className="font-display text-xl font-bold text-foreground leading-snug">
              {item.name}
            </h2>
          </div>

          {/* Meta grid */}
          <div className="grid grid-cols-2 gap-3">
            {item.producers && (
              <div className="rounded-xl border border-border bg-secondary/30 px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-0.5">
                  Produtor
                </p>
                <p className="text-sm font-medium text-foreground truncate">{item.producers.name}</p>
                {item.producers.location && (
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{item.producers.location}</p>
                )}
              </div>
            )}
            <div className="rounded-xl border border-border bg-secondary/30 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-0.5">
                Especificações
              </p>
              <p className="text-sm font-medium text-foreground">
                {item.weight_grams ? `${item.weight_grams}g` : "—"} · {item.unit}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                <Clock className="h-3 w-3 shrink-0" />
                Enviado {relativeTime}
              </p>
            </div>
          </div>

          {/* Review notes (if previously rejected) */}
          {item.review_notes && (
            <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-destructive/70 mb-1">
                Motivo da recusa anterior
              </p>
              <p className="text-sm text-foreground/80">{item.review_notes}</p>
            </div>
          )}

          {/* ── Actions ── */}
          {item.status === "pending" && !showReject && (
            <div className="flex gap-3 pt-1">
              <Button className="flex-1 gap-2" onClick={handleApprove} disabled={isUpdating}>
                <Check className="h-4 w-4" />
                {isUpdating ? "Aprovando…" : "Aprovar produto"}
              </Button>
              <Button
                variant="outline"
                className="flex-1 gap-2 border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive"
                onClick={() => setShowReject(true)}
                disabled={isUpdating}
              >
                <X className="h-4 w-4" />
                Recusar
              </Button>
            </div>
          )}

          {/* Reject form */}
          {showReject && (
            <div className="space-y-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
              <p className="text-sm font-semibold text-destructive flex items-center gap-2">
                <XCircle className="h-4 w-4" />
                Recusar produto
              </p>
              <Textarea
                placeholder="Motivo da recusa (opcional) — ex: imagem com baixa qualidade, categoria errada…"
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                className="resize-none h-20 bg-background border-destructive/20 focus-visible:ring-destructive/30"
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => { setShowReject(false); setRejectNotes(""); }}
                >
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  className="flex-1 gap-1.5"
                  onClick={handleReject}
                  disabled={isUpdating}
                >
                  <X className="h-3.5 w-3.5" />
                  {isUpdating ? "Recusando…" : "Confirmar recusa"}
                </Button>
              </div>
            </div>
          )}

          {/* Reviewed status */}
          {item.status !== "pending" && (
            <div className={`rounded-xl border px-4 py-3 text-center text-sm font-medium ${statusCfg.bg} ${statusCfg.color}`}>
              {item.status === "approved"
                ? "✓ Produto aprovado e visível no site"
                : "✕ Produto recusado"}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const AdminPanel = () => {
  const { user, role, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [producerFilter, setProducerFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");

  // Detail modal state
  const [detailItem, setDetailItem] = useState<ProducerItem | null>(null);

  // Legacy reject dialog state (kept for quick-reject from card buttons)
  const [rejectTarget, setRejectTarget] = useState<ProducerItem | null>(null);
  const [rejectNotes, setRejectNotes] = useState("");

  // Fetch ALL items (for stats + filtering client-side)
  // enabled dispara assim que auth termina de carregar — não espera role para evitar
  // janela morta quando o JWT ainda não foi lido.
  const {
    data: allItems = [],
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ["admin-all-items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("producer_items")
        .select("*, producers(id, name, location)")
        .order("submitted_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

      if (error) throw new Error(`Erro ao buscar produtos: ${error.message} (código: ${error.code})`);
      return (data ?? []) as ProducerItem[];
    },
    enabled: !!user && role === "admin",
    retry: 1,
  });

  // Real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel("admin-producer-items")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "producer_items" },
        () => {
          queryClient.invalidateQueries({ queryKey: ["admin-all-items"] });
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  // Stats
  const stats = useMemo(() => ({
    total: allItems.length,
    pending: allItems.filter((i) => i.status === "pending").length,
    approved: allItems.filter((i) => i.status === "approved").length,
    rejected: allItems.filter((i) => i.status === "rejected").length,
  }), [allItems]);

  // Unique producers for filter
  const producerOptions = useMemo(() => {
    const map = new Map<string, string>();
    allItems.forEach((i) => {
      if (i.producers) map.set(i.producers.id, i.producers.name);
    });
    return Array.from(map.entries());
  }, [allItems]);

  // Filtered items
  const filtered = useMemo(() => {
    return allItems.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (producerFilter !== "all" && item.producers?.id !== producerFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          item.name.toLowerCase().includes(q) ||
          item.producers?.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [allItems, statusFilter, producerFilter, categoryFilter, search]);

  // Mutations
  const updateStatus = useMutation({
    mutationFn: async ({
      id,
      status,
      notes,
    }: {
      id: string;
      status: "approved" | "rejected";
      notes?: string;
    }) => {
      const { error } = await supabase
        .from("producer_items")
        .update({
          status,
          reviewed_at: new Date().toISOString(),
          review_notes: notes ?? null,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin-all-items"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      if (vars.status === "approved") {
        toast.success("Produto aprovado!", {
          description: "Agora está visível no site para os clientes.",
        });
      } else {
        toast.error("Produto recusado.", {
          description: vars.notes
            ? `Motivo: ${vars.notes}`
            : "Produto marcado como recusado.",
        });
      }
    },
    onError: (err: Error) => {
      toast.error("Erro ao atualizar status.", { description: err.message });
    },
  });

  const handleApprove = (id: string) => {
    updateStatus.mutate({ id, status: "approved" });
  };

  const handleRejectFromModal = (id: string, notes: string) => {
    updateStatus.mutate({ id, status: "rejected", notes: notes || undefined });
  };

  const handleRejectConfirm = () => {
    if (!rejectTarget) return;
    updateStatus.mutate({
      id: rejectTarget.id,
      status: "rejected",
      notes: rejectNotes.trim() || undefined,
    });
    setRejectTarget(null);
    setRejectNotes("");
  };

  const clearFilters = () => {
    setProducerFilter("all");
    setCategoryFilter("all");
    setSearch("");
  };

  const hasActiveFilters =
    producerFilter !== "all" || categoryFilter !== "all" || search.trim() !== "";

  if (authLoading) return null;
  if (!user) return <Navigate to="/auth" replace />;
  if (role !== "admin") return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1 container py-10">

        {/* ── Page header ── */}
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Shield className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold tracking-widest uppercase text-primary">
                Curadoria Urban Life
              </span>
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">
              Moderação de Produtos
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Revise e aprove os produtos enviados pelos produtores parceiros.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 shrink-0"
            onClick={() => refetch()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Atualizar
          </Button>
        </div>

        {/* ── Query error banner ── */}
        {queryError && (
          <div className="mb-6 rounded-xl border border-destructive/30 bg-destructive/5 px-5 py-4">
            <p className="text-sm font-semibold text-destructive mb-1 flex items-center gap-2">
              <XCircle className="h-4 w-4 shrink-0" />
              Erro ao carregar produtos
            </p>
            <p className="text-xs text-destructive/80 font-mono leading-relaxed">
              {(queryError as Error).message}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Verifique as policies de RLS no Supabase e confirme que sua conta tem o role <code className="bg-muted px-1 rounded">admin</code> no user_metadata.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10"
              onClick={() => refetch()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Tentar novamente
            </Button>
          </div>
        )}

        {/* ── Stats row ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          <StatCard
            label="Total"
            value={stats.total}
            icon={Layers}
            active={statusFilter === "all"}
            onClick={() => setStatusFilter("all")}
          />
          <StatCard
            label="Pendentes"
            value={stats.pending}
            icon={Hourglass}
            active={statusFilter === "pending"}
            onClick={() => setStatusFilter("pending")}
          />
          <StatCard
            label="Aprovados"
            value={stats.approved}
            icon={CheckCircle}
            active={statusFilter === "approved"}
            onClick={() => setStatusFilter("approved")}
          />
          <StatCard
            label="Recusados"
            value={stats.rejected}
            icon={XCircle}
            active={statusFilter === "rejected"}
            onClick={() => setStatusFilter("rejected")}
          />
        </div>

        {/* ── Filters ── */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, produtor ou categoria…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-card"
            />
          </div>

          {/* Producer filter */}
          <Select value={producerFilter} onValueChange={setProducerFilter}>
            <SelectTrigger className="w-[180px] bg-card">
              <SelectValue placeholder="Produtor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os produtores</SelectItem>
              {producerOptions.map(([id, name]) => (
                <SelectItem key={id} value={id}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Category filter */}
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[160px] bg-card">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {CATEGORY_EMOJI[value]} {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Clear filters */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-muted-foreground hover:text-foreground"
              onClick={clearFilters}
            >
              <X className="h-3.5 w-3.5" />
              Limpar filtros
            </Button>
          )}
        </div>

        {/* ── Result count ── */}
        <div className="flex items-center justify-between mb-5">
          <span className="text-sm text-muted-foreground">
            {isLoading ? (
              <Skeleton className="h-4 w-32 inline-block" />
            ) : (
              <>
                <strong className="text-foreground">{filtered.length}</strong>{" "}
                produto{filtered.length !== 1 ? "s" : ""} encontrado{filtered.length !== 1 ? "s" : ""}
              </>
            )}
          </span>
          {stats.pending > 0 && statusFilter !== "pending" && (
            <button
              onClick={() => setStatusFilter("pending")}
              className="flex items-center gap-1.5 text-xs font-medium text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full hover:bg-amber-100 transition-colors"
            >
              <Hourglass className="h-3 w-3" />
              {stats.pending} aguardando revisão
              <ChevronRight className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* ── Cards grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)
          ) : filtered.length === 0 ? (
            <EmptyState filter={statusFilter} />
          ) : (
            filtered.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                onOpenDetail={() => setDetailItem(item)}
                onApprove={handleApprove}
                onRejectClick={(i) => {
                  setRejectTarget(i);
                  setRejectNotes("");
                }}
                isUpdating={updateStatus.isPending}
              />
            ))
          )}
        </div>

        {/* ── Personalization Panel ── */}
        <PersonalizationPanel />
      </main>

      <Footer />

      {/* ── Product detail modal ── */}
      <ProductDetailModal
        item={detailItem}
        open={!!detailItem}
        onClose={() => setDetailItem(null)}
        onApprove={handleApprove}
        onRejectConfirm={handleRejectFromModal}
        isUpdating={updateStatus.isPending}
      />

      {/* ── Quick-reject dialog (from card buttons) ── */}
      <Dialog
        open={!!rejectTarget}
        onOpenChange={(open) => {
          if (!open) {
            setRejectTarget(null);
            setRejectNotes("");
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <XCircle className="h-5 w-5" />
              Recusar produto
            </DialogTitle>
            <DialogDescription>
              O produto <strong>{rejectTarget?.name}</strong> será marcado como recusado e não aparecerá no site.
            </DialogDescription>
          </DialogHeader>

          <div className="py-2">
            {rejectTarget?.image_url && (
              <div className="mb-4 rounded-xl overflow-hidden h-32 bg-secondary/50">
                <img
                  src={rejectTarget.image_url}
                  alt={rejectTarget.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                Motivo da recusa{" "}
                <span className="text-muted-foreground font-normal">(opcional)</span>
              </label>
              <Textarea
                placeholder="Ex: imagens com baixa qualidade, produto fora da categoria, descrição incompleta…"
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                className="resize-none h-24 bg-background"
              />
              <p className="text-xs text-muted-foreground">
                O motivo será salvo no histórico da revisão.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setRejectTarget(null);
                setRejectNotes("");
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              className="gap-1.5"
              onClick={handleRejectConfirm}
              disabled={updateStatus.isPending}
            >
              <X className="h-4 w-4" />
              {updateStatus.isPending ? "Recusando…" : "Confirmar recusa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPanel;
