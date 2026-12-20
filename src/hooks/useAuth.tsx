import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { clearToken, rememberProfile, rememberSession } from "@/lib/accounts";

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
    if (!error && data) {
      const p = data as unknown as Profile;
      setProfile(p);
      rememberProfile(p); // เก็บชื่อ/รูปไว้แสดงในรายการสลับบัญชี
    }
  };

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) setProfile(null);
      else {
        rememberSession(next);
        // สลับไปบัญชีอื่น: ล้างโปรไฟล์ของบัญชีเดิมทันที กันข้อมูลเก่าค้างระหว่างโหลด
        setProfile((p) => (p && p.id !== next.user.id ? null : p));
        setTimeout(() => void loadProfile(), 0);
      }
    });

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) {
        rememberSession(data.session);
        void loadProfile();
      }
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
      const id = session?.user.id;
      await supabase.auth.signOut();
      if (id) clearToken(id); // ออกจากระบบแล้ว token เดิมใช้ไม่ได้ (ลบออก คงชื่อไว้ให้กดเข้าสู่ระบบใหม่)
      setProfile(null);
      setSession(null);
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
