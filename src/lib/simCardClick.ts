/**
 * Đếm RIÊNG lượt bấm thẻ số ở khối giữa bài (task 27/12/2026 vòng 2 mục 2) — tách
 * khỏi bảng Chuyển đổi (`conversion_clicks` chỉ dành cho cú bấm liên hệ
 * Zalo/Gọi/Messenger). Client gửi POST /api/track/sim-card → bảng
 * `public.sim_card_clicks` (migration 20261227100000).
 *
 * File thuần, an toàn cả client lẫn server (không next/server, không supabase).
 */

/** Khối được phép ghi. Thêm khối mới thì thêm vào đây. */
export const SIM_CARD_BLOCKS = ["article_mid"] as const;
export type SimCardBlock = (typeof SIM_CARD_BLOCKS)[number];

/** Mỗi số chỉ gửi 1 lần / 3 giây (bấm đúp, bấm lại khi trang chưa kịp chuyển). */
export const SIM_CARD_THROTTLE_MS = 3_000;

/**
 * true nếu được gửi lượt bấm số `sim` lúc `now` (và ghi mốc vào `last`).
 * Throttle theo TỪNG SỐ: bấm số khác ngay sau vẫn gửi.
 */
export function shouldSendSimCardClick(
  last: Map<string, number>,
  sim: string,
  now: number = Date.now(),
  windowMs: number = SIM_CARD_THROTTLE_MS,
): boolean {
  const prev = last.get(sim);
  if (prev !== undefined && now - prev < windowMs) return false;
  last.set(sim, now);
  return true;
}

/** Thiết bị theo bề rộng cửa sổ — cùng mốc với useConversionTracker. */
export function deviceFromWidth(w: number | null | undefined): string {
  if (typeof w !== "number" || !Number.isFinite(w) || w <= 0) return "unknown";
  if (w < 768) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

export interface SimCardClickBody {
  sim_number: string;
  block: SimCardBlock;
  page_path: string;
  source: string | null;
  device: string;
}

const SIM_RE = /^0\d{9}$/;

const str = (v: unknown, max: number): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
};

export interface SimCardClickRow {
  sim_number: string;
  block: SimCardBlock;
  page_path: string;
  source: string | null;
  device: string | null;
  ip: string | null;
  user_agent: string | null;
}

/**
 * Body POST /api/track/sim-card → 1 dòng sim_card_clicks. IP và user-agent do
 * SERVER đặt (không nhận từ body). Sai số / sai khối / thiếu page_path → null.
 */
export function buildSimCardClickRow(
  body: unknown,
  ip: string | null,
  userAgent: string | null,
): SimCardClickRow | null {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const sim = typeof b.sim_number === "string" ? b.sim_number.trim() : "";
  if (!SIM_RE.test(sim)) return null;
  const block = typeof b.block === "string" ? b.block.trim() : "";
  if (!(SIM_CARD_BLOCKS as readonly string[]).includes(block)) return null;
  const pagePath = str(b.page_path, 500);
  if (!pagePath || !pagePath.startsWith("/")) return null;
  return {
    sim_number: sim,
    block: block as SimCardBlock,
    page_path: pagePath,
    source: str(b.source, 40),
    device: str(b.device, 20),
    ip,
    user_agent: userAgent ? userAgent.slice(0, 500) : null,
  };
}

// ── Gom số liệu cho admin ───────────────────────────────────────────────────

export interface SimCardClickStatRow {
  sim_number: string;
  page_path: string;
  clicked_at: string;
}

export interface SimCardClickStats {
  total7d: number;
  total28d: number;
  topPages: { page_path: string; count: number }[];
  topSims: { sim_number: string; count: number }[];
}

/** Bỏ query/hash khỏi path để 1 bài = 1 dòng. */
const cleanPath = (p: string): string => p.split(/[?#]/)[0] || p;

const topN = (m: Map<string, number>, n: number) =>
  [...m.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n);

/** Gom các lượt (đã lọc 28 ngày): tổng 7/28 ngày, top 10 bài, top 10 số (theo 28 ngày). */
export function aggregateSimCardClicks(
  rows: readonly SimCardClickStatRow[],
  now: number = Date.now(),
  limit = 10,
): SimCardClickStats {
  const since7 = now - 7 * 86_400_000;
  const since28 = now - 28 * 86_400_000;
  let total7d = 0;
  let total28d = 0;
  const pages = new Map<string, number>();
  const sims = new Map<string, number>();
  for (const r of rows) {
    const t = Date.parse(r.clicked_at);
    if (!Number.isFinite(t) || t < since28 || t > now + 60_000) continue;
    total28d++;
    if (t >= since7) total7d++;
    const p = cleanPath(r.page_path);
    pages.set(p, (pages.get(p) ?? 0) + 1);
    sims.set(r.sim_number, (sims.get(r.sim_number) ?? 0) + 1);
  }
  return {
    total7d,
    total28d,
    topPages: topN(pages, limit).map(([page_path, count]) => ({ page_path, count })),
    topSims: topN(sims, limit).map(([sim_number, count]) => ({ sim_number, count })),
  };
}
