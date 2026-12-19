import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Profile = {
  id: string;
  email: string;
  username: string;
  display_name: string | null;
  location: string | null;
  social_links: unknown;
  avatar_url: string | null;
  cover_url: string | null;
  bio: string | null;
  website: string | null;
  status?: string | null;
  roles: string;
  created_at: string;
};

type AuthCtx = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({
  session: null,
  profile: null,
  loading: true,
  refreshProfile: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async () => {
    // ensure_profile() จะสร้างโปรไฟล์ใหม่ หรือ "กู้คืน" บัญชีเดิมที่ใช้อีเมลเดียวกัน
    const { data, error } = await supabase.rpc("ensure_profile");
    if (!error && data) setProfile(data as unknown as Profile);
  };

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) setProfile(null);
      else setTimeout(() => void loadProfile(), 0);
    });

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) void loadProfile();
      setLoading(false);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const value: AuthCtx = {
    session,
    profile,
    loading,
    refreshProfile: loadProfile,
    signOut: async () => {
      await supabase.auth.signOut();
      setProfile(null);
      setSession(null);
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
