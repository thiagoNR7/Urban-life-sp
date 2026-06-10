import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";

type AppRole = "user" | "producer" | "admin";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  role: AppRole | null;
  signUp: (email: string, password: string, fullName: string, role?: AppRole) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<AppRole | null>(null);

  useEffect(() => {
    let mounted = true;

    const resolveSession = async (activeSession: Session | null) => {
      setSession(activeSession);
      setUser(activeSession?.user ?? null);

      if (activeSession?.user) {
        // Role is stored in user_metadata at signup (options.data.role).
        // For producers we also verify against the producers table so the
        // role reflects actual DB state rather than self-declared metadata.
        const appRole = (activeSession.user.app_metadata?.role as AppRole) ?? null;

        if (appRole === "admin") {
          if (mounted) setRole("admin");
        } else {
          // Role de produtor é verificado exclusivamente pelo banco (tabela producers).
          // user_metadata não é fonte confiável — pode ser editado pelo próprio usuário.
          const { data: producerRow } = await supabase
            .from("producers")
            .select("id")
            .eq("user_id", activeSession.user.id)
            .maybeSingle();

          if (!mounted) return;
          setRole(producerRow ? "producer" : "user");
        }
      } else {
        setRole(null);
      }

      if (mounted) setLoading(false);
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) resolveSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (mounted) resolveSession(session);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, fullName: string, role: AppRole = "user") => {
    const safeRole: AppRole = role === "admin" ? "user" : role;
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, role: safeRole },
        emailRedirectTo: window.location.origin,
      },
    });
    return { error: error as Error | null };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, user, loading, role, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
