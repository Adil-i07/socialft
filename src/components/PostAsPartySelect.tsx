import { useQuery } from "@tanstack/react-query";
import { Vote } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { fetchMyEctParties } from "@/lib/queries";

type Props = {
  /** id ของ ect_parties ที่เลือก หรือ null = โพสต์ในชื่อตัวเอง */
  value: string | null;
  onChange: (partyId: string | null) => void;
};

/** ตัวเลือก "โพสต์ในนามเพจพรรค" ใส่ในฟอร์มเขียนโพสต์ (ซ่อนเองถ้าไม่มีเพจพรรค) */
export function PostAsPartySelect({ value, onChange }: Props) {
  const { profile } = useAuth();
  const { data: parties = [] } = useQuery({
    queryKey: ["my-ect-parties", profile?.id],
    queryFn: () => fetchMyEctParties(profile!.id),
    enabled: !!profile,
  });

  if (!profile || parties.length === 0) return null;

  return (
    <label className="flex items-center gap-2 text-sm">
      <Vote className="size-4 shrink-0" aria-hidden />
      <span className="shrink-0">โพสต์ในนาม</span>
      <select
        className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
      >
        <option value="">ตัวฉันเอง</option>
        {parties.map((p) => (
          <option key={p.id} value={p.id}>
            เพจพรรค {p.name}
          </option>
        ))}
      </select>
    </label>
  );
}
