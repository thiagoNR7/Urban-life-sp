import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProducerList from "@/components/ProducerList";
import { Leaf, ChevronRight } from "lucide-react";

const QualityScorePanel = () => (
  <aside className="sticky top-8">
    <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
      {/* Label */}
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest mb-1">
        Metodologia
      </p>
      <h3 className="font-semibold text-foreground mb-3">Quality Score</h3>
      <p className="text-sm text-muted-foreground leading-relaxed mb-5">
        Pontuação calculada semanalmente com base em critérios objetivos de qualidade.
      </p>

      {/* Criteria */}
      <div className="space-y-3">
        {[
          { label: "Qualidade dos produtos", weight: "40%" },
          { label: "Avaliações dos clientes", weight: "35%" },
          { label: "Frescor na entrega", weight: "25%" },
        ].map((item) => (
          <div key={item.label} className="flex items-center justify-between gap-3">
            <span className="text-sm text-foreground">{item.label}</span>
            <span className="text-xs text-muted-foreground font-mono tabular-nums">
              {item.weight}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-5 pt-5 border-t border-border/50">
        <button className="flex items-center gap-1 text-xs text-primary hover:underline underline-offset-2 transition-colors">
          Ver metodologia completa
          <ChevronRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  </aside>
);

const ProducersPage = () => (
  <div className="min-h-screen flex flex-col bg-background">
    <Header />

    <main className="flex-1">
      {/* Hero */}
      <div className="border-b border-border/40 bg-card/40">
        <div className="container py-12">
          <div className="flex items-center gap-2 mb-3">
            <Leaf className="h-4 w-4 text-primary" />
            <span className="text-xs font-medium text-primary uppercase tracking-widest">
              Transparência do campo à mesa
            </span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-2">
            Produtores em Destaque
          </h1>
          <p className="text-muted-foreground leading-relaxed max-w-md">
            Os melhores produtores da semana, avaliados por qualidade, frescor e satisfação dos clientes.
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="container py-12">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-10 items-start">
          {/* Main */}
          <div className="lg:col-span-3">
            <ProducerList />
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <QualityScorePanel />
          </div>
        </div>
      </div>
    </main>

    <Footer />
  </div>
);

export default ProducersPage;
