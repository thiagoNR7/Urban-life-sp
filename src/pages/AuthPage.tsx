import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sprout } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const AuthPage = () => {
  const { user, role, signIn, signUp } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);

  if (user && role === "producer") return <Navigate to="/producer/dashboard" replace />;
  if (user && role === "admin") return <Navigate to="/admin" replace />;
  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (isLogin) {
      const { error } = await signIn(email, password);
      if (error) {
        toast.error(error.message === "Email not confirmed" ? "Email não confirmado. Verifique sua caixa de entrada." : error.message);
      } else {
        toast.success("Bem-vindo de volta! 🌿");
      }
    } else {
      if (!fullName.trim()) {
        toast.error("Informe o nome da sua horta ou produtor");
        setLoading(false);
        return;
      }
      const { error } = await signUp(email, password, fullName, "producer");
      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Cadastro enviado! Verifique seu email para confirmar.");
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center py-16">
        <div className="w-full max-w-md px-6">
          <div className="text-center mb-8">
            <Sprout className="h-10 w-10 text-primary mx-auto mb-4" />
            <h1 className="font-display text-3xl font-bold text-foreground">
              {isLogin ? "Área do Produtor" : "Cadastrar Produtor"}
            </h1>
            <p className="text-sm text-muted-foreground mt-2">
              {isLogin
                ? "Acesse o painel de gestão da sua horta"
                : "Cadastre-se para vender suas cestas na plataforma"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <Label htmlFor="fullName" className="text-foreground">
                  Nome da Horta / Produtor
                </Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex: Horta do Seu João"
                  required={!isLogin}
                  maxLength={100}
                />
              </div>
            )}
            <div>
              <Label htmlFor="email" className="text-foreground">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required
                maxLength={255}
              />
            </div>
            <div>
              <Label htmlFor="password" className="text-foreground">Senha</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={8}
              />
              {isLogin && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!email.trim()) {
                      toast.error("Informe seu email primeiro");
                      return;
                    }
                    const { error } = await supabase.auth.resetPasswordForEmail(email, {
                      redirectTo: `${window.location.origin}/reset-password`,
                    });
                    if (error) {
                      toast.error(error.message);
                    } else {
                      toast.success("Email de redefinição enviado! Verifique sua caixa.");
                    }
                  }}
                  className="text-xs text-primary hover:underline mt-1"
                >
                  Esqueci minha senha
                </button>
              )}
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Processando..." : isLogin ? "Entrar no Painel" : "Criar Conta de Produtor"}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            {isLogin ? "Ainda não é produtor parceiro? " : "Já tem conta? "}
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-primary font-medium hover:underline"
            >
              {isLogin ? "Cadastre-se" : "Fazer login"}
            </button>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AuthPage;
