import { Sprout, Truck, Home } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const steps = [
  { step: 1, icon: Sprout, title: "Escolha sua cesta", desc: "Selecione o tamanho ideal para o seu consumo semanal. Seleção curada de alimentos frescos de hortas urbanas." },
  { step: 2, icon: Truck, title: "Agendamos sua entrega", desc: "Entrega programada por região. Sem surpresas — você sabe exatamente quando vai chegar." },
  { step: 3, icon: Home, title: "Receba em casa", desc: "Embalagem kraft premium, organizada e minimalista. Fresco, rastreável e pronto para a semana." },
];

const HowItWorks = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="como-funciona" ref={sectionRef} className="bg-card border-y border-border">
      <div className="container py-20">
        <h2
          className={`font-display text-3xl font-bold text-foreground mb-4 text-center transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
        >
          Como funciona
        </h2>
        <p
          className={`text-muted-foreground text-center mb-14 max-w-xl mx-auto transition-all duration-700 delay-100 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
        >
          Do campo urbano à sua mesa — experiência premium de conveniência e alimentos frescos.
        </p>

        {/* Icons row */}
        <div className="grid grid-cols-3 gap-10 mb-8 max-w-md mx-auto">
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <div
                key={`icon-${i}`}
                className={`flex justify-center transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
                style={{ transitionDelay: `${200 + i * 150}ms` }}
              >
                <Icon className="h-10 w-10 text-primary" strokeWidth={1.5} />
              </div>
            );
          })}
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((item, i) => (
            <div
              key={item.step}
              className={`bg-background rounded-2xl p-8 text-center border border-border/50 transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
              style={{ transitionDelay: `${500 + i * 200}ms` }}
            >
              <div className="flex justify-center mb-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-white font-bold text-lg">
                  {item.step}
                </span>
              </div>
              <h3 className="font-display text-lg font-bold text-foreground mb-3">{item.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
