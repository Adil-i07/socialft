import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { z } from "zod";
import { Leaf, Search, Mail, CheckCircle2, RotateCw, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/hooks/useAuth";
import { consumeLoginHint } from "@/lib/accounts";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "เข้าสู่ระบบ — Fā Taek Social" },
      {
        name: "description",
        content: "เข้าสู่ระบบ Fā Taek Social ด้วย Google หรือรหัส OTP ที่ส่งไปยัง Gmail ของคุณ",
      },
      { property: "og:title", content: "เข้าสู่ระบบ — Fā Taek Social" },
      { property: "og:description", content: "ล็อกอินด้วย Google หรือ OTP ทางอีเมล" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const emailSchema = z.string().trim().email("อีเมลไม่ถูกต้อง").max(255);

function AuthPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hintName, setHintName] = useState<string | null>(null);

  // มาจาก "สลับบัญชี" ที่เซสชันหมดอายุ: กรอกอีเมลรอไว้ให้
  useEffect(() => {
    const hint = consumeLoginHint();
    if (!hint) return;
    if (hint.email) setEmail(hint.email);
    setHintName(hint.username);
  }, []);

  useEffect(() => {
    if (session) void navigate({ to: "/", replace: true });
  }, [session, navigate]);

  const sendCode = async () => {
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "อีเมลไม่ถูกต้อง"); return; }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: parsed.data,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setSent(true);
    toast.success("ส่งรหัส/ลิงก์ยืนยันไปที่อีเมลแล้ว");
  };

  const verify = async () => {
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "อีเมลไม่ถูกต้อง"); return; }
    if (code.trim().length < 6) { toast.error("กรอกรหัส 6 หลัก"); return; }
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({
      email: parsed.data,
      token: code.trim(),
      type: "email",
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("ยินดีต้อนรับกลับมา");
    void navigate({ to: "/", replace: true });
  };

  const google = async () => {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    setBusy(false);
    if (result.error) { toast.error("เข้าสู่ระบบด้วย Google ไม่สำเร็จ ลองใช้อีเมลแทนได้ครับ"); return; }
    if (result.redirected) return;
    toast.success("ยินดีต้อนรับ");
    void navigate({ to: "/", replace: true });
  };

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="w-full max-w-md space-y-4 rounded-3xl border border-border bg-card p-7 shadow-[var(--shadow-lift)]">
        <div className="text-center">
          <Leaf className="mx-auto size-10 text-primary" aria-hidden />
          <h1 className="brush text-3xl text-primary-deep">Fā Taek Social</h1>
          <p className="text-sm text-muted-foreground">
            เข้าสู่ระบบด้วยอีเมลเดิมของคุณเพื่อกู้คืนบัญชีอัตโนมัติ
          </p>
          {hintName && (
            <p className="mt-1 text-xs text-primary-deep">เข้าสู่ระบบอีกครั้งสำหรับ @{hintName}</p>
          )}
        </div>

        <Button className="w-full gap-2" variant="secondary" onClick={() => void google()}>
          <Search className="size-4" aria-hidden />
          เข้าสู่ระบบด้วย Google
        </Button>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" /> หรือใช้อีเมล <div className="h-px flex-1 bg-border" />
        </div>

        <Input
          type="email"
          placeholder="your@gmail.com"
          value={email}
          maxLength={255}
          onChange={(e) => setEmail(e.target.value)}
        />

        {!sent ? (
          <Button className="w-full gap-2" disabled={busy} onClick={() => void sendCode()}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Mail className="size-4" aria-hidden />}
            {busy ? "กำลังส่ง..." : "ส่งรหัส OTP / Magic Link"}
          </Button>
        ) : (
          <div className="space-y-2">
            <Input
              inputMode="numeric"
              placeholder="กรอกรหัส 6 หลักจากอีเมล"
              value={code}
              maxLength={8}
              onChange={(e) => setCode(e.target.value)}
            />
            <Button className="w-full gap-2" disabled={busy} onClick={() => void verify()}>
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <CheckCircle2 className="size-4" aria-hidden />}
              {busy ? "กำลังตรวจสอบ..." : "ยืนยันรหัส"}
            </Button>
            <button
              type="button"
              className="flex w-full items-center justify-center gap-1 text-xs text-muted-foreground hover:underline"
              onClick={() => void sendCode()}
            >
              <RotateCw className="size-3" aria-hidden />
              ส่งรหัสอีกครั้ง
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
