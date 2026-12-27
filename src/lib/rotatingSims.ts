import type { NormalizedSIM } from "@/lib/simUtils";
import { diemTongHop } from "@/lib/phongThuy";

/**
 * Chọn số cho khối "Chọn số đẹp MobiFone" giữa bài (task 27/12/2026 vòng 2 mục 1).
 *
 * Trước: cả 10 bài dùng `getCategorySnapshotMix({}, 4)` (sắp xếp cố định) nên mọi
 * bài hiện CÙNG 4 số. Nay mỗi bài một bộ, đổi theo giờ: seed = slug bài + khung
 * giờ hiện tại; trộn có seed (deterministic) nên trong cùng 1 giờ, mọi lần dựng
 * lại ISR của 1 bài vẫn ra đúng 1 bộ số — trang vẫn tĩnh/cache như cũ.
 *
 * File thuần (không fetch, không next/server) — test được, chạy được ở server.
 */

/** Khung giờ hiện tại (số giờ kể từ epoch) — phần thời gian của seed. */
export const hourSlot = (now: number = Date.now()): number => Math.floor(now / 3_600_000);

/** Seed của khối giữa bài: slug + khung giờ → mỗi bài khác nhau, đổi mỗi giờ. */
export const articleMidSeed = (slug: string, now: number = Date.now()): string => `${slug}:${hourSlot(now)}`;

/** Băm chuỗi → uint32 (FNV-1a 32 bit). */
export function hashSeed(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** PRNG mulberry32: cùng seed → cùng dãy số trong [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Lấy `n` phần tử từ `pool` theo thứ tự trộn có seed (Fisher–Yates từng bước,
 * dừng ngay khi đủ — không trộn cả kho 49k số).
 *
 * - Deterministic: cùng `pool` (cùng thứ tự) + cùng `seed` → cùng kết quả.
 * - Không trùng: mỗi phần tử tối đa 1 lần; nếu có `keyOf` thì cũng không có 2
 *   phần tử cùng khoá (khối giữa bài dùng đuôi 3 số).
 * - Không đổi `pool` (làm trên bản sao chỉ số).
 * - Pool không đủ phần tử khác khoá → trả ít hơn `n`.
 */
export function pickRotatingSims<T>(
  pool: readonly T[],
  seed: string,
  n: number,
  keyOf?: (item: T) => string,
): T[] {
  const want = Math.max(0, Math.floor(n));
  if (want === 0 || pool.length === 0) return [];
  const rand = mulberry32(hashSeed(seed));
  const idx = Array.from({ length: pool.length }, (_, i) => i);
  const out: T[] = [];
  const usedKeys = new Set<string>();
  for (let i = 0; i < idx.length && out.length < want; i++) {
    const j = i + Math.floor(rand() * (idx.length - i));
    const tmp = idx[i];
    idx[i] = idx[j];
    idx[j] = tmp;
    const item = pool[idx[i]];
    if (keyOf) {
      const k = keyOf(item);
      if (usedKeys.has(k)) continue;
      usedKeys.add(k);
    }
    out.push(item);
  }
  return out;
}

// ── Dải giá theo chủ đề bài ────────────────────────────────────────────────

/** Bài số/SIM: khoá sim, làm lại sim, chuyển mạng, eSIM → giá ≤ 5 triệu. */
const SIM_TOPIC = [/(^|-)khoa(-|$)/, /(^|-)lam-lai-sim(-|$)/, /(^|-)chuyen-mang(-|$)/, /(^|-)esim(-|$)/];
/** Bài data / 4G / 5G / gói cước / nạp tiền / hủy gói → giá ≤ 2 triệu. */
const DATA_TOPIC = [/(^|-)(data|4g|5g)(-|$)/, /(^|-)goi-cuoc(-|$)/, /(^|-)nap-tien(-|$)/, /(^|-)huy-goi(-|$)/];

export const ARTICLE_MID_CAP_DATA = 2_000_000;
export const ARTICLE_MID_CAP_SIM = 5_000_000;

/**
 * Trần giá (đồng) theo chủ đề bài, đoán từ slug. Nhóm SIM xét trước (bài khoá
 * sim / eSIM có thể nhắc "data" trong slug nhưng chủ đề là số). Không khớp → null
 * (không trần).
 */
export function priceCapForArticle(slug: string): number | null {
  const s = (slug || "").toLowerCase();
  if (SIM_TOPIC.some((re) => re.test(s))) return ARTICLE_MID_CAP_SIM;
  if (DATA_TOPIC.some((re) => re.test(s))) return ARTICLE_MID_CAP_DATA;
  return null;
}

/** Pool sau lọc mà nhỏ hơn mức này thì nới (bỏ trần giá / bỏ lọc phong thủy). */
export const ARTICLE_MID_MIN_POOL = 40;
/** Ngưỡng phong thủy tốt — giống tinh thần "chọn số phong thủy tốt" của hàm cũ. */
export const ARTICLE_MID_MIN_DIEM = 7;

/**
 * Pool số cho khối giữa bài:
 *  1. còn hàng (đầu vào từ getServerSims) + giá > 0;
 *  2. lọc trần giá theo chủ đề; còn < 40 số → bỏ trần;
 *  3. lọc điểm phong thủy ≥ 7 nếu sau lọc vẫn ≥ 40 số; không thì giữ pool bước 2.
 * `diemOf` truyền vào được để test / dùng bản có cache.
 */
export function buildArticleMidPool(
  all: readonly NormalizedSIM[],
  cap: number | null,
  diemOf: (s: NormalizedSIM) => number = (s) => diemTongHop(s.rawDigits).diem,
): NormalizedSIM[] {
  const base = all.filter((s) => s.price > 0);
  let banded = cap != null ? base.filter((s) => s.price <= cap) : base;
  if (banded.length < ARTICLE_MID_MIN_POOL) banded = base;
  const good = banded.filter((s) => diemOf(s) >= ARTICLE_MID_MIN_DIEM);
  return good.length >= ARTICLE_MID_MIN_POOL ? good : banded;
}

/** Đuôi 3 số — khoá chống trùng trong 1 khối. */
export const tail3 = (s: NormalizedSIM): string => (s.last3 || s.rawDigits.slice(-3));
