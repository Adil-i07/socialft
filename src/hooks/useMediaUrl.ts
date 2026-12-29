import { useEffect, useState } from "react";
import { resolveMediaUrl } from "@/lib/media";

/** แปลง path ในคลังสื่อ (หรือ URL เดิม) ให้เป็นลิงก์ที่แสดงผลได้ */
export function useMediaUrl(value: string | null | undefined) {
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  // undefined = กำลังขอลิงก์ · null = ขอไม่สำเร็จ

  useEffect(() => {
    let alive = true;
    setUrl(undefined);
    void resolveMediaUrl(value ?? null).then((u) => {
      if (alive) setUrl(u);
    });
    return () => {
      alive = false;
    };
  }, [value]);

  return value ? url : null;
}
