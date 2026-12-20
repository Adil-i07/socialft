/**
 * ภาษาข้อความของ Fā Taek: แปลงข้อความธรรมดา -> HTML ที่ปลอดภัย
 *  - mode "ft": ไวยากรณ์แบบ Discord + ส่วนเสริม (เส้นใต้ ซ่อนข้อความ ยกกำลัง ฯลฯ)
 *  - mode "md": Markdown มาตรฐานแบบย่อ (.md)
 * ข้อความทั้งหมดถูก escape ก่อน (ไม่รับ HTML ดิบ) และสร้างเฉพาะแท็กในรายการด้านล่างเท่านั้น:
 *  p br h1 h2 h3 strong em u s code pre blockquote ul ol li a sup sub span hr
 */

export type MarkupMode = "ft" | "md";

const PH_OPEN = "\uE000";
const PH_CLOSE = "\uE001";

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** อนุญาตเฉพาะ http(s) และ mailto; ไม่มี scheme จะเติม https:// ให้ */
function safeUrl(raw: string): string | null {
  const u = raw.trim();
  if (!u || /[\u0000-\u0020\u007f]/.test(u)) return null;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(u);
  if (scheme) {
    const sc = scheme[1]?.toLowerCase();
    if (!sc) return null;
    return sc === "http" || sc === "https" || sc === "mailto" ? u : null;
  }
  return `https://${u.replace(/^\/+/, "")}`;
}

const SPAN = String.raw`(\S(?:.*?\S)?)`; // เนื้อหาที่ไม่ขึ้นต้น/ลงท้ายด้วยช่องว่าง

