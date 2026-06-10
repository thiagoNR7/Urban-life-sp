import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Leaf, MapPin, Package, Search, Sprout, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

type Producer = {
  id: string;
  name: string;
  location: string;
  image_url: string | null;
  story: string | null;
  main_products: string[] | null;
  origin_seal: string | null;
  sustainable_practices: string[] | null;
};

// ── Shared photo ───────────────────────────────────────────────────────────

const ProducerPhoto = ({
  imageUrl,
  name,
  className,
}: {
  imageUrl: string | null;
  name: string;
  className?: string;
}) =>
  imageUrl ? (
    <img src={imageUrl} alt={name} className={`w-full h-full object-cover ${className ?? ""}`} />
  ) : (
    <div className="w-full h-full bg-emerald-50 flex items-center justify-center">
      <Sprout className="h-10 w-10 text-emerald-200" />
    </div>
  );

// ── Card ───────────────────────────────────────────────────────────────────

const ProducerCard = ({
  producer,
  onOpen,
}: {
  producer: Producer;
  onOpen: () => void;
}) => {
  return (
    <div
      onClick={onOpen}
      className="group flex flex-col rounded-2xl overflow-hidden bg-white border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 cursor-pointer"
    >
      <div className="relative h-48 overflow-hidden shrink-0">
        <ProducerPhoto
          imageUrl={producer.image_url}
          name={producer.name}
          className="group-hover:scale-105 transition-transform duration-500"
        />
        {producer.origin_seal && (
          <span className="absolute top-3 left-3 text-xs font-semibold bg-white/90 backdrop-blur-sm text-emerald-700 px-2.5 py-1 rounded-full shadow-sm">
            {producer.origin_seal}
          </span>
        )}
      </div>

      <div className="p-5 flex flex-col flex-1">
        <h3 className="font-semibold text-gray-900 mb-1 leading-snug">{producer.name}</h3>

        {producer.location && (
          <p className="flex items-center gap-1 text-xs text-gray-400 mb-3">
            <MapPin className="h-3 w-3 shrink-0" />
            {producer.location}
          </p>
        )}

        {producer.story ? (
          <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed flex-1">{producer.story}</p>
        ) : (
          <div className="flex-1" />
        )}

        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-50">
          <span className="flex items-center gap-1.5 text-xs text-gray-400">
            <Package className="h-3.5 w-3.5" />
            Ver catálogo
          </span>
          <span className="text-sm font-medium text-emerald-700 group-hover:text-emerald-800 transition-colors">
            Ver Produtos →
          </span>
        </div>
      </div>
    </div>
  );
};

// ── Modal ──────────────────────────────────────────────────────────────────

