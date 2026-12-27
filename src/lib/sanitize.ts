/**
 * ระบบทำความสะอาด HTML สองชั้น
 * 1) sanitizeInput() — ใช้ตอนบันทึกโพสต์ (ฝั่ง browser, DOMPurify + allowlist)
 * 2) sanitizeForRender() — ตัวกรองสำรองที่ทำงานได้ทั้ง server/client ตอนแสดงผล
 */

const ALLOWED_IFRAME_HOSTS = [
  "www.youtube.com",
  "youtube.com",
  "www.youtube-nocookie.com",
  "player.vimeo.com",
  "www.google.com",
  "maps.google.com",
  "www.openstreetmap.org",
  "open.spotify.com",
  "w.soundcloud.com",
  "docs.google.com",
  "drive.google.com",
];

export function isAllowedEmbedSrc(src: string): boolean {
  try {
    const url = new URL(src, "https://example.com");
    if (url.protocol !== "https:") return false;
    return ALLOWED_IFRAME_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}

/** ทำความสะอาด HTML ก่อนบันทึกลงฐานข้อมูล (เรียกจากฝั่ง browser เท่านั้น) */
export async function sanitizeInput(html: string): Promise<string> {
  if (typeof window === "undefined") return sanitizeForRender(html);
  const { default: DOMPurify } = await import("dompurify");

  const purify = DOMPurify;
  const clean = purify.sanitize(html, {
    ALLOWED_TAGS: [
      "p", "br", "b", "strong", "i", "em", "u", "s", "a", "h1", "h2", "h3", "h4",
      "ul", "ol", "li", "blockquote", "pre", "code", "hr", "span", "div", "sup", "sub",
      "img", "figure", "figcaption", "video", "source", "audio", "iframe",
      "table", "thead", "tbody", "tr", "td", "th", "caption",
    ],
    ALLOWED_ATTR: [
      "href", "target", "rel", "src", "alt", "title", "width", "height",
      "allow", "allowfullscreen", "frameborder", "loading", "controls",
      "poster", "type", "colspan", "rowspan", "class", "tabindex", "role",
    ],
    ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|tel:|#|\/)/i,
    FORBID_TAGS: ["script", "style", "form", "input", "button", "object", "embed", "link", "meta"],
    FORBID_ATTR: ["style", "onerror", "onload", "onclick"],
  });

  // ตรวจ iframe ให้เหลือเฉพาะโดเมนที่อนุญาต
  const doc = new DOMParser().parseFromString(`<body>${clean}</body>`, "text/html");
  doc.querySelectorAll("iframe").forEach((frame) => {
    const src = frame.getAttribute("src") ?? "";
    if (!isAllowedEmbedSrc(src)) frame.remove();
    else {
      frame.setAttribute("loading", "lazy");
      frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    }
  });
  doc.querySelectorAll("a[href]").forEach((a) => {
    a.setAttribute("rel", "noopener noreferrer nofollow");
    a.setAttribute("target", "_blank");
  });
  return doc.body.innerHTML;
}

/** ตัวกรองสำรอง ทำงานได้บน server (ไม่มี DOM) */
export function sanitizeForRender(html: string): string {
  if (!html) return "";
  return html
    .replace(/<\s*(script|style|object|embed|form|link|meta)\b[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|style|object|embed|form|link|meta)\b[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, "")
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"');
}

/** ตัดเอาเฉพาะข้อความล้วนจาก HTML (ใช้ทำ excerpt / ไฟล์ TXT) */
export function htmlToText(html: string): string {
  return sanitizeForRender(html)
    .replace(/<\/(p|div|h1|h2|h3|h4|li|blockquote|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** แปลง HTML เป็น Markdown แบบเบา ๆ สำหรับปุ่มดาวน์โหลด */
export function htmlToMarkdown(html: string): string {
  let md = sanitizeForRender(html);
  md = md
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "\n# $1\n")
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "\n## $1\n")
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n### $1\n")
    .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**")
    .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, "_$2_")
    .replace(/<s[^>]*>([\s\S]*?)<\/s>/gi, "~~$1~~")
    .replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, "[$2]($1)")
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, "\n> $1\n")
    .replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, "\n```\n$1\n```\n")
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, "`$1`")
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "- $1\n")
    .replace(/<img[^>]*src="([^"]*)"[^>]*>/gi, "\n![]($1)\n")
    .replace(/<\/(p|div)>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n");
  return htmlToText(md);
}
