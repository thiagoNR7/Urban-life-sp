import { useAuth } from "@/contexts/AuthContext";
import { Navigate, useNavigate } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { uploadImage, uniqueFileName } from "@/integrations/supabase/storage";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sprout, ArrowLeft, ImagePlus, X, Upload, Clock } from "lucide-react";
import { useState, useRef } from "react";
import { toast } from "sonner";

const categoryOptions = [
  { value: "folhosa", label: "🥬 Folhosa" },
  { value: "legume", label: "🥦 Legume" },
  { value: "fruta", label: "🍅 Fruta" },
  { value: "tempero", label: "🌿 Tempero" },
  { value: "raiz", label: "🥕 Raiz" },
];

const ProducerNewProduct = () => {
  const { user, role, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    name: "",
    category: "folhosa",
    unit: "unidade",
    weight_grams: 200,
  });
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const { data: producer } = useQuery({
    queryKey: ["my-producer", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("producers")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (images.length + files.length > 3) {
      toast.error("Máximo de 3 fotos por produto.");
      return;
    }
    const newImages = [...images, ...files].slice(0, 3);
    setImages(newImages);
    setPreviews(newImages.map((f) => URL.createObjectURL(f)));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeImage = (index: number) => {
    URL.revokeObjectURL(previews[index]);
    setImages((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("Nome é obrigatório.");
    if (images.length === 0) return toast.error("Adicione pelo menos 1 foto.");
    if (!producer) return;

    setSubmitting(true);
    try {
      // 1. Create the producer item with status pending
      const { data: item, error: itemError } = await supabase
        .from("producer_items")
        .insert({
          producer_id: producer.id,
          name: form.name.trim(),
          category: form.category,
          unit: form.unit,
          weight_grams: form.weight_grams,
          in_season: true,
          // status omitido — banco define DEFAULT 'pending'; RLS impõe status='pending' no INSERT
        })
        .select()
        .single();

      if (itemError) throw itemError;

      // 2. Upload images to the standard bucket and collect public URLs
      const uploadedUrls: string[] = [];

      for (let i = 0; i < images.length; i++) {
        const file = images[i];
        const fileName = uniqueFileName(file.name);
        const storagePath = `products/${producer.id}/${item.id}/${fileName}`;

        const publicUrl = await uploadImage(file, storagePath);
        uploadedUrls.push(publicUrl);
      }

      // 4. Save image_url first (isolated so it never fails due to missing columns)
      if (uploadedUrls.length > 0) {
        const itemId = item.id;

        const { error: e1 } = await supabase
          .from("producer_items")
          .update({ image_url: uploadedUrls[0] })
          .eq("id", itemId);
        if (e1) console.error("[Upload] Falha ao salvar image_url:", e1.message);
        else console.log("[Upload] image_url:", uploadedUrls[0]);

        // 5. Save image_url_2 and image_url_3 separately (requires migration 20260518000003)
        if (uploadedUrls[1] !== undefined || uploadedUrls[2] !== undefined) {
          const extra: { image_url_2?: string; image_url_3?: string } = {};
          if (uploadedUrls[1]) extra.image_url_2 = uploadedUrls[1];
          if (uploadedUrls[2]) extra.image_url_3 = uploadedUrls[2];

          const { error: e2 } = await supabase
            .from("producer_items")
            .update(extra as unknown as Database["public"]["Tables"]["producer_items"]["Update"])
            .eq("id", itemId);
          if (e2) console.error("[Upload] Falha ao salvar image_url_2/3:", e2.message);
          else console.log("[Upload] image_url_2/3:", extra);
        }
      }

      toast.success("Produto enviado para aprovação! ⏳", {
        description: "Nosso time vai revisar em até 4 horas.",
      });
      navigate("/producer/dashboard");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      if (message.toLowerCase().includes("bucket") || message.toLowerCase().includes("storage")) {
        toast.error("Erro ao enviar imagem.", {
          description: "Verifique a configuração do storage e tente novamente.",
        });
      } else if (message.toLowerCase().includes("imagem")) {
        toast.error(message);
      } else {
        toast.error("Erro ao enviar produto.", { description: message });
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) return null;
  if (!user) return <Navigate to="/auth" replace />;
  if (role && role !== "producer" && role !== "admin") return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container py-8 max-w-2xl">
        <Button
          variant="ghost"
          size="sm"
          className="mb-4 gap-1.5 text-muted-foreground"
          onClick={() => navigate("/producer/dashboard")}
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar ao Painel
        </Button>

        <div className="flex items-center gap-2 mb-1">
          <Sprout className="h-5 w-5 text-primary" />
          <span className="text-sm font-medium text-primary uppercase tracking-wider">
            Novo Produto
          </span>
        </div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-2">
          Cadastrar Produto
        </h1>
        <p className="text-muted-foreground mb-6 flex items-center gap-2">
          <Clock className="h-4 w-4" />
          Após o envio, nosso time revisa em até 4 horas.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Photos Section */}
          <div className="bg-card border border-border rounded-2xl p-6">
            <Label className="text-base font-semibold mb-3 block">
              Fotos do Produto ({images.length}/3)
            </Label>
            <p className="text-sm text-muted-foreground mb-4">
              Adicione até 3 fotos bem visíveis do seu produto. A primeira foto será a capa.
            </p>

            <div className="grid grid-cols-3 gap-4">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="relative aspect-square rounded-xl border-2 border-dashed border-border bg-secondary/30 overflow-hidden group"
                >
                  {previews[index] ? (
                    <>
                      <img
                        src={previews[index]}
                        alt={`Foto ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      {index === 0 && (
                        <span className="absolute bottom-2 left-2 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full">
                          CAPA
                        </span>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full h-full flex flex-col items-center justify-center text-muted-foreground hover:text-primary transition-colors"
                      disabled={images.length > index}
                    >
                      <ImagePlus className="h-8 w-8 mb-1" />
                      <span className="text-xs">Foto {index + 1}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageSelect}
              className="hidden"
            />

            {images.length < 3 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4 gap-1.5"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                Adicionar foto
              </Button>
            )}
          </div>

          {/* Product Details */}
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <Label className="text-base font-semibold block">Detalhes do Produto</Label>

            <div>
              <Label>Nome do Produto *</Label>
              <Input
                placeholder="Ex: Alface Crespa Agroecológica"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Categoria</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {categoryOptions.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Unidade</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                >
                  <option value="unidade">Unidade</option>
                  <option value="maço">Maço</option>
                  <option value="kg">Kg</option>
                </select>
              </div>
            </div>

            <div>
              <Label>Peso aproximado (gramas)</Label>
              <Input
                type="number"
                min={10}
                max={5000}
                value={form.weight_grams}
                onChange={(e) => setForm({ ...form, weight_grams: Number(e.target.value) })}
                className="mt-1"
              />
            </div>
          </div>

          {/* Info box */}
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex items-start gap-3">
            <Clock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">Processo de aprovação</p>
              <p className="text-xs text-muted-foreground mt-1">
                Após o envio, nosso time de suporte revisa seu produto em até 4 horas. 
                Você receberá uma notificação quando for aprovado ou se precisar de ajustes.
              </p>
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full gap-2"
            disabled={submitting}
          >
            {submitting ? (
              "Enviando..."
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Enviar para Aprovação
              </>
            )}
          </Button>
        </form>
      </main>
      <Footer />
    </div>
  );
};

export default ProducerNewProduct;
