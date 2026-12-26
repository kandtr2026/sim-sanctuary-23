/**
 * Tách `content_html` của bài tin tức (bài DB, /tin-tuc/[slug]) làm 2 phần để
 * chèn khối "Chọn số đẹp MobiFone" GIỮA bài, không sửa nội dung trong DB
 * (task 27/12/2026 mục 1).
 *
 * Điểm cắt: ngay SAU thẻ đóng `</h2>` thứ 2 ở cấp ngoài cùng; bài có < 2 h2 thì
 * ngay sau `</p>` thứ 3 ở cấp ngoài cùng. Chỉ đếm thẻ ở cấp ngoài cùng (độ sâu 0)
 * để không bao giờ cắt ngang một `<blockquote>`, `<div>`, `<table>`… — cắt trong
 * thẻ đang mở sẽ làm vỡ cấu trúc HTML của cả hai nửa.
 *
 * Không có điểm cắt hợp lệ (hoặc điểm cắt rơi đúng cuối bài) → `null`: trang
 * render nguyên bài như cũ, không chèn khối giữa bài.
 */

// Thẻ rỗng (không có thẻ đóng) — không làm tăng độ sâu.
const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr",
]);

const TAG_RE = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*?(\/?)>/g;

/** Vị trí ngay sau thẻ đóng thứ `nth` của `tag` ở cấp ngoài cùng; không có → -1. */
const indexAfterTopLevelClose = (html: string, tag: string, nth: number): number => {
  let depth = 0;
  let seen = 0;
  TAG_RE.lastIndex = 0;
  for (let m = TAG_RE.exec(html); m; m = TAG_RE.exec(html)) {
    const name = m[2]?.toLowerCase();
    if (!name) continue; // comment
    const closing = m[1] === "/";
    const selfClosing = m[3] === "/";
    if (VOID_TAGS.has(name) || (selfClosing && !closing)) continue;
    if (!closing) {
      depth++;
      continue;
    }
    depth = Math.max(0, depth - 1);
    if (depth === 0 && name === tag) {
      seen++;
      if (seen === nth) return m.index + m[0].length;
    }
  }
  return -1;
};

export function splitAfterSecondH2(html: string): [string, string] | null {
  if (!html) return null;
  let at = indexAfterTopLevelClose(html, "h2", 2);
  if (at < 0) at = indexAfterTopLevelClose(html, "p", 3);
  if (at < 0) return null;
  const before = html.slice(0, at);
  const after = html.slice(at);
  if (!after.trim()) return null;
  return [before, after];
}

/** Số trong link thẻ của khối giữa bài: "/sim/0778789997" → "0778789997"; khác → null. */
export const simDigitsFromHref = (href: string | null): string | null => {
  const m = /^\/sim\/(0\d{9})\/?$/.exec(href ?? "");
  return m ? m[1] : null;
};
