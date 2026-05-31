import { MapPin, Clock } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const clusters = [
  {
    zone: "Zona Norte",
    horta: "Horta Zona Norte",
    day: "Quarta-feira",
    radius: "10 km",
    neighborhoods: ["Santana", "Tucuruvi", "Tremembé", "Vila Maria", "Casa Verde", "Limão", "Brasilândia"],
  },
  {
    zone: "Centro Expandido",
    horta: "Horta Centro SP",
    day: "Quinta-feira",
    radius: "8 km",
    neighborhoods: ["Pinheiros", "Vila Madalena", "Consolação", "Santa Cecília", "Bela Vista", "Higienópolis", "Perdizes"],
  },
  {
    zone: "Zona Oeste",
    horta: "Horta Zona Oeste",
    day: "Terça-feira",
    radius: "9 km",
    neighborhoods: ["Butantã", "Lapa", "Jaguaré", "Vila Leopoldina", "Vila Romana", "Alto da Lapa"],
  },
  {
    zone: "Zona Sul",
    horta: "Horta Zona Sul",
    day: "Sexta-feira",
    radius: "12 km",
    neighborhoods: ["Vila Mariana", "Saúde", "Moema", "Ibirapuera", "Jabaquara", "Santo André"],
  },
];

const DeliveryRegions = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  return (
    <section ref={ref} className="bg-secondary/30 border-y border-border">
      <div className="container py-20">
        <div
          className={`max-w-2xl mx-auto text-center mb-14 transition-all duration-700 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <p className="text-xs font-semibold tracking-widest uppercase text-primary mb-3">
            Logística Inteligente
          </p>
          <h2 className="font-display text-3xl font-bold text-foreground mb-4">
            Entrega programada por região
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            A horta mais próxima atende sua região. Menos deslocamento, mais frescor — operação consciente e planejada.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {clusters.map((cluster, i) => (
            <div
              key={cluster.zone}
              className={`bg-gray-50 rounded-2xl p-7 border border-border/70 hover:border-primary/30 hover:shadow-md transition-all duration-500 ${
                visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
              }`}
              style={{ transitionDelay: `${200 + i * 120}ms` }}
            >
              <div className="flex items-start justify-between mb-5">
                <div>
                  <p className="text-[10px] font-semibold tracking-widest uppercase text-primary/60 mb-1">
                    Cluster regional
                  </p>
                  <h3 className="font-display text-lg font-bold text-foreground">
                    {cluster.zone}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-0.5">{cluster.horta}</p>
                </div>
                <div className="flex items-center gap-1.5 bg-primary/10 rounded-full px-3 py-1.5 shrink-0">
                  <Clock className="h-3 w-3 text-primary" />
                  <span className="text-xs font-medium text-primary">{cluster.day}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-5">
                {cluster.neighborhoods.map((n) => (
                  <span
                    key={n}
                    className="text-xs text-foreground/70 bg-secondary px-2.5 py-1 rounded-full border border-border/50"
                  >
                    {n}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-1.5 text-xs text-muted-foreground pt-4 border-t border-border/50">
                <MapPin className="h-3 w-3 shrink-0 text-primary/50" />
                <span>Raio de entrega: <strong className="text-foreground/70">{cluster.radius}</strong></span>
              </div>
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-10">
          Sua região não está listada?{" "}
          <span className="text-primary underline underline-offset-2 cursor-pointer">
            Entre em contato
          </span>{" "}
          — estamos expandindo nossa operação em São Paulo.
        </p>
      </div>
    </section>
  );
};

export default DeliveryRegions;
