import { Link } from "react-router-dom";
import { ShoppingCart, Sprout, Menu, X } from "lucide-react";
import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useState } from "react";

const Header = () => {
  const { itemCount } = useCart();
  const { user, role, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isProducer = role === "producer";

  return (
    <header className="sticky top-0 z-50 border-b border-border/30" style={{ background: 'linear-gradient(90deg, #0f1f14, #1b5e20)' }}>
      <div className="container flex h-16 items-center justify-between">
        <Link to={isProducer ? "/producer/dashboard" : "/"} className="flex items-center gap-2">
          <img src={logo} alt="Urban Life" className="h-8 w-auto brightness-0 invert" />
        </Link>

        {/* Desktop nav - centered */}
        <nav className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
          {isProducer ? (
            <>
              <Link to="/producer/dashboard?tab=products" className="nav-hover-link text-sm font-medium text-white transition-colors">
                Meus Produtos
              </Link>
              <Link to="/producer/dashboard?tab=revenue" className="nav-hover-link text-sm font-medium text-white transition-colors">
                Meu Faturamento
              </Link>
              <Link to="/producer/dashboard?tab=region" className="nav-hover-link text-sm font-medium text-white transition-colors">
                Região de Atendimento
              </Link>
            </>
          ) : (
            <>
              <Link to="/#como-funciona" className="nav-hover-link text-sm font-medium text-white transition-colors">
                Como funciona
              </Link>
              <Link to="/products" className="nav-hover-link text-sm font-medium text-white transition-colors">
                Produtores em Destaque
              </Link>
              <Link to="/producers" className="nav-hover-link text-sm font-medium text-white transition-colors">
                Produtores
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {!isProducer && (
            <Link to="/cart" className="relative">
              <Button variant="ghost" size="icon" className="text-white">
                <ShoppingCart className="h-5 w-5" />
                {itemCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
                    {itemCount}
                  </span>
                )}
              </Button>
            </Link>
          )}

          {user ? (
            <div className="hidden md:flex items-center gap-2">
              {role === "admin" && (
                <Link to="/admin">
                  <Button variant="ghost" size="sm" className="text-muted-foreground">
                    Admin
                  </Button>
                </Link>
              )}
              <Button variant="ghost" size="sm" onClick={signOut} className="text-muted-foreground">
                Sair
              </Button>
            </div>
          ) : (
            <Link to="/auth" className="hidden md:block">
              <Button size="sm" className="rounded-full bg-accent text-accent-foreground font-medium px-5 hover:bg-accent/90 gap-2">
                <Sprout className="h-4 w-4" />
                Sou Produtor
              </Button>
            </Link>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-white"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-background p-4 animate-fade-in">
          <nav className="flex flex-col gap-3">
            {isProducer ? (
              <>
                <Link to="/producer/dashboard?tab=products" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-foreground py-2">Meus Produtos</Link>
                <Link to="/producer/dashboard?tab=revenue" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-foreground py-2">Meu Faturamento</Link>
                <Link to="/producer/dashboard?tab=region" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-foreground py-2">Região de Atendimento</Link>
              </>
            ) : (
              <>
                <Link to="/" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-foreground py-2">Início</Link>
                <Link to="/products" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-foreground py-2">Produtores em Destaque</Link>
                <Link to="/producers" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-foreground py-2">Produtores</Link>
                <Link to="/about" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-foreground py-2">Sobre</Link>
              </>
            )}
            {user ? (
              <>
                {role === "admin" && (
                  <Link to="/admin" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-foreground py-2">Painel Admin</Link>
                )}
                <button onClick={() => { signOut(); setMobileOpen(false); }} className="text-sm font-medium text-muted-foreground py-2 text-left">Sair</button>
              </>
            ) : (
              <Link to="/auth" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-foreground py-2 flex items-center gap-2">
                <Sprout className="h-4 w-4" /> Sou Produtor
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;
