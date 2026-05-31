import HeroSection from "@/components/HeroSection";
import HowItWorks from "@/components/HowItWorks";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import DeliveryRegions from "@/components/DeliveryRegions";
import { Sprout, Users, Truck } from "lucide-react";


const Index = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <HeroSection />

      {/* Impact metrics */}
      <section className="border-b border-border bg-background">
        <div className="container py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <Sprout className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-foreground">15+</p>
                <p className="text-sm text-muted-foreground">Produtores urbanos parceiros</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10">
                <Users className="h-6 w-6 text-accent" />
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-foreground">500+</p>
                <p className="text-sm text-muted-foreground">Clientes satisfeitos em SP</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <Truck className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-foreground">9 Zonas</p>
                <p className="text-sm text-muted-foreground">Entrega programada em São Paulo</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <HowItWorks />


      <DeliveryRegions />

      <Footer />
    </div>
  );
};

export default Index;
