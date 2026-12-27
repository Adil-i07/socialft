/** วางแค่ลิงก์ก็ได้: แปลงเป็น iframe ของบริการที่อนุญาต · ถ้าเป็นโค้ด HTML อยู่แล้วคืนค่าเดิม */
export function toEmbed(input: string): string {
  const text = input.trim();
  if (!/^https:\/\/\S+$/.test(text)) return text;
  const frame = (src: string, height = 315) =>
    `<iframe src="${src.replace(/"/g, "%22")}" width="100%" height="${height}" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  const yt = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})/.exec(text);
  if (yt) return frame(`https://www.youtube.com/embed/${yt[1]}`);
  const vimeo = /vimeo\.com\/(\d+)/.exec(text);
  if (vimeo) return frame(`https://player.vimeo.com/video/${vimeo[1]}`);
  const spotify = /open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist|episode|show)\/(\w+)/.exec(text);
  if (spotify) return frame(`https://open.spotify.com/embed/${spotify[1]}/${spotify[2]}`, 152);
  const google = /^(https:\/\/(?:docs|drive)\.google\.com\/.+?\/d\/[\w-]+)/.exec(text);
  if (google) return frame(`${google[1]}/preview`, 480);
  return `<p><a href="${text.replace(/"/g, "%22")}">${text.replace(/</g, "&lt;")}</a></p>`;
}
