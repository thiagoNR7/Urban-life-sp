import carousel1 from "@/assets/carousel-1.jpeg";
import carousel2 from "@/assets/carousel-2.jpeg";
import carousel3 from "@/assets/carousel-3.jpeg";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Leaf } from "lucide-react";
import { useState, useEffect, useCallback } from "react";

const images = [carousel1, carousel2, carousel3];

const HeroSection = () => {
  const [current, setCurrent] = useState(0);

  const next = useCallback(() => setCurrent((c) => (c + 1) % images.length), []);

  useEffect(() => {
    const id = setInterval(next, 5000);
    return () => clearInterval(id);
  }, [next]);

  return (
    <section className="bg-background min-h-[88vh] flex items-center border-b border-border">
      <div className="container py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">

          {/* Text */}
          <div className="max-w-xl order-2 lg:order-1 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-xs font-semibold px-4 py-1.5 rounded-full mb-6">
              <Leaf className="h-3.5 w-3.5" />
              Hortas urbanas de São Paulo
            </div>

            <h1 className="font-display text-4xl md:text-5xl lg:text-[3.25rem] font-bold leading-[1.15] text-foreground mb-6">
              Alimentos frescos,{" "}
              <span className="text-primary">direto da horta</span>{" "}
              para você.
            </h1>

            <p className="text-base text-muted-foreground leading-relaxed mb-10 max-w-md mx-auto lg:mx-0">
              Uma experiência premium de alimentação consciente. Seleção curada da semana, entregue com cuidado e rastreabilidade total.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start">
              <Link to="/products">
                <Button
                  size="lg"
                  className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 font-semibold text-base px-8 rounded-full h-12"
                >
                  Ver seleção da semana <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/#como-funciona">
                <Button
                  variant="default"
                  size="lg"
                  className="gap-2 font-medium text-base rounded-full h-12"
                >
                  Como funciona
                </Button>
              </Link>
            </div>

            {/* Social proof */}
            <div className="mt-10 flex items-center gap-3 justify-center lg:justify-start">
              <div className="flex -space-x-2">
                {["#6B8F4E", "#4E6B3A", "#3A5228", "#5A7A40"].map((color, i) => (
                  <div
                    key={i}
                    className="h-8 w-8 rounded-full border-2 border-background flex items-center justify-center text-xs text-white font-medium"
                    style={{ backgroundColor: color }}
                  >
                    {["A", "M", "C", "R"][i]}
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">500+</strong> clientes em São Paulo
              </p>
            </div>
          </div>

          {/* Carousel */}
          <div className="flex flex-col items-center gap-5 order-1 lg:order-2">
            <div className="relative w-full max-w-sm overflow-hidden rounded-3xl shadow-2xl aspect-[4/5]">
              {images.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt={`Imagem ${i + 1}`}
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                    i === current ? "opacity-100" : "opacity-0"
                  }`}
                />
              ))}
              {/* Overlay gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
              {/* Label */}
              <div className="absolute bottom-4 left-4 bg-background/90 backdrop-blur-sm px-3 py-1.5 rounded-full">
                <p className="text-xs font-medium text-foreground">Seleção fresca da semana</p>
              </div>
            </div>

            {/* Dots */}
            <div className="flex gap-2">
              {images.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  className={`rounded-full transition-all duration-300 ${
                    i === current
                      ? "w-8 h-2.5 bg-primary"
                      : "w-2.5 h-2.5 bg-muted-foreground/25"
                  }`}
                  aria-label={`Imagem ${i + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