function inline(src: string, mode: MarkupMode, store: string[]): string {
  let s = src;
  const stash = (html: string) => {
    store.push(html);
    return `${PH_OPEN}${store.length - 1}${PH_CLOSE}`;
  };

  // 1) โค้ดในบรรทัด (ห้ามจัดรูปแบบข้างใน)
  s = s.replace(/`([^`\n]+)`/g, (_m, c: string) =>
    stash(`<code class="ft-code" title="กดเพื่อคัดลอก">${c}</code>`),
  );

  // 2) ลิงก์
  const link = (whole: string, text: string, url: string) => {
    const href = safeUrl(url);
    if (!href) return whole;
    return stash(
      `<a href="${href}" target="_blank" rel="noopener noreferrer nofollow">${inline(text, mode, store)}</a>`,
    );
  };
  if (mode === "ft") {
    // (ข้อความ)[url]
    s = s.replace(/\(([^()\n]+)\)\[([^\[\]\n]+)\]/g, (m, t: string, u: string) => link(m, t, u));
  }
  // [ข้อความ](url) ใช้ได้ทั้งสองโหมด
  s = s.replace(/\[([^\[\]\n]+)\]\(([^()\n]+)\)/g, (m, t: string, u: string) => link(m, t, u));

  // 3) ซ่อนข้อความ ||x|| (เฉพาะ ft)
  if (mode === "ft") {
    s = s.replace(
      /\|\|(\S(?:.*?\S)?)\|\|/g,
      '<span class="ft-spoiler" role="button" tabindex="0" title="กดเพื่อแสดง">$1</span>',
    );
  }

  // 4) ตัวหนา / เส้นใต้ / ขีดฆ่า / เอียง
  s = s.replace(new RegExp(String.raw`\*\*\*${SPAN}\*\*\*`, "g"), "<strong><em>$1</em></strong>");
  s = s.replace(new RegExp(String.raw`\*\*${SPAN}\*\*`, "g"), "<strong>$1</strong>");
  s = s.replace(new RegExp(`__${SPAN}__`, "g"), mode === "ft" ? "<u>$1</u>" : "<strong>$1</strong>");
  s = s.replace(new RegExp(`~~${SPAN}~~`, "g"), "<s>$1</s>");
  s = s.replace(new RegExp(String.raw`\*${SPAN}\*`, "g"), "<em>$1</em>");

  if (mode === "ft") {
    // 5) ยกกำลัง / ตัวห้อย  ^x^  ^{x y}  _x_  _{x y}
    s = s.replace(/\^\{([^{}\n]+)\}/g, "<sup>$1</sup>");
    s = s.replace(/_\{([^{}\n]+)\}/g, "<sub>$1</sub>");
    s = s.replace(/\^([^\s^]+)\^/g, "<sup>$1</sup>");
    s = s.replace(/(^|[^A-Za-z0-9_])_([^\s_]+)_(?![A-Za-z0-9_])/g, "$1<sub>$2</sub>");
  } else {
    // .md: _x_ = เอียง
    s = s.replace(/(^|[^A-Za-z0-9_])_(\S(?:.*?\S)?)_(?![A-Za-z0-9_])/g, "$1<em>$2</em>");
  }
  return s;
}

function expand(s: string, store: string[]): string {
  const re = new RegExp(`${PH_OPEN}(\\d+)${PH_CLOSE}`, "g");
  let out = s;
  for (let i = 0; i < 12 && re.test(out); i++) {
    re.lastIndex = 0;
    out = out.replace(re, (_m, n: string) => store[Number(n)] ?? "");
    re.lastIndex = 0;
  }
  return out;
}

export function renderMarkup(source: string, mode: MarkupMode = "ft"): string {
  const text = escapeHtml(source.replace(/\r\n?/g, "\n").replace(/[\uE000\uE001]/g, ""));
  const lines = text.split("\n");
  const lineAt = (index: number): string => lines[index] ?? "";
  const store: string[] = [];
  const out: string[] = [];
  const inl = (t: string) => inline(t, mode, store);

  const reHeading = mode === "md" ? /^ {0,3}(#{1,6})\s+(.+)$/ : /^(#{1,3})\s+(.+)$/;
  const reSub = /^-#\s+(.+)$/;
  const reHr = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
  const reQuote = /^&gt;\s?(.*)$/;
  const reUl = /^\s*[-*+]\s+(.+)$/;
  const reOl = /^\s*\d{1,9}[.)]\s+(.+)$/;

  const isBlockStart = (l: string) =>
    /^```/.test(l) ||
    reHeading.test(l) ||
    (mode === "ft" && reSub.test(l)) ||
    reHr.test(l) ||
    reQuote.test(l) ||
    reUl.test(l) ||
    reOl.test(l);

  let i = 0;
  while (i < lines.length) {
    const line = lineAt(i);
    if (/^\s*$/.test(line)) {
      i++;
      continue;
    }

    if (/^```/.test(line)) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lineAt(i))) buf.push(lineAt(i++));
      i++;
      out.push(`<pre class="ft-pre"><code>${buf.join("\n")}</code></pre>`);
      continue;
    }

    let m = reHeading.exec(line);
    if (m) {
      const hashes = m[1] ?? "#";
      const heading = m[2] ?? "";
      const lv = Math.min(hashes.length, 3);
      out.push(`<h${lv}>${inl(heading.trim())}</h${lv}>`);
      i++;
      continue;
    }

    if (mode === "ft" && (m = reSub.exec(line))) {
      out.push(`<p class="ft-subtext">${inl((m[1] ?? "").trim())}</p>`);
      i++;
      continue;
    }

    if (reHr.test(line)) {
      out.push("<hr />");
      i++;
      continue;
    }

    if (reQuote.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && (m = reQuote.exec(lineAt(i)))) {
        buf.push(inl(m[1] ?? ""));
        i++;
      }
      out.push(`<blockquote>${buf.join("<br />")}</blockquote>`);
      continue;
    }

    if (reUl.test(line) || reOl.test(line)) {
      const ordered = !reUl.test(line);
      const re = ordered ? reOl : reUl;
      const items: string[] = [];
      while (i < lines.length && (m = re.exec(lineAt(i)))) {
        items.push(`<li>${inl(m[1] ?? "")}</li>`);
        i++;
      }
      out.push(ordered ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`);
      continue;
    }

    const buf: string[] = [];
    while (i < lines.length && !/^\s*$/.test(lineAt(i)) && (buf.length === 0 || !isBlockStart(lineAt(i)))) {
      buf.push(inl(lineAt(i)));
      i++;
    }
    out.push(`<p>${buf.join("<br />")}</p>`);
  }

  return expand(out.join(""), store);
}
