/**
 * Hàm THUẦN cho trang `/sim/[digits]` (task 26/12/2026): chọn số còn hàng "cùng
 * nét" khi số khách mở đã bán, dựng link danh mục liên quan (đầu số, tầm giá,
 * mệnh) và câu chép sẵn cho Zalo. Không fetch, không đọc DB — page đưa kho vào.
 */

import type { NormalizedSIM } from "@/lib/simUtils";
import { detectSimTags } from "@/lib/simUtils";
import { metasForTags } from "@/lib/simMeta";
import { resolvePriceBand, PRICE_BAND_SLUGS } from "@/lib/simDangSo";
import { isDauSo3Prefix } from "@/lib/simTaxonomy";
import { nguHanhCuaSo, NGU_HANH_LIST } from "@/lib/phongThuy";

/** Số trang /sim/* nhận cho trang "đã có chủ": đúng 10 chữ số, bắt đầu bằng 0. */
export const isValidSimDigits = (digits: string): boolean => /^0\d{9}$/.test(digits || "");

/** Biên độ giá của bậc "cùng đầu số 4 chữ số": ±30% quanh giá cũ. */
export const SIMILAR_PRICE_TOLERANCE = 0.3;

export interface SimilarTarget {
  rawDigits: string;
  /** Giá cũ (VND) nếu biết; null/0 = không biết → bỏ điều kiện giá. */
  price?: number | null;
}

/**
 * Chọn tối đa `limit` số CÒN HÀNG gần số `target` nhất, theo thứ tự ưu tiên:
 *   1. trùng 4 số cuối
 *   2. trùng 3 số cuối
 *   3. cùng đầu số 4 chữ số + giá trong ±30% giá cũ (không biết giá → bỏ giá)
 *   4. cùng dạng/tag chính
 *   5. (lấp chỗ trống) cùng đầu số 3 chữ số
 * Trong mỗi bậc: biết giá → số có giá gần giá cũ nhất trước; không biết → rẻ
 * trước. Không bao giờ trả lại chính số đó, không trả số giá 0, không trùng.
 */
export const pickSimilarSims = (
  target: SimilarTarget,
  pool: NormalizedSIM[],
  limit = 6,
): NormalizedSIM[] => {
  const d = (target.rawDigits || "").replace(/\D/g, "");
  if (!d) return [];
  const oldPrice = target.price && target.price > 0 ? target.price : null;
  const primaryTag = metasForTags(detectSimTags(d))[0]?.label ?? null;

  const candidates = pool.filter((s) => s.price > 0 && s.rawDigits !== d);
  const byCloseness = (a: NormalizedSIM, b: NormalizedSIM) =>
    oldPrice !== null
      ? Math.abs(a.price - oldPrice) - Math.abs(b.price - oldPrice) || a.price - b.price
      : a.price - b.price || (b.beautyScore ?? 0) - (a.beautyScore ?? 0);

  const inPriceWindow = (s: NormalizedSIM) =>
    oldPrice === null ||
    (s.price >= oldPrice * (1 - SIMILAR_PRICE_TOLERANCE) &&
      s.price <= oldPrice * (1 + SIMILAR_PRICE_TOLERANCE));

  const tiers: ((s: NormalizedSIM) => boolean)[] = [
    (s) => s.rawDigits.slice(-4) === d.slice(-4),
    (s) => s.rawDigits.slice(-3) === d.slice(-3),
    (s) => s.rawDigits.slice(0, 4) === d.slice(0, 4) && inPriceWindow(s),
    (s) => primaryTag !== null && s.tags.includes(primaryTag),
    (s) => s.rawDigits.slice(0, 3) === d.slice(0, 3),
  ];

  const picked: NormalizedSIM[] = [];
  const seen = new Set<string>();
  for (const match of tiers) {
    if (picked.length >= limit) break;
    const tier = candidates.filter((s) => !seen.has(s.rawDigits) && match(s)).sort(byCloseness);
    for (const s of tier) {
      if (picked.length >= limit) break;
      seen.add(s.rawDigits);
      picked.push(s);
    }
  }
  return picked;
};

/** Nhãn chữ của 4 dải /sim-gia đang có trang (cùng cách viết các trang khác dùng). */
const BAND_LINK_LABEL: Record<string, string> = {
  "1-3-trieu": "Sim giá 1–3 triệu",
  "3-5-trieu": "Sim giá 3–5 triệu",
  "5-10-trieu": "Sim giá 5–10 triệu",
  "10-50-trieu": "Sim giá 10–50 triệu",
};

export interface CategoryLink {
  href: string;
  label: string;
}

/** Trang /sim-gia/<dải> chứa mức giá này; null khi giá ngoài 4 dải có trang. */
export const priceBandLinkFor = (price: number | null | undefined): CategoryLink | null => {
  if (!price || price <= 0) return null;
  for (const slug of PRICE_BAND_SLUGS) {
    const band = resolvePriceBand(slug);
    if (band && price >= band.min && price <= band.max) {
      return { href: `/sim-gia/${slug}`, label: BAND_LINK_LABEL[slug] ?? `Sim giá ${slug}` };
    }
  }
  return null;
};

/** Trang /sim-dau-so/<3 số> — chỉ đầu số có trang cố định (luôn 200). */
export const dauSoLinkFor = (digits: string): CategoryLink | null => {
  const p3 = (digits || "").slice(0, 3);
  return isDauSo3Prefix(p3) ? { href: `/sim-dau-so/${p3}`, label: `Sim đầu ${p3}` } : null;
};

/** Trang /sim-theo-menh/<hành> theo hành chủ đạo của số. */
export const menhLinkFor = (digits: string): CategoryLink | null => {
  const clean = (digits || "").replace(/\D/g, "");
  if (!clean) return null;
  const hanh = nguHanhCuaSo(clean).chinh;
  const item = NGU_HANH_LIST.find((x) => x.hanh === hanh);
  return item ? { href: `/sim-theo-menh/${item.slug}`, label: `SIM mệnh ${item.hanh}` } : null;
};

/** Dòng nhỏ dưới H1: "<nhà mạng> · <tag chính> · Hành <hành>", bỏ trường thiếu. */
export const simSubline = (parts: {
  carrier?: string | null;
  primaryTag?: string | null;
  hanh?: string | null;
}): string =>
  [parts.carrier, parts.primaryTag, parts.hanh ? `Hành ${parts.hanh}` : null]
    .map((x) => (x ?? "").trim())
    .filter((x) => x && x !== "Hành")
    .join(" · ");

/** Câu chép sẵn cho nút "Giữ số". */
export const holdSimMessage = (formatted: string, priceLabel: string): string =>
  `Em muốn giữ số ${formatted} – ${priceLabel}`;

/** Câu chép sẵn cho nút "Tìm số giống" trên trang số đã bán. */
export const similarSimMessage = (formatted: string): string =>
  `Em muốn tìm số giống ${formatted}`;
