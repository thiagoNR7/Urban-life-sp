import { useAuth } from "@/contexts/AuthContext";
import { Navigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sprout, MapPin, Save, Package, DollarSign, Map, ShoppingCart, Camera, X, User } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { uploadImage, uniqueFileName } from "@/integrations/supabase/storage";
import ProducerProducts from "@/components/producer/ProducerProducts";
import ProducerRevenue from "@/components/producer/ProducerRevenue";
import ProducerRegion from "@/components/producer/ProducerRegion";
import ProducerOrders from "@/components/producer/ProducerOrders";

const ProducerDashboard = () => {
  const { user, role, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const tabFromUrl = searchParams.get("tab") || "products";
  const queryClient = useQueryClient();

  const { data: producer, isLoading: producerLoading } = useQuery({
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

  // Realtime: listen for new orders containing this producer's products
  useEffect(() => {
    if (!producer?.id) return;

    const channel = supabase
      .channel(`producer-${producer.id}-orders`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "orders" },
        async (payload) => {
          // Check if new order has items from this producer
          const { data: items } = await supabase
            .from("order_items")
            .select("*, producer_items(name, producer_id)")
            .eq("order_id", payload.new.id);

          const myItems = (items || []).filter(
            (item) => item.producer_items?.producer_id === producer.id
          );

          if (myItems.length > 0) {
            const productNames = myItems.map((i) => i.producer_items?.name).join(", ");
            toast.success("🛒 Novo pedido recebido!", {
              description: `Produtos: ${productNames} · R$ ${Number(payload.new.total).toFixed(2).replace(".", ",")}`,
              duration: 8000,
            });
            queryClient.invalidateQueries({ queryKey: ["producer-active-orders"] });
            queryClient.invalidateQueries({ queryKey: ["producer-revenue"] });
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders" },
        () => {
          queryClient.invalidateQueries({ queryKey: ["producer-active-orders"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [producer?.id]);

  if (authLoading) return null;
  if (!user) return <Navigate to="/auth" replace />;
  if (role && role !== "producer" && role !== "admin") return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container py-8">
        {/* Welcome header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <Sprout className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium text-primary uppercase tracking-wider">
              Painel do Produtor
            </span>
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">
            {producer ? `Olá, ${producer.name}` : "Configurar Perfil"}
          </h1>
          {producer && (
            <p className="text-muted-foreground flex items-center gap-1.5 mt-1">
              <MapPin className="h-4 w-4" />
              {producer.location}
            </p>
          )}
        </div>

        {/* No producer profile yet */}
        {!producerLoading && !producer && <SetupProducerProfile userId={user.id} />}

        {/* Tabbed dashboard */}
        {producer && (
          <Tabs defaultValue={tabFromUrl} key={tabFromUrl} className="w-full">
            <TabsList className="w-full grid grid-cols-5 mb-6">
              <TabsTrigger value="orders" className="gap-1.5">
                <ShoppingCart className="h-4 w-4" />
                <span className="hidden sm:inline">Pedidos</span>
              </TabsTrigger>
              <TabsTrigger value="products" className="gap-1.5">
                <Package className="h-4 w-4" />
                <span className="hidden sm:inline">Produtos</span>
              </TabsTrigger>
              <TabsTrigger value="revenue" className="gap-1.5">
                <DollarSign className="h-4 w-4" />
                <span className="hidden sm:inline">Faturamento</span>
              </TabsTrigger>
              <TabsTrigger value="region" className="gap-1.5">
                <Map className="h-4 w-4" />
                <span className="hidden sm:inline">Região</span>
              </TabsTrigger>
              <TabsTrigger value="profile" className="gap-1.5">
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">Meu Perfil</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="orders">
              <ProducerOrders producerId={producer.id} />
            </TabsContent>

            <TabsContent value="products">
              <ProducerProducts producerId={producer.id} />
            </TabsContent>

            <TabsContent value="revenue">
              <ProducerRevenue producerId={producer.id} />
            </TabsContent>

            <TabsContent value="region">
              <ProducerRegion
                producerId={producer.id}
                currentLocation={producer.location}
              />
            </TabsContent>

            <TabsContent value="profile">
              <ProducerProfileEditor producer={producer} />
            </TabsContent>
          </Tabs>
        )}
      </main>
      <Footer />
    </div>
  );
};

// Setup component for producers who don't have a profile yet
const SetupProducerProfile = ({ userId }: { userId: string }) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: "",
    location: "",
    story: "",
    featured_product: "",
  });
  const [saving, setSaving] = useState(false);
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileImage(file);
    setProfilePreview(URL.createObjectURL(file));
  };

  const handleRemovePhoto = () => {
    setProfileImage(null);
    setProfilePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.location.trim()) {
      toast.error("Nome e localização são obrigatórios.");
      return;
    }
    setSaving(true);

    let imageUrl: string | null = null;
    if (profileImage) {
      try {
        const fileName = uniqueFileName(profileImage.name);
        const path = `producers/${userId}/${fileName}`;
        imageUrl = await uploadImage(profileImage, path);
      } catch (err) {
        console.error("[Upload] Falha ao enviar foto de perfil:", err);
      }
    }

    const { error } = await supabase.from("producers").insert({
      name: form.name,
      location: form.location,
      story: form.story || null,
      featured_product: form.featured_product || null,
      user_id: userId,
      ...(imageUrl ? { image_url: imageUrl } : {}),
    });
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Perfil criado com sucesso! 🌱");
      queryClient.invalidateQueries({ queryKey: ["my-producer"] });
    }
    setSaving(false);
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="bg-card border border-border rounded-2xl p-6">
        <div className="text-center mb-6">
          <Sprout className="h-12 w-12 text-primary mx-auto mb-3" />
          <h2 className="font-display text-xl font-bold text-foreground">Configure seu Perfil</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Preencha as informações da sua horta para começar a vender.
          </p>
        </div>
        <form onSubmit={handleSave} className="space-y-4">
          {/* Profile photo upload */}
          <div className="flex flex-col items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <div
              className="relative w-24 h-24 rounded-full border-2 border-dashed border-border bg-muted cursor-pointer hover:border-primary transition overflow-hidden flex items-center justify-center"
              onClick={() => fileInputRef.current?.click()}
            >
              {profilePreview ? (
                <img src={profilePreview} alt="Foto de perfil" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center gap-1 text-muted-foreground">
                  <Camera className="h-7 w-7" />
                  <span className="text-[10px] text-center leading-tight">Adicionar foto</span>
                </div>
              )}
            </div>
            {profilePreview && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition"
              >
                <X className="h-3 w-3" /> Remover foto
              </button>
            )}
            <p className="text-xs text-muted-foreground">Foto da horta (opcional)</p>
          </div>

          <div>
            <Label>Nome da Horta / Produtor *</Label>
            <Input
              placeholder="Ex: Horta do Seu João"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>Localização *</Label>
            <Input
              placeholder="Ex: Zona Sul – São Paulo, SP"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>Produto destaque</Label>
            <Input
              placeholder="Ex: Alface Crespa Agroecológica"
              value={form.featured_product}
              onChange={(e) => setForm({ ...form, featured_product: e.target.value })}
            />
          </div>
          <div>
            <Label>Sua história (opcional)</Label>
            <textarea
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="Conte um pouco sobre sua horta..."
              value={form.story}
              onChange={(e) => setForm({ ...form, story: e.target.value })}
            />
          </div>
          <Button type="submit" className="w-full gap-2" size="lg" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? "Salvando..." : "Criar Perfil de Produtor"}
          </Button>
        </form>
      </div>
    </div>
  );
};

interface ProducerProfile {
  id: string;
  user_id: string | null;
  name: string;
  location: string;
  story: string | null;
  featured_product: string | null;
  image_url: string | null;
}

// Edit profile tab for producers who already have a profile
const ProducerProfileEditor = ({ producer }: { producer: ProducerProfile }) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: producer.name ?? "",
    location: producer.location ?? "",
    story: producer.story ?? "",
    featured_product: producer.featured_product ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState<string | null>(producer.image_url ?? null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileImage(file);
    setProfilePreview(URL.createObjectURL(file));
  };

  const handleRemovePhoto = () => {
    setProfileImage(null);
    setProfilePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.location.trim()) {
      toast.error("Nome e localização são obrigatórios.");
      return;
    }
    setSaving(true);

    let imageUrl: string | undefined = undefined;
    if (profileImage) {
      try {
        const fileName = uniqueFileName(profileImage.name);
        const path = `producers/${producer.user_id}/${fileName}`;
        imageUrl = await uploadImage(profileImage, path);
      } catch (err) {
        console.error("[Upload] Falha ao enviar foto de perfil:", err);
        toast.error("Erro ao enviar foto. Outros dados foram salvos.");
      }
    } else if (profilePreview === null && producer.image_url) {
      // user explicitly removed the photo
      imageUrl = "";
    }

    const payload: {
      name: string;
      location: string;
      story: string | null;
      featured_product: string | null;
      image_url?: string | null;
    } = {
      name: form.name,
      location: form.location,
      story: form.story || null,
      featured_product: form.featured_product || null,
    };
    if (imageUrl !== undefined) payload.image_url = imageUrl || null;

    const { error } = await supabase
      .from("producers")
      .update(payload)
      .eq("id", producer.id);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Perfil atualizado! 🌱");
      queryClient.invalidateQueries({ queryKey: ["my-producer"] });
    }
    setSaving(false);
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="bg-card border border-border rounded-2xl p-6">
        <div className="mb-6">
          <h2 className="font-display text-xl font-bold text-foreground">Meu Perfil</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Atualize as informações da sua horta visíveis em /produtores.
          </p>
        </div>
        <form onSubmit={handleSave} className="space-y-4">
          {/* Profile photo */}
          <div className="flex flex-col items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <div
              className="relative w-24 h-24 rounded-full border-2 border-dashed border-border bg-muted cursor-pointer hover:border-primary transition overflow-hidden flex items-center justify-center"
              onClick={() => fileInputRef.current?.click()}
            >
              {profilePreview ? (
                <img src={profilePreview} alt="Foto de perfil" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center gap-1 text-muted-foreground">
                  <Camera className="h-7 w-7" />
                  <span className="text-[10px] text-center leading-tight">Adicionar foto</span>
                </div>
              )}
            </div>
            {profilePreview && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition"
              >
                <X className="h-3 w-3" /> Remover foto
              </button>
            )}
            <p className="text-xs text-muted-foreground">Foto da horta (opcional)</p>
          </div>

          <div>
            <Label>Nome da Horta / Produtor *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>Localização *</Label>
            <Input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>Produto destaque</Label>
            <Input
              placeholder="Ex: Alface Crespa Agroecológica"
              value={form.featured_product}
              onChange={(e) => setForm({ ...form, featured_product: e.target.value })}
            />
          </div>
          <div>
            <Label>Sua história (opcional)</Label>
            <textarea
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="Conte um pouco sobre sua horta..."
              value={form.story}
              onChange={(e) => setForm({ ...form, story: e.target.value })}
            />
          </div>
          <Button type="submit" className="w-full gap-2" size="lg" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? "Salvando..." : "Salvar Alterações"}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ProducerDashboard;
