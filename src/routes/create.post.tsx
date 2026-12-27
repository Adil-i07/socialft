import { useRef, useState } from "react";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Pencil } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { Composer, type ComposerHandle } from "@/components/Composer";
import { PdfUpload } from "@/components/PdfUpload";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { fetchGroups, fetchPages } from "@/lib/queries";

export const Route = createFileRoute("/create/post")({
  head: () => ({
    meta: [
      { title: "สร้างโพสต์ใหม่ — Fā Taek Social" },
      { name: "description", content: "เขียนข้อความ แนบภาพหรือวิดีโอ ใส่ HTML embed หรือบันทึกเข้าสารานุกรมเสรี" },
    ],
  }),
  component: CreatePostPage,
});

function CreatePostPage() {
  const { profile, loading } = useAuth();
  const navigate = useNavigate();
  const router = useRouter();
  const composerRef = useRef<ComposerHandle>(null);
  const [status, setStatus] = useState({ busy: false, isWiki: false });

  const { data: pages = [] } = useQuery({ queryKey: ["pages"], queryFn: fetchPages });
  const { data: groups = [] } = useQuery({ queryKey: ["groups"], queryFn: fetchGroups });

  const goBack = () => {
    if (window.history.length > 1) router.history.back();
    else void navigate({ to: "/" });
  };

  if (loading) {
    return (
      <AppShell showFloatingPostButton={false}>
        <Loader2 className="mx-auto size-6 animate-spin text-muted-foreground" aria-label="กำลังโหลด" />
      </AppShell>
    );
  }

  if (!profile) {
    return (
      <AppShell showFloatingPostButton={false}>
        <div className="mx-auto max-w-md space-y-3 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
          <p>เข้าสู่ระบบก่อนจึงจะเขียนโพสต์ได้</p>
          <Button asChild>
            <Link to="/auth">เข้าสู่ระบบ</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const label = status.busy ? "กำลังบันทึก..." : status.isWiki ? "บันทึกบทความ" : "โพสต์เลย";
  const submit = () => composerRef.current?.submit();

  return (
    <AppShell
      showFloatingPostButton={false}
      headerBack={goBack}
      // มือถือ: ปุ่มโพสต์ทรงแคปซูลอยู่แถบบนแทนปุ่มค้นหา/แจ้งเตือน
      headerAction={
        <Button
          className="h-10 rounded-full px-5 shadow-[var(--shadow-card)]"
          disabled={status.busy}
          onClick={submit}
        >
          {status.busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {label}
        </Button>
      }
    >
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          {/* เดสก์ท็อป: ปุ่มย้อนกลับอยู่ในหน้า / มือถือ: อยู่ที่แถบบนแทนปุ่มเมนู */}
          <button
            type="button"
            aria-label="ย้อนกลับ"
            title="ย้อนกลับ"
            onClick={goBack}
            className="press hidden size-10 shrink-0 place-items-center rounded-full hover:bg-secondary md:grid"
          >
            <ArrowLeft className="size-5" />
          </button>
          <h1 className="flex flex-1 items-center gap-2 brush text-2xl text-primary-deep">
            <Pencil className="size-6" aria-hidden />
            สร้างโพสต์ใหม่
          </h1>
          {/* เดสก์ท็อป: ปุ่มโพสต์ตำแหน่งเดียวกับปุ่มโพสต์รีล */}
          <Button className="hidden md:inline-flex" disabled={status.busy} onClick={submit}>
            {status.busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {label}
          </Button>
        </div>

        <p className="text-sm text-muted-foreground">
          เขียนข้อความ แนบภาพ/วิดีโอ ใส่ HTML embed หรือบันทึกเข้าสารานุกรมเสรี
        </p>

        {/* ใช้ Composer ตัวเดิมทั้งหมด (ลอจิกโพสต์/อัปโหลด/สารานุกรมไม่เปลี่ยน) แต่ซ่อนปุ่มท้ายฟอร์ม */}
        <Composer
          ref={composerRef}
          bare
          hideSubmit
          onStatusChange={setStatus}
          onDone={() => void navigate({ to: "/" })}
          targets={{
            pages: pages.map((p) => ({ id: p.id as string, name: p.name as string })),
            groups: groups.map((g) => ({ id: g.id as string, name: g.name as string })),
          }}
        />

        <PdfUpload />
      </div>
    </AppShell>
  );
}
