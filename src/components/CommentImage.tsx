import { MediaCarousel } from "@/components/MediaCarousel";

// [gif:...] คือคอมเมนต์เก่า ยังแสดงได้เหมือนเดิม
const IMG = /\[(?:img|gif):([^\]\s]+)\]|(https:\/\/\S+?\.gif(?:\?\S*)?)(?=\s|$)/i;

/** แยกข้อความกับรูปออกจากเนื้อหาคอมเมนต์ */
export function splitImage(content: string) {
  const m = content.match(IMG);
  return m
    ? { text: content.replace(m[0], "").trim(), image: (m[1] ?? m[2])! }
    : { text: content, image: null };
}

/** แสดงรูปแบบเดียวกับโพสต์และบทความ (กรอบรูป + กดดูเต็มจอ) */
export function CommentImage({ path }: { path: string }) {
  return <MediaCarousel post={{ media_url: path, media_type: "image" }} />;
}
