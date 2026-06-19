import { Link } from "react-router-dom";
import logo from "@/assets/logo.png";

const Footer = () => (
  <footer
    className="border-t border-white/10 mt-auto"
    style={{ background: "linear-gradient(135deg, #0f1a0c, #1a3a14)" }}
  >
    <div className="container py-14">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

        {/* Brand */}
        <div className="md:col-span-1">
          <div className="flex items-center gap-2 mb-4">
            <img
              src={logo}
              alt="Urban Life"
              className="h-7 w-auto brightness-0 invert"
            />
            <span className="font-display text-lg font-bold text-white">Urban Life</span>
          </div>
          <p className="text-sm text-white/50 leading-relaxed">
            Infraestrutura premium de alimentação consciente — conectando hortas urbanas de São Paulo a quem valoriza qualidade e rastreabilidade.
          </p>
        </div>

        {/* Navegação */}
        <div>
          <h4 className="font-display font-semibold text-white/80 text-xs tracking-widest uppercase mb-5">
            Navegação
          </h4>
          <nav className="flex flex-col gap-3">
            <Link to="/products" className="text-sm text-white/50 hover:text-white/90 transition-colors">
              Cestas da semana
            </Link>
            <Link to="/producers" className="text-sm text-white/50 hover:text-white/90 transition-colors">
              Produtores parceiros
            </Link>
            <Link to="/about" className="text-sm text-white/50 hover:text-white/90 transition-colors">
              Sobre a Urban Life
            </Link>
            <Link to="/terms" className="text-sm text-white/50 hover:text-white/90 transition-colors">
              Termos de Uso
            </Link>
            <Link to="/privacy" className="text-sm text-white/50 hover:text-white/90 transition-colors">
              Privacidade
            </Link>
          </nav>
        </div>

        {/* Entrega */}
        <div>
          <h4 className="font-display font-semibold text-white/80 text-xs tracking-widest uppercase mb-5">
            Entrega programada
          </h4>
          <div className="flex flex-col gap-3 text-sm text-white/50">
            <p>
              📍 Zona Norte{" "}
              <span className="text-white/75">→ quarta-feira</span>
            </p>
            <p>
              📍 Centro Expandido{" "}
              <span className="text-white/75">→ quinta-feira</span>
            </p>
            <p>
              📍 Zona Oeste{" "}
              <span className="text-white/75">→ terça-feira</span>
            </p>
            <p>
              📍 Zona Sul{" "}
              <span className="text-white/75">→ sexta-feira</span>
            </p>
          </div>
        </div>

        {/* Propósito */}
        <div>
          <h4 className="font-display font-semibold text-white/80 text-xs tracking-widest uppercase mb-5">
            Nossa missão
          </h4>
          <p className="text-sm text-white/50 leading-relaxed">
            Conectamos você ao produtor com transparência total: 70% do valor vai direto para quem cultiva. Rastreabilidade e alimentos frescos de hortas urbanas, com uma plataforma que cuida de tudo.
          </p>
          <div className="mt-4 flex flex-col gap-1.5">
            <span className="text-xs text-white/35">🌱 Colhido hoje</span>
            <span className="text-xs text-white/35">📦 Embalagem kraft premium</span>
            <span className="text-xs text-white/35">🔗 QR code da horta parceira</span>
          </div>
        </div>
      </div>

      <div className="mt-10 pt-6 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-xs text-white/30">
          &copy; 2026 Urban Life — Alimentação com propósito em São Paulo.
        </p>
        <p className="text-xs text-white/20">
          Logística consciente · Rastreabilidade total · Impacto direto
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;
