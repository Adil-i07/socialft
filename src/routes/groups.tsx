import { CardGridSkeleton } from "@/components/skeletons";
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Users, Plus, Leaf, UserCheck, LogOut, CheckCircle2, Sprout } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { CommunityMedia } from "@/components/CommunityMedia";
import { CommunityEditor } from "@/components/CommunityEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { fetchGroups, slugify } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/groups")({
  head: () => ({
    meta: [
      { title: "กลุ่มชุมชน — Fā Taek Social" },
      {
        name: "description",
        content: "ค้นหาและเข้าร่วมกลุ่มความสนใจใน Fā Taek Social หรือสร้างกลุ่มใหม่ของคุณเอง",
      },
      { property: "og:title", content: "กลุ่มชุมชน — Fā Taek Social" },
      { property: "og:description", content: "เข้าร่วมหรือสร้างกลุ่มความสนใจของคุณ" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GroupsPage,
});

function GroupsPage() {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");

  const { data: groups = [], isLoading } = useQuery({ queryKey: ["groups"], queryFn: fetchGroups });

  const create = async () => {
    if (!profile) { toast.error("กรุณาเข้าสู่ระบบ"); return; }
    if (name.trim().length < 2) { toast.error("ตั้งชื่อกลุ่มอย่างน้อย 2 ตัวอักษร"); return; }
    const { error } = await supabase.from("groups").insert({
      owner_id: profile.id,
      name: name.trim().slice(0, 100),
      slug: slugify(name),
      description: desc.trim().slice(0, 500) || null,
    });
    if (error) { toast.error(error.message); return; }
    setName("");
    setDesc("");
    toast.success("สร้างกลุ่มแล้ว");
    void qc.invalidateQueries({ queryKey: ["groups"] });
  };

  const toggleJoin = async (groupId: string, joined: boolean) => {
    if (!profile) { toast.error("กรุณาเข้าสู่ระบบ"); return; }
    const res = joined
      ? await supabase
          .from("group_members")
          .delete()
          .eq("group_id", groupId)
          .eq("user_id", profile.id)
      : await supabase.from("group_members").insert({ group_id: groupId, user_id: profile.id });
    if (res.error) { toast.error(res.error.message); return; }
    void qc.invalidateQueries({ queryKey: ["groups"] });
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <h1 className="flex items-center gap-2 brush text-3xl text-primary-deep">
          <Users className="size-7" aria-hidden />
          กลุ่ม
        </h1>

        {profile && (
          <div className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion">
            <h2 className="flex items-center gap-1.5 font-semibold">
              <Plus className="size-4" aria-hidden />
              สร้างกลุ่มใหม่
            </h2>
            <Input
              placeholder="ชื่อกลุ่ม"
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
            />
            <Textarea
              placeholder="คำอธิบายกลุ่ม"
              value={desc}
              maxLength={500}
              onChange={(e) => setDesc(e.target.value)}
            />
            <div className="flex justify-end">
              <Button className="gap-1.5" onClick={() => void create()}>
                <Leaf className="size-4" aria-hidden />
                สร้างกลุ่ม
              </Button>
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {groups.map((g) => {
            const members = (g.members ?? []) as { user_id: string }[];
            const joined = !!profile && members.some((m) => m.user_id === profile.id);
            return (
              <div
                key={g.id}
                className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] card-motion"
              >
                <CommunityMedia
                  table="groups"
                  id={g.id}
                  avatarUrl={g.avatar_url}
                  coverUrl={g.cover_url}
                  emoji="G"
                  isOwner={!!profile && profile.id === g.owner_id}
                  userId={profile?.id}
                  onSaved={() => void qc.invalidateQueries({ queryKey: ["groups"] })}
                />
                <h3 className="text-lg font-bold">{g.name}</h3>
                <p className="text-sm text-muted-foreground">{g.description ?? "—"}</p>
                <div className="mt-3 flex items-center gap-2">
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <UserCheck className="size-3.5" aria-hidden />
                    สมาชิก {members.length} คน
                  </span>
                  <Button
                    className="ml-auto gap-1.5"
                    size="sm"
                    variant={joined ? "secondary" : "default"}
                    onClick={() => void toggleJoin(g.id, joined)}
                  >
                    {joined ? (
                      <>
                        <LogOut className="size-4" aria-hidden />
                        ออกจากกลุ่ม
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="size-4" aria-hidden />
                        เข้าร่วม
                      </>
                    )}
                  </Button>
                </div>
                {!!profile && profile.id === g.owner_id && (
                  <CommunityEditor
                    table="groups"
                    id={g.id}
                    name={g.name}
                    description={g.description}
                    onSaved={() => void qc.invalidateQueries({ queryKey: ["groups"] })}
                  />
                )}
              </div>
            );
          })}
        </div>

        {isLoading && <CardGridSkeleton />}

        {!isLoading && groups.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-10 text-center text-muted-foreground">
            <Sprout className="size-6" aria-hidden />
            ยังไม่มีกลุ่ม สร้างกลุ่มแรกของชุมชนกันเลย
          </div>
        )}
      </div>
    </AppShell>
  );
}
