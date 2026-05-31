import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Leaf, Heart, Sprout, Package } from "lucide-react";

const pillars = [
  {
    icon: Leaf,
    title: "Seleção curada, não genérica",
    desc: "Cada alimento tem nome, rosto e história. Antes de fechar sua cesta, você conhece quem plantou e onde foi cultivado.",
  },
  {
    icon: Heart,
    title: "Impacto direto no produtor",
    desc: "100% do valor vai para o produtor. Sem intermediários. Comércio justo de verdade, com transparência total.",
  },
  {
    icon: Sprout,
    title: "Logística inteligente por região",
    desc: "Entregas programadas por cluster regional. A horta mais próxima atende sua região — menos deslocamento, mais frescor.",
  },
  {
    icon: Package,
    title: "Embalagem kraft premium",
    desc: "Sacola artesanal minimalista, com logo centralizada, QR code da horta parceira e carimbo do produtor. 100% sustentável.",
  },
];

const AboutPage = () => (
  <div className="min-h-screen flex flex-col">
    <Header />

    <main className="flex-1">
      {/* Hero */}
      <section className="bg-secondary/40 border-b border-border">
        <div className="container py-20 max-w-3xl">
          <p className="text-xs font-semibold tracking-widest uppercase text-primary mb-4">
            Nossa história
          </p>
          <h1 className="font-display text-4xl font-bold text-foreground mb-6 leading-tight">
            Urban Life é infraestrutura premium de alimentação consciente.
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Nascemos da convicção de que alimentação saudável não precisa ser complicada — ela pode ser uma experiência moderna, rastreável e com impacto real. Conectamos hortas urbanas e periurbanas da Grande São Paulo a consumidores que valorizam qualidade, transparência e conveniência.
          </p>
        </div>
      </section>

      {/* Pillars */}
      <section className="bg-background">
        <div className="container py-16 max-w-3xl">
          <div className="grid gap-5">
            {pillars.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="flex gap-5 p-6 rounded-2xl bg-card border border-border hover:border-primary/25 hover:shadow-sm transition-all"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 shrink-0">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold text-foreground mb-1.5">
                    {title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quote */}
      <section className="bg-secondary/30 border-y border-border">
        <div className="container py-16 max-w-2xl text-center">
          <blockquote className="font-display text-2xl font-medium text-foreground leading-relaxed mb-4">
            "Alimentos frescos de hortas urbanas de São Paulo — com rastreabilidade, propósito e experiência premium."
          </blockquote>
          <p className="text-sm text-muted-foreground">Urban Life, São Paulo</p>
        </div>
      </section>
    </main>

    <Footer />
  </div>
);

export default AboutPage;
