import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  Star, MapPin, TrendingUp, Flame, Award,
  ChevronRight, Leaf, Trophy
} from "lucide-react";
import { Button } from "@/components/ui/button";

// ─── Types ─────────────────────────────────────────────────────────────────

type Badge = { icon: string; label: string; color: string };

type Producer = {
  id: string;
  name: string;
  region: string;
  location: string;
  rating: number;
  reviewCount: number;
  qualityScore: number;
  mainProducts: string[];
  badge: Badge;
  featuredThisWeek: boolean;
  weeksInTop: number;
  rankChange: number;
  image: string;
};

type Region = {
  id: string;
  label: string;
  emoji: string;
  producers: Producer[];
};

// ─── Mock Data ─────────────────────────────────────────────────────────────

const regions: Region[] = [
  {
    id: "norte",
    label: "Zona Norte",
    emoji: "🌿",
    producers: [
      { id: "n1", name: "Horta da Vila Nova", region: "Zona Norte", location: "Tucuruvi, SP", rating: 4.9, reviewCount: 214, qualityScore: 97, mainProducts: ["Alface Crespa", "Rúcula", "Manjericão"], badge: { icon: "⭐", label: "Melhor Avaliação", color: "bg-amber-100 text-amber-700" }, featuredThisWeek: true, weeksInTop: 8, rankChange: 0, image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800&q=80" },
      { id: "n2", name: "Raízes do Jaçanã", region: "Zona Norte", location: "Jaçanã, SP", rating: 4.8, reviewCount: 178, qualityScore: 94, mainProducts: ["Cenoura", "Beterraba", "Batata-Doce"], badge: { icon: "🌱", label: "Mais Fresco", color: "bg-green-100 text-green-700" }, featuredThisWeek: false, weeksInTop: 5, rankChange: 2, image: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=800&q=80" },
      { id: "n3", name: "Estufa Cantareira", region: "Zona Norte", location: "Horto Florestal, SP", rating: 4.7, reviewCount: 132, qualityScore: 91, mainProducts: ["Tomate Cereja", "Pimentão", "Manjericão"], badge: { icon: "🚚", label: "Entrega Destaque", color: "bg-blue-100 text-blue-700" }, featuredThisWeek: false, weeksInTop: 3, rankChange: 1, image: "https://images.unsplash.com/photo-1598512752271-33f913a5af13?w=800&q=80" },
      { id: "n4", name: "Verde Mandaqui", region: "Zona Norte", location: "Mandaqui, SP", rating: 4.6, reviewCount: 89, qualityScore: 88, mainProducts: ["Espinafre", "Couve", "Agrião"], badge: { icon: "🏆", label: "Top 7 Zona Norte", color: "bg-purple-100 text-purple-700" }, featuredThisWeek: false, weeksInTop: 2, rankChange: -1, image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&q=80" },
      { id: "n5", name: "Agroecológico Tremembé", region: "Zona Norte", location: "Tremembé, SP", rating: 4.5, reviewCount: 67, qualityScore: 85, mainProducts: ["Alecrim", "Tomilho", "Sálvia"], badge: { icon: "🌿", label: "Especiarias", color: "bg-emerald-100 text-emerald-700" }, featuredThisWeek: false, weeksInTop: 4, rankChange: 0, image: "https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=800&q=80" },
      { id: "n6", name: "Horta Brasilândia", region: "Zona Norte", location: "Brasilândia, SP", rating: 4.4, reviewCount: 54, qualityScore: 82, mainProducts: ["Abobrinha", "Pepino", "Berinjela"], badge: { icon: "🌿", label: "Comunitária", color: "bg-teal-100 text-teal-700" }, featuredThisWeek: false, weeksInTop: 1, rankChange: 3, image: "https://images.unsplash.com/photo-1592921870789-04563d55041c?w=800&q=80" },
      { id: "n7", name: "Chácara Perus", region: "Zona Norte", location: "Perus, SP", rating: 4.3, reviewCount: 41, qualityScore: 79, mainProducts: ["Abóbora", "Milho", "Mandioca"], badge: { icon: "🌾", label: "Tradicional", color: "bg-orange-100 text-orange-700" }, featuredThisWeek: false, weeksInTop: 2, rankChange: -2, image: "https://images.unsplash.com/photo-1508193638397-1c4234db14d8?w=800&q=80" },
    ],
  },
  {
    id: "sul",
    label: "Zona Sul",
    emoji: "🌻",
    producers: [
      { id: "s1", name: "Horta Capão Redondo", region: "Zona Sul", location: "Capão Redondo, SP", rating: 4.9, reviewCount: 198, qualityScore: 96, mainProducts: ["Alface Americana", "Radichio", "Endívia"], badge: { icon: "⭐", label: "Melhor Avaliação", color: "bg-amber-100 text-amber-700" }, featuredThisWeek: true, weeksInTop: 6, rankChange: 1, image: "https://images.unsplash.com/photo-1530062845289-9109b2c9c868?w=800&q=80" },
      { id: "s2", name: "Verde Interlagos", region: "Zona Sul", location: "Interlagos, SP", rating: 4.8, reviewCount: 155, qualityScore: 93, mainProducts: ["Kale", "Brócolis", "Couve-Flor"], badge: { icon: "🌱", label: "Mais Fresco", color: "bg-green-100 text-green-700" }, featuredThisWeek: false, weeksInTop: 4, rankChange: 2, image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800&q=80" },
      { id: "s3", name: "Sítio Grajaú", region: "Zona Sul", location: "Grajaú, SP", rating: 4.7, reviewCount: 121, qualityScore: 90, mainProducts: ["Morango", "Framboesa", "Mirtilo"], badge: { icon: "🍓", label: "Frutas Premium", color: "bg-rose-100 text-rose-700" }, featuredThisWeek: false, weeksInTop: 3, rankChange: 0, image: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=800&q=80" },
      { id: "s4", name: "Agroecológicos M'Boi Mirim", region: "Zona Sul", location: "M'Boi Mirim, SP", rating: 4.6, reviewCount: 78, qualityScore: 87, mainProducts: ["Jiló", "Quiabo", "Inhame"], badge: { icon: "🏆", label: "Top 7 Zona Sul", color: "bg-purple-100 text-purple-700" }, featuredThisWeek: false, weeksInTop: 2, rankChange: 1, image: "https://images.unsplash.com/photo-1567306226416-28f0efdc88ce?w=800&q=80" },
      { id: "s5", name: "Canteiro Parelheiros", region: "Zona Sul", location: "Parelheiros, SP", rating: 4.5, reviewCount: 62, qualityScore: 84, mainProducts: ["Cebola", "Alho", "Cebolinha"], badge: { icon: "🧄", label: "Aromáticos", color: "bg-yellow-100 text-yellow-700" }, featuredThisWeek: false, weeksInTop: 5, rankChange: -1, image: "https://images.unsplash.com/photo-1614735241165-6756e1df61ab?w=800&q=80" },
      { id: "s6", name: "Horta Pedreira", region: "Zona Sul", location: "Pedreira, SP", rating: 4.4, reviewCount: 49, qualityScore: 81, mainProducts: ["Batata", "Mandioquinha", "Cará"], badge: { icon: "🌾", label: "Raízes", color: "bg-orange-100 text-orange-700" }, featuredThisWeek: false, weeksInTop: 1, rankChange: 0, image: "https://images.unsplash.com/photo-1508193638397-1c4234db14d8?w=800&q=80" },
      { id: "s7", name: "Verde Vivo Dutra", region: "Zona Sul", location: "Cidade Dutra, SP", rating: 4.3, reviewCount: 37, qualityScore: 78, mainProducts: ["Acelga", "Couve-Rábano", "Nabo"], badge: { icon: "🌿", label: "Brassicas", color: "bg-teal-100 text-teal-700" }, featuredThisWeek: false, weeksInTop: 1, rankChange: 2, image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&q=80" },
    ],
  },
  {
    id: "leste",
    label: "Zona Leste",
    emoji: "🌄",
    producers: [
      { id: "l1", name: "Horta Itaquera", region: "Zona Leste", location: "Itaquera, SP", rating: 4.9, reviewCount: 231, qualityScore: 98, mainProducts: ["Manjericão Genovês", "Orégano", "Tomilho"], badge: { icon: "⭐", label: "Melhor Avaliação", color: "bg-amber-100 text-amber-700" }, featuredThisWeek: true, weeksInTop: 10, rankChange: 0, image: "https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=800&q=80" },
      { id: "l2", name: "Sítio Guaianases", region: "Zona Leste", location: "Guaianases, SP", rating: 4.8, reviewCount: 167, qualityScore: 94, mainProducts: ["Feijão-Vagem", "Ervilha", "Grão-de-Bico Verde"], badge: { icon: "🌱", label: "Leguminosas Frescas", color: "bg-green-100 text-green-700" }, featuredThisWeek: false, weeksInTop: 6, rankChange: 1, image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80" },
      { id: "l3", name: "Canteiro Tiradentes", region: "Zona Leste", location: "Cidade Tiradentes, SP", rating: 4.7, reviewCount: 143, qualityScore: 92, mainProducts: ["Alface Americana", "Rúcula Baby", "Espinafre"], badge: { icon: "🚚", label: "Entrega Destaque", color: "bg-blue-100 text-blue-700" }, featuredThisWeek: false, weeksInTop: 4, rankChange: 2, image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800&q=80" },
      { id: "l4", name: "Verde Penha", region: "Zona Leste", location: "Penha, SP", rating: 4.6, reviewCount: 96, qualityScore: 88, mainProducts: ["Tomate Italiano", "Tomate Caqui", "Tomate Cereja"], badge: { icon: "🍅", label: "Tomateiros Premium", color: "bg-red-100 text-red-700" }, featuredThisWeek: false, weeksInTop: 3, rankChange: -1, image: "https://images.unsplash.com/photo-1592921870789-04563d55041c?w=800&q=80" },
      { id: "l5", name: "Horta Ermelino", region: "Zona Leste", location: "Ermelino Matarazzo, SP", rating: 4.5, reviewCount: 71, qualityScore: 85, mainProducts: ["Maxixe", "Chuchu", "Pepino Caipira"], badge: { icon: "🥒", label: "Cucurbitáceas", color: "bg-lime-100 text-lime-700" }, featuredThisWeek: false, weeksInTop: 2, rankChange: 0, image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800&q=80" },
      { id: "l6", name: "Sítio São Miguel", region: "Zona Leste", location: "São Miguel Paulista, SP", rating: 4.4, reviewCount: 58, qualityScore: 82, mainProducts: ["Quiabo", "Jiló", "Pimenta"], badge: { icon: "🌶️", label: "Pimentas Finas", color: "bg-red-100 text-red-700" }, featuredThisWeek: false, weeksInTop: 2, rankChange: 1, image: "https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=800&q=80" },
      { id: "l7", name: "Agroecológicos Itaim Paulista", region: "Zona Leste", location: "Itaim Paulista, SP", rating: 4.3, reviewCount: 44, qualityScore: 79, mainProducts: ["Cenoura Roxa", "Beterraba Listrada", "Nabo Amarelo"], badge: { icon: "🏆", label: "Top 7 Zona Leste", color: "bg-purple-100 text-purple-700" }, featuredThisWeek: false, weeksInTop: 1, rankChange: 3, image: "https://images.unsplash.com/photo-1598512752271-33f913a5af13?w=800&q=80" },
    ],
  },
  {
    id: "oeste",
    label: "Zona Oeste",
    emoji: "🌅",
    producers: [
      { id: "o1", name: "Horta Lapa Premium", region: "Zona Oeste", location: "Lapa, SP", rating: 4.9, reviewCount: 243, qualityScore: 99, mainProducts: ["Microverdes", "Brotos", "Flores Comestíveis"], badge: { icon: "⭐", label: "Melhor Avaliação", color: "bg-amber-100 text-amber-700" }, featuredThisWeek: true, weeksInTop: 12, rankChange: 0, image: "https://images.unsplash.com/photo-1530062845289-9109b2c9c868?w=800&q=80" },
      { id: "o2", name: "Sítio Pinheiros", region: "Zona Oeste", location: "Pinheiros, SP", rating: 4.8, reviewCount: 189, qualityScore: 95, mainProducts: ["Alface Romana", "Frisée", "Radicchio"], badge: { icon: "🌱", label: "Mais Fresco", color: "bg-green-100 text-green-700" }, featuredThisWeek: false, weeksInTop: 7, rankChange: 1, image: "https://images.unsplash.com/photo-1567306226416-28f0efdc88ce?w=800&q=80" },
      { id: "o3", name: "Verde Butantã", region: "Zona Oeste", location: "Butantã, SP", rating: 4.7, reviewCount: 156, qualityScore: 93, mainProducts: ["Bertalha", "Ora-pro-nóbis", "Taioba"], badge: { icon: "🌿", label: "Plantas Nativas", color: "bg-emerald-100 text-emerald-700" }, featuredThisWeek: false, weeksInTop: 5, rankChange: 2, image: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=800&q=80" },
      { id: "o4", name: "Estufa Perdizes", region: "Zona Oeste", location: "Perdizes, SP", rating: 4.6, reviewCount: 112, qualityScore: 89, mainProducts: ["Tomate Amarelo", "Physalis", "Pimenta Biquinho"], badge: { icon: "🏆", label: "Top 7 Zona Oeste", color: "bg-purple-100 text-purple-700" }, featuredThisWeek: false, weeksInTop: 3, rankChange: -1, image: "https://images.unsplash.com/photo-1592921870789-04563d55041c?w=800&q=80" },
      { id: "o5", name: "Canteiro Vila Madalena", region: "Zona Oeste", location: "Vila Madalena, SP", rating: 4.5, reviewCount: 88, qualityScore: 86, mainProducts: ["Lavanda", "Melissa", "Ervas Finas"], badge: { icon: "💜", label: "Aromáticas Finas", color: "bg-violet-100 text-violet-700" }, featuredThisWeek: false, weeksInTop: 4, rankChange: 0, image: "https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=800&q=80" },
      { id: "o6", name: "Horta Alto de Pinheiros", region: "Zona Oeste", location: "Alto de Pinheiros, SP", rating: 4.4, reviewCount: 65, qualityScore: 83, mainProducts: ["Agrião d'Água", "Capuchinha", "Nastúrcio"], badge: { icon: "🌺", label: "Flores & Saladas", color: "bg-pink-100 text-pink-700" }, featuredThisWeek: false, weeksInTop: 2, rankChange: 1, image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800&q=80" },
      { id: "o7", name: "Sítio Raposo Tavares", region: "Zona Oeste", location: "Raposo Tavares, SP", rating: 4.3, reviewCount: 51, qualityScore: 80, mainProducts: ["Aipim", "Inhame", "Taro"], badge: { icon: "🌾", label: "Raízes Tropicais", color: "bg-orange-100 text-orange-700" }, featuredThisWeek: false, weeksInTop: 1, rankChange: 0, image: "https://images.unsplash.com/photo-1508193638397-1c4234db14d8?w=800&q=80" },
    ],
  },
  {
    id: "centro",
    label: "Centro Expandido",
    emoji: "🏙️",
    producers: [
      { id: "c1", name: "Coletivo Bela Vista", region: "Centro Expandido", location: "Bela Vista, SP", rating: 5.0, reviewCount: 312, qualityScore: 100, mainProducts: ["Brotos Agroecológicos", "Microgreens", "Flores Comestíveis"], badge: { icon: "⭐", label: "Nota Perfeita", color: "bg-amber-100 text-amber-700" }, featuredThisWeek: true, weeksInTop: 15, rankChange: 0, image: "https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=800&q=80" },
      { id: "c2", name: "Horta Vertical Consolação", region: "Centro Expandido", location: "Consolação, SP", rating: 4.9, reviewCount: 267, qualityScore: 97, mainProducts: ["Lettuce Hidropônico", "Rúcula Italiana", "Espinafre Baby"], badge: { icon: "🌱", label: "Hidropônica Premium", color: "bg-green-100 text-green-700" }, featuredThisWeek: false, weeksInTop: 11, rankChange: 0, image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80" },
      { id: "c3", name: "Estufa Jardins", region: "Centro Expandido", location: "Jardim Europa, SP", rating: 4.8, reviewCount: 201, qualityScore: 95, mainProducts: ["Tomate San Marzano", "Manjericão Genovês", "Rúcula Selvagem"], badge: { icon: "🚚", label: "Entrega Express", color: "bg-blue-100 text-blue-700" }, featuredThisWeek: false, weeksInTop: 8, rankChange: 1, image: "https://images.unsplash.com/photo-1598512752271-33f913a5af13?w=800&q=80" },
      { id: "c4", name: "Verde Liberdade", region: "Centro Expandido", location: "Liberdade, SP", rating: 4.7, reviewCount: 143, qualityScore: 91, mainProducts: ["Shiso", "Cebolinha Japonesa", "Nira"], badge: { icon: "🎋", label: "Oriental Premium", color: "bg-teal-100 text-teal-700" }, featuredThisWeek: false, weeksInTop: 5, rankChange: 2, image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&q=80" },
      { id: "c5", name: "Horta Higienópolis", region: "Centro Expandido", location: "Higienópolis, SP", rating: 4.6, reviewCount: 98, qualityScore: 88, mainProducts: ["Alface Butterhead", "Endívia Belga", "Radicchio Tardivo"], badge: { icon: "🏆", label: "Top 7 Centro", color: "bg-purple-100 text-purple-700" }, featuredThisWeek: false, weeksInTop: 4, rankChange: -1, image: "https://images.unsplash.com/photo-1530062845289-9109b2c9c868?w=800&q=80" },
      { id: "c6", name: "Canteiro República", region: "Centro Expandido", location: "República, SP", rating: 4.5, reviewCount: 74, qualityScore: 85, mainProducts: ["Mix de Saladas", "Rúcula", "Agrião"], badge: { icon: "🥗", label: "Mix Gourmet", color: "bg-lime-100 text-lime-700" }, featuredThisWeek: false, weeksInTop: 3, rankChange: 0, image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800&q=80" },
      { id: "c7", name: "Horta Ibirapuera", region: "Centro Expandido", location: "Moema, SP", rating: 4.4, reviewCount: 59, qualityScore: 82, mainProducts: ["Bertalha", "Catalonha", "Almeirão"], badge: { icon: "🌿", label: "Clássicos Paulistas", color: "bg-emerald-100 text-emerald-700" }, featuredThisWeek: false, weeksInTop: 2, rankChange: 1, image: "https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=800&q=80" },
    ],
  },
];

// ─── Sub-components ────────────────────────────────────────────────────────

const StarRating = ({ rating }: { rating: number }) => (
  <div className="flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((s) => (
      <Star
        key={s}
        className={`h-3.5 w-3.5 ${
          s <= Math.floor(rating)
            ? "fill-amber-400 text-amber-400"
            : s === Math.ceil(rating) && rating % 1 > 0
            ? "fill-amber-200 text-amber-400"
            : "fill-gray-100 text-gray-300"
        }`}
      />
    ))}
  </div>
);

const ScoreBar = ({ score }: { score: number }) => (
  <div className="flex items-center gap-2">
    <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-gray-100">
      <div
        className="h-full rounded-full"
        style={{
          width: `${score}%`,
          background:
            score >= 95
              ? "linear-gradient(90deg,#059669,#10b981)"
              : score >= 85
              ? "linear-gradient(90deg,#2563eb,#3b82f6)"
              : "linear-gradient(90deg,#d97706,#f59e0b)",
          transition: "width 0.8s ease",
        }}
      />
    </div>
    <span className="text-xs font-bold text-foreground w-7 text-right">{score}</span>
  </div>
);

const medal = (rank: number) => {
  if (rank === 1) return { emoji: "🥇", label: "1º lugar", gradFrom: "#f59e0b", gradTo: "#d97706", ring: "ring-amber-300/60", glow: "rgba(245,158,11,0.25)" };
  if (rank === 2) return { emoji: "🥈", label: "2º lugar", gradFrom: "#94a3b8", gradTo: "#64748b", ring: "ring-slate-300/60", glow: "rgba(148,163,184,0.2)" };
  return       { emoji: "🥉", label: "3º lugar", gradFrom: "#fb923c", gradTo: "#ea580c", ring: "ring-orange-300/60", glow: "rgba(251,146,60,0.2)" };
};

// ─── Podium Step ───────────────────────────────────────────────────────────

const podiumStep = (rank: number) => {
  if (rank === 1) return { bg: "linear-gradient(135deg,#f59e0b,#b45309)", label: "🥇 Campeão", height: 64 };
  if (rank === 2) return { bg: "linear-gradient(135deg,#94a3b8,#475569)", label: "🥈 Vice", height: 44 };
  return              { bg: "linear-gradient(135deg,#ea580c,#9a3412)", label: "🥉 3º", height: 28 };
};

const PodiumStep = ({ rank }: { rank: number }) => {
  const s = podiumStep(rank);
  return (
    <div
      className="w-full rounded-t-xl flex items-center justify-center font-bold text-white text-sm mt-2 tracking-wide"
      style={{ height: s.height, background: s.bg }}
    >
      {s.label}
    </div>
  );
};

// ─── Top 3 Card ────────────────────────────────────────────────────────────

const TopCard = ({ p, rank, onView, large }: { p: Producer; rank: number; onView: () => void; large?: boolean }) => {
  const m = medal(rank);
  return (
    <div
      className="group relative rounded-3xl overflow-hidden cursor-pointer select-none"
      style={{
        background: "#fff",
        boxShadow: `0 4px 24px ${m.glow}, 0 1px 4px rgba(0,0,0,0.06)`,
        border: rank === 1 ? "2px solid rgba(245,158,11,0.35)" : "2px solid transparent",
        transition: "transform 0.35s cubic-bezier(.22,.68,0,1.2), box-shadow 0.35s ease",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(-10px)";
        (e.currentTarget as HTMLDivElement).style.boxShadow = `0 24px 60px ${m.glow}, 0 4px 16px rgba(0,0,0,0.10)`;
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
        (e.currentTarget as HTMLDivElement).style.boxShadow = `0 4px 24px ${m.glow}, 0 1px 4px rgba(0,0,0,0.06)`;
      }}
      onClick={onView}
    >
      {/* Image */}
      <div className={`relative ${large ? "h-64" : "h-52"} overflow-hidden`}>
        <img
          src={p.image}
          alt={p.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

        {/* Medal chip */}
        <div
          className={`absolute top-4 left-4 flex items-center gap-1.5 px-3 py-1.5 rounded-2xl ring-2 ${m.ring} shadow-lg backdrop-blur-sm`}
          style={{ background: `linear-gradient(135deg, ${m.gradFrom}, ${m.gradTo})` }}
        >
          <span className="text-lg leading-none">{m.emoji}</span>
          <span className="text-white text-sm font-bold">{m.label}</span>
        </div>

        {p.featuredThisWeek && (
          <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-white/10 backdrop-blur-md border border-white/20 text-white text-xs font-semibold px-3 py-1.5 rounded-full">
            <Flame className="h-3.5 w-3.5 text-orange-300" />
            Destaque da semana
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 p-5">
          <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full mb-2 ${p.badge.color}`}>
            {p.badge.icon} {p.badge.label}
          </span>
          <h3 className="text-white font-bold text-xl leading-snug">{p.name}</h3>
          <div className="flex items-center gap-1.5 mt-1">
            <MapPin className="h-3.5 w-3.5 text-white/70" />
            <span className="text-white/80 text-sm">{p.location}</span>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-5">
        {/* Rating row */}
        <div className="flex items-center gap-2 mb-4">
          <StarRating rating={p.rating} />
          <span className="text-sm font-bold">{p.rating.toFixed(1)}</span>
          <span className="text-xs text-muted-foreground">({p.reviewCount} avaliações)</span>
        </div>

        {/* Quality score */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">Quality Score</span>
            <span className="text-xs font-bold text-primary">{p.qualityScore}/100</span>
          </div>
          <ScoreBar score={p.qualityScore} />
        </div>

        {/* Products */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {p.mainProducts.map((prod) => (
            <span key={prod} className="text-xs bg-primary/8 text-primary px-2.5 py-1 rounded-full font-medium border border-primary/10">
              {prod}
            </span>
          ))}
        </div>

        {/* Rank change */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {p.rankChange > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
              <TrendingUp className="h-3 w-3" /> Subiu {p.rankChange} {p.rankChange === 1 ? "posição" : "posições"}
            </span>
          )}
          {p.rankChange < 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-500 bg-rose-50 px-2.5 py-1 rounded-full">
              ↓ Caiu {Math.abs(p.rankChange)} {Math.abs(p.rankChange) === 1 ? "posição" : "posições"}
            </span>
          )}
          {p.weeksInTop >= 4 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full">
              <Flame className="h-3 w-3" /> {p.weeksInTop} semanas no Top 7
            </span>
          )}
        </div>

        {/* CTA — slides up on hover */}
        <div className="overflow-hidden" style={{ maxHeight: 0, opacity: 0, transition: "max-height 0.3s ease, opacity 0.3s ease" }}
          ref={(el) => {
            if (!el) return;
            const parent = el.closest(".group") as HTMLDivElement | null;
            if (!parent) return;
            const show = () => { el.style.maxHeight = "48px"; el.style.opacity = "1"; };
            const hide = () => { el.style.maxHeight = "0"; el.style.opacity = "0"; };
            parent.addEventListener("mouseenter", show);
            parent.addEventListener("mouseleave", hide);
          }}
        >
          <Button size="sm" className="w-full gap-2 mt-1 bg-primary text-white hover:bg-primary/90 rounded-xl">
            Ver Horta <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

// ─── Rank 4-7 Card ─────────────────────────────────────────────────────────

const RankCard = ({ p, rank, onView }: { p: Producer; rank: number; onView: () => void }) => (
  <div
    className="group flex gap-4 bg-white rounded-2xl border border-border/50 p-4 cursor-pointer"
    style={{ transition: "transform 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease" }}
    onMouseEnter={(e) => {
      const el = e.currentTarget as HTMLDivElement;
      el.style.transform = "translateY(-4px)";
      el.style.boxShadow = "0 12px 36px rgba(0,0,0,0.10)";
      el.style.borderColor = "rgba(21,128,61,0.25)";
    }}
    onMouseLeave={(e) => {
      const el = e.currentTarget as HTMLDivElement;
      el.style.transform = "translateY(0)";
      el.style.boxShadow = "none";
      el.style.borderColor = "";
    }}
    onClick={onView}
  >
    {/* Rank + thumb */}
    <div className="relative flex-shrink-0">
      <div className="h-20 w-20 rounded-2xl overflow-hidden">
        <img src={p.image} alt={p.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
      </div>
      <div className="absolute -top-2 -left-2 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold text-white shadow-sm"
        style={{ background: "linear-gradient(135deg,#4b5563,#6b7280)" }}>
        {rank}º
      </div>
    </div>

    {/* Info */}
    <div className="flex-1 min-w-0">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-bold text-foreground text-sm leading-tight truncate">{p.name}</h3>
        <span className={`flex-shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full ${p.badge.color}`}>
          {p.badge.icon} {p.badge.label}
        </span>
      </div>

      <div className="flex items-center gap-1 mt-1">
        <MapPin className="h-3 w-3 text-muted-foreground flex-shrink-0" />
        <span className="text-xs text-muted-foreground truncate">{p.location}</span>
      </div>

      <div className="flex items-center gap-3 mt-2">
        <div className="flex items-center gap-1">
          <StarRating rating={p.rating} />
          <span className="text-xs font-bold">{p.rating.toFixed(1)}</span>
          <span className="text-xs text-muted-foreground">({p.reviewCount})</span>
        </div>
        <div className="flex items-center gap-1">
          <Award className="h-3 w-3 text-primary" />
          <span className="text-xs font-semibold text-primary">{p.qualityScore}/100</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 mt-2">
        {p.mainProducts.slice(0, 2).map((prod) => (
          <span key={prod} className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{prod}</span>
        ))}
        {p.mainProducts.length > 2 && (
          <span className="text-[10px] text-muted-foreground">+{p.mainProducts.length - 2}</span>
        )}
      </div>
    </div>

    {/* Arrow */}
    <div className="flex-shrink-0 flex items-center opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all duration-200">
      <ChevronRight className="h-5 w-5 text-primary" />
    </div>
  </div>
);

// ─── Sidebar: Score Legend ──────────────────────────────────────────────────

const ScoreLegend = () => (
  <div className="bg-white rounded-3xl border border-border/40 p-6 shadow-sm">
    <h3 className="font-bold text-foreground mb-1 flex items-center gap-2 text-sm">
      <Award className="h-4 w-4 text-primary" /> Como calculamos o Quality Score
    </h3>
    <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
      Sem relação com preço ou volume de vendas — apenas qualidade.
    </p>
    <div className="space-y-3">
      {[
        { label: "Qualidade dos produtos", icon: "🌿", w: "25%" },
        { label: "Avaliações dos clientes", icon: "⭐", w: "20%" },
        { label: "Frescor na entrega", icon: "❄️", w: "20%" },
        { label: "Consistência semanal", icon: "📊", w: "15%" },
        { label: "Organização da horta", icon: "🗂️", w: "10%" },
        { label: "Experiência do produtor", icon: "🏅", w: "10%" },
      ].map((item) => (
        <div key={item.label} className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm flex-shrink-0">{item.icon}</span>
            <span className="text-xs text-foreground truncate">{item.label}</span>
          </div>
          <span className="flex-shrink-0 text-xs font-bold text-primary bg-primary/8 px-2 py-0.5 rounded-full">{item.w}</span>
        </div>
      ))}
    </div>
  </div>
);

// ─── Hero Images ────────────────────────────────────────────────────────────

const heroImages = [
  { src: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=1920&q=80", alt: "Horta urbana ao amanhecer" },
  { src: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1920&q=80", alt: "Produtor colhendo alimentos frescos" },
  { src: "https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=1920&q=80", alt: "Cesta Urban Life montada" },
  { src: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1920&q=80", alt: "Alimentos frescos em detalhe" },
  { src: "https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=1920&q=80", alt: "Entrega premium Urban Life" },
];

// ─── Page ───────────────────────────────────────────────────────────────────

const ProductsPage = () => {
  const [activeRegion, setActiveRegion] = useState("norte");
  const [currentHeroIndex, setCurrentHeroIndex] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentHeroIndex((prev) => (prev + 1) % heroImages.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const current = regions.find((r) => r.id === activeRegion)!;
  const top3 = current.producers.slice(0, 3);
  const rest = current.producers.slice(3);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden min-h-[80vh] md:min-h-[90vh] flex items-center">

        {/* Layer 1: Cinematic background carousel */}
        <div className="absolute inset-0">
          {heroImages.map((img, i) => (
            <div
              key={i}
              className="absolute inset-0"
              style={{
                opacity: i === currentHeroIndex ? 1 : 0,
                transition: "opacity 1500ms ease-in-out",
              }}
            >
              <img
                src={img.src}
                alt={img.alt}
                className="w-full h-full object-cover object-center"
                style={{
                  transform: i === currentHeroIndex ? "scale(1.07)" : "scale(1)",
                  transition: i === currentHeroIndex
                    ? "transform 7000ms ease-out"
                    : "none",
                }}
              />
            </div>
          ))}
        </div>

        {/* Layer 2: Overlays */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Dark base */}
          <div className="absolute inset-0 bg-black/45" />
          {/* Premium green gradient */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(160deg,rgba(5,20,10,0.72) 0%,rgba(10,35,18,0.48) 45%,rgba(27,94,32,0.22) 80%,rgba(5,20,10,0.58) 100%)",
            }}
          />
          {/* Bottom vignette */}
          <div
            className="absolute bottom-0 left-0 right-0 h-44"
            style={{ background: "linear-gradient(to top,rgba(5,20,10,0.82) 0%,transparent 100%)" }}
          />
          {/* Ambient glows */}
          <div
            className="absolute -top-40 -right-40 w-[480px] h-[480px] rounded-full"
            style={{ background: "radial-gradient(circle,rgba(74,222,128,0.06) 0%,transparent 70%)" }}
          />
          <div
            className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full"
            style={{ background: "radial-gradient(circle,rgba(134,239,172,0.04) 0%,transparent 70%)" }}
          />
        </div>

        {/* Layer 3: Content */}
        <div className="container relative py-20 md:py-32 text-center w-full">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/15 text-green-300 text-xs font-semibold px-4 py-2 rounded-full mb-6 tracking-wide">
            <Leaf className="h-3.5 w-3.5" />
            Curadoria Urban Life · São Paulo
          </div>

          <h1 className="font-display text-4xl md:text-5xl lg:text-[3.5rem] font-extrabold text-white leading-tight mb-5 tracking-tight">
            Produtores em Destaque
          </h1>

          <p className="text-green-100/75 text-lg md:text-xl max-w-xl mx-auto leading-relaxed mb-3">
            Os produtores urbanos mais bem avaliados de São Paulo.
          </p>
          <p className="text-green-200 font-semibold text-base mb-10">
            Qualidade comprovada. Frescor garantido. Impacto real.
          </p>

          {/* Stats strip */}
          <div className="inline-flex flex-wrap items-center justify-center gap-8 md:gap-12 bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl px-8 py-5">
            {[
              { label: "Produtores avaliados", value: "35+" },
              { label: "Avaliações coletadas", value: "4.800+" },
              { label: "Regiões cobertas", value: "5" },
              { label: "Score médio", value: "89/100" },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-2xl md:text-3xl font-extrabold text-white">{s.value}</div>
                <div className="text-xs text-green-200/60 mt-0.5 whitespace-nowrap">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Region Tabs ──────────────────────────────────────────────── */}
      <div className="sticky top-16 z-30 bg-background/95 backdrop-blur-md border-b border-border/40 shadow-sm">
        <div className="container">
          <div className="flex gap-1.5 overflow-x-auto py-3" style={{ scrollbarWidth: "none" }}>
            {regions.map((r) => (
              <button
                key={r.id}
                onClick={() => setActiveRegion(r.id)}
                className={`flex-shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-200 ${
                  activeRegion === r.id
                    ? "bg-primary text-white shadow-sm"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
                style={activeRegion === r.id ? { boxShadow: "0 2px 12px rgba(21,128,61,0.30)" } : {}}
              >
                <span>{r.emoji}</span>
                <span>{r.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Content ──────────────────────────────────────────────────── */}
      <main className="flex-1 container py-12">
        {/* Section header */}
        <div className="flex items-center gap-3 mb-10">
          <span className="text-3xl">{current.emoji}</span>
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2">
              <Trophy className="h-6 w-6 text-amber-500" />
              Top 7 · {current.label}
            </h2>
            <p className="text-muted-foreground text-sm mt-0.5">
              Rankings atualizados semanalmente · baseado no Quality Score
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-10 items-start">

          {/* LEFT: ranking */}
          <div className="space-y-10">

            {/* Podium divider */}
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="h-px flex-1 bg-gradient-to-r from-amber-300 via-amber-200 to-transparent" />
                <span className="flex-shrink-0 text-xs font-bold uppercase tracking-widest text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
                  Pódio da Região
                </span>
                <div className="h-px flex-1 bg-gradient-to-l from-amber-300 via-amber-200 to-transparent" />
              </div>

              {/* Mobile: stacked in rank order 1, 2, 3 */}
              <div className="flex flex-col gap-5 md:hidden">
                {top3.map((p, i) => (
                  <TopCard
                    key={p.id}
                    p={p}
                    rank={i + 1}
                    onView={() => navigate(`/producers/${p.id}/baskets`)}
                  />
                ))}
              </div>

              {/* Desktop: podium layout — 2nd | 1st | 3rd */}
              <div className="hidden md:flex items-end gap-4">
                {/* 2nd place — left, silver podium */}
                <div className="flex flex-col flex-1">
                  <TopCard
                    p={top3[1]}
                    rank={2}
                    onView={() => navigate(`/producers/${top3[1].id}/baskets`)}
                  />
                  <PodiumStep rank={2} />
                </div>

                {/* 1st place — center, gold podium, larger card, crown */}
                <div className="flex flex-col flex-[1.1]">
                  <div className="text-center mb-2 text-4xl" style={{ filter: "drop-shadow(0 0 8px rgba(245,158,11,0.6))" }}>
                    👑
                  </div>
                  <TopCard
                    p={top3[0]}
                    rank={1}
                    onView={() => navigate(`/producers/${top3[0].id}/baskets`)}
                    large
                  />
                  <PodiumStep rank={1} />
                </div>

                {/* 3rd place — right, bronze podium */}
                <div className="flex flex-col flex-1 pt-20">
                  <TopCard
                    p={top3[2]}
                    rank={3}
                    onView={() => navigate(`/producers/${top3[2].id}/baskets`)}
                  />
                  <PodiumStep rank={3} />
                </div>
              </div>
            </div>

            {/* 4-7 */}
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div className="h-px flex-1 bg-border/50" />
                <span className="flex-shrink-0 text-xs font-bold uppercase tracking-widest text-muted-foreground px-3">
                  Posições 4 a 7
                </span>
                <div className="h-px flex-1 bg-border/50" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {rest.map((p, i) => (
                  <RankCard
                    key={p.id}
                    p={p}
                    rank={i + 4}
                    onView={() => navigate(`/producers/${p.id}/baskets`)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: sidebar */}
          <aside className="space-y-5 xl:sticky xl:top-32">
            <ScoreLegend />

            {/* Badge guide */}
            <div className="bg-white rounded-3xl border border-border/40 p-6 shadow-sm">
              <h3 className="font-bold text-foreground mb-4 text-sm flex items-center gap-2">
                <span>🏅</span> Selos de Reconhecimento
              </h3>
              <div className="space-y-3">
                {[
                  { icon: "⭐", label: "Melhor Avaliação", desc: "Nota acima de 4.8", color: "bg-amber-100 text-amber-700" },
                  { icon: "🌱", label: "Mais Fresco", desc: "Colheita em até 6h", color: "bg-green-100 text-green-700" },
                  { icon: "🚚", label: "Entrega Destaque", desc: "99%+ no prazo", color: "bg-blue-100 text-blue-700" },
                  { icon: "🏆", label: "Top 7 da Região", desc: "Entre os 7 melhores", color: "bg-purple-100 text-purple-700" },
                  { icon: "🔥", label: "Semanas no Top 7", desc: "Consistência comprovada", color: "bg-orange-100 text-orange-700" },
                ].map((b) => (
                  <div key={b.label} className="flex items-center gap-2.5">
                    <span className={`flex-shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${b.color}`}>
                      {b.icon} {b.label}
                    </span>
                    <span className="text-xs text-muted-foreground">{b.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Producer CTA */}
            <div
              className="rounded-3xl p-6 text-center"
              style={{ background: "linear-gradient(135deg,#0d2914,#1b5e20)" }}
            >
              <span className="text-3xl mb-3 block">🌱</span>
              <h3 className="font-bold text-white mb-2">É produtor?</h3>
              <p className="text-green-200/80 text-sm mb-4 leading-relaxed">
                Junte-se ao ranking e coloque sua horta em destaque para milhares de consumidores.
              </p>
              <Button
                size="sm"
                variant="outline"
                className="border-white/30 text-white hover:bg-white/10 hover:text-white rounded-full"
                onClick={() => navigate("/auth")}
              >
                Quero participar <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ProductsPage;
