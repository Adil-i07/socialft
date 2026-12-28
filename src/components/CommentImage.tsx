import { ImageZoom } from "@/components/ImageZoom";
import { MediaView } from "@/components/MediaView";

// [gif:...] คือคอมเมนต์เก่า ยังแสดงได้เหมือนเดิม
const IMG = /\[(?:img|gif):([^\]\s]+)\]|(https:\/\/\S+?\.gif(?:\?\S*)?)(?=\s|$)/i;

/** แยกข้อความกับรูปออกจากเนื้อหาคอมเมนต์ */
export function splitImage(content: string) {
  const m = content.match(IMG);
  return m
    ? { text: content.replace(m[0], "").trim(), image: (m[1] ?? m[2])! }
    : { text: content, image: null };
}

/** รูปเล็กเอียงแบบเดียวกับโพสต์และบทความ กดดูเต็มได้ */
export function CommentImage({ path }: { path: string }) {
  return (
    <ImageZoom>
      <MediaView value={path} type="image" alt="รูปในความคิดเห็น" />
    </ImageZoom>
  );
}