const ProducerModal = ({
  producer,
  onClose,
}: {
  producer: Producer;
  onClose: () => void;
}) => {
  const navigate = useNavigate();

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full sm:max-w-lg bg-white sm:rounded-3xl overflow-hidden shadow-2xl max-h-[92dvh] flex flex-col">
        {/* Header image */}
        <div className="relative h-56 shrink-0">
          <ProducerPhoto imageUrl={producer.image_url} name={producer.name} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 bg-white/20 backdrop-blur-sm hover:bg-white/40 text-white rounded-full p-2 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-4 left-5 right-14">
            <h2 className="text-xl font-bold text-white leading-tight">{producer.name}</h2>
            {producer.location && (
              <p className="flex items-center gap-1 text-sm text-white/80 mt-1">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {producer.location}
              </p>
            )}
          </div>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 p-5 space-y-5">
          {/* Badges */}
          {(producer.origin_seal ||
            (producer.sustainable_practices && producer.sustainable_practices.length > 0)) && (
            <div className="flex flex-wrap gap-2">
              {producer.origin_seal && (
                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-xs font-medium px-3 py-1 rounded-full">
                  <Leaf className="h-3 w-3" />
                  {producer.origin_seal}
                </span>
              )}
              {producer.sustainable_practices?.map((p) => (
                <span
                  key={p}
                  className="bg-gray-50 text-gray-600 text-xs font-medium px-3 py-1 rounded-full"
                >
                  {p}
                </span>
              ))}
            </div>
          )}

          {/* Story */}
          {producer.story && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                História
              </p>
              <p className="text-sm text-gray-600 leading-relaxed">{producer.story}</p>
            </div>
          )}

          {/* Main products */}
          {producer.main_products && producer.main_products.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                O que cultiva
              </p>
              <div className="flex flex-wrap gap-2">
                {producer.main_products.map((p) => (
                  <span
                    key={p}
                    className="bg-green-50 text-green-700 text-xs font-medium px-3 py-1.5 rounded-full"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Region */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
              Região atendida
            </p>
            <p className="text-sm text-gray-600">{producer.location}</p>
          </div>
        </div>

        {/* CTA */}
        <div className="shrink-0 p-5 pt-0 border-t border-gray-50">
          <Button
            className="w-full rounded-xl h-12 text-base"
            onClick={() => navigate(`/producers/${producer.id}/baskets`)}
          >
            Ver Produtos
          </Button>
        </div>
      </div>
    </div>
  );
};

// ── Main ───────────────────────────────────────────────────────────────────

const ProducerList = () => {
  const [producers, setProducers] = useState<Producer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterRegion, setFilterRegion] = useState("");
  const [filterCultivo, setFilterCultivo] = useState("");
  const [filterOrganic, setFilterOrganic] = useState(false);
  const [filterAgroecological, setFilterAgroecological] = useState(false);
  const [selectedProducer, setSelectedProducer] = useState<Producer | null>(null);

  useEffect(() => {
    const fetchProducers = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("producers")
        .select("id, name, location, image_url, story, main_products, origin_seal, sustainable_practices")
        .order("name", { ascending: true });

      if (error) {
        setError("Erro ao carregar produtores.");
      } else {
        setProducers((data as unknown as Producer[]) ?? []);
      }
      setLoading(false);
    };

    fetchProducers();
  }, []);

  const regions = useMemo(
    () => [...new Set(producers.map((p) => p.location).filter(Boolean))].sort() as string[],
    [producers]
  );

  const cultivoTypes = useMemo(() => {
    const all = producers.flatMap((p) => p.main_products ?? []);
    return [...new Set(all)].sort();
  }, [producers]);

  const hasActiveFilters = search || filterRegion || filterCultivo || filterOrganic || filterAgroecological;

  const filtered = useMemo(() => {
    return producers.filter((p) => {
      if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterRegion && p.location !== filterRegion) return false;
      if (filterCultivo && !(p.main_products ?? []).includes(filterCultivo)) return false;
      if (filterOrganic) {
        const inSeal = p.origin_seal?.toLowerCase().includes("orgân") ?? false;
        const inPractices = (p.sustainable_practices ?? []).some((s) =>
          s.toLowerCase().includes("orgân")
        );
        if (!inSeal && !inPractices) return false;
      }
      if (filterAgroecological) {
        const inSeal = p.origin_seal?.toLowerCase().includes("agroec") ?? false;
        const inPractices = (p.sustainable_practices ?? []).some((s) =>
          s.toLowerCase().includes("agroec")
        );
        if (!inSeal && !inPractices) return false;
      }
      return true;
    });
  }, [producers, search, filterRegion, filterCultivo, filterOrganic, filterAgroecological]);

  const clearFilters = () => {
    setSearch("");
    setFilterRegion("");
    setFilterCultivo("");
    setFilterOrganic(false);
    setFilterAgroecological(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <p className="text-sm text-gray-400 animate-pulse">Carregando produtores...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-24">
        <p className="text-sm text-red-400">{error}</p>
      </div>
    );
  }

  return (
    <>
      {/* ── Filters ── */}
      <div className="mb-10 space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar produtor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-12 pl-11 pr-4 rounded-2xl border border-gray-200 bg-white text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 transition"
          />
        </div>

        {/* Filter chips */}
        <div className="flex flex-wrap gap-2">
          {regions.length > 0 && (
            <select
              value={filterRegion}
              onChange={(e) => setFilterRegion(e.target.value)}
              className="h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 transition"
            >
              <option value="">Região</option>
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          )}

          {cultivoTypes.length > 0 && (
            <select
              value={filterCultivo}
              onChange={(e) => setFilterCultivo(e.target.value)}
              className="h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 transition"
            >
              <option value="">Tipo de cultivo</option>
              {cultivoTypes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}

          <label className="flex items-center gap-2 h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm text-gray-600 cursor-pointer hover:border-emerald-300 transition select-none">
            <input
              type="checkbox"
              checked={filterOrganic}
              onChange={(e) => setFilterOrganic(e.target.checked)}
              className="rounded accent-emerald-600"
            />
            Agroecológico
          </label>

          <label className="flex items-center gap-2 h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm text-gray-600 cursor-pointer hover:border-emerald-300 transition select-none">
            <input
              type="checkbox"
              checked={filterAgroecological}
              onChange={(e) => setFilterAgroecological(e.target.checked)}
              className="rounded accent-emerald-600"
            />
            Agroecológico
          </label>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1.5 h-10 px-3 rounded-xl text-sm text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition"
            >
              <X className="h-3.5 w-3.5" />
              Limpar
            </button>
          )}
        </div>
      </div>

      {/* ── Result count ── */}
      {producers.length > 0 && (
        <p className="text-sm text-gray-400 mb-6">
          {filtered.length} produtor{filtered.length !== 1 ? "es" : ""} encontrado
          {filtered.length !== 1 ? "s" : ""}
        </p>
      )}

      {/* ── Grid ── */}
      {filtered.length === 0 ? (
        <div className="text-center py-24">
          <Sprout className="h-10 w-10 text-gray-200 mx-auto mb-4" />
          <p className="text-sm text-gray-400">
            {producers.length === 0
              ? "Nenhum produtor cadastrado no momento."
              : "Nenhum produtor encontrado com esses filtros."}
          </p>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="mt-3 text-sm text-emerald-600 hover:underline">
              Limpar filtros
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((producer) => (
            <ProducerCard
              key={producer.id}
              producer={producer}
              onOpen={() => setSelectedProducer(producer)}
            />
          ))}
        </div>
      )}

      {/* ── Modal ── */}
      {selectedProducer && (
        <ProducerModal
          producer={selectedProducer}
          onClose={() => setSelectedProducer(null)}
        />
      )}
    </>
  );
};

export default ProducerList;
