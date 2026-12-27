import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/shopee/admin";
import { errorResponse, requireAdmin } from "@/lib/shopee/http";
import { isMissingDbObject, parseAllFlag } from "@/lib/trafficExclusions";
import { aggregateSimCardClicks, type SimCardClickStatRow } from "@/lib/simCardClick";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

const PAGE = 1000;
const MAX_PAGES = 20; // trần an toàn: 20k lượt / 28 ngày
const WINDOW_DAYS = 28;

/**
 * Số liệu "Bấm thẻ số giữa bài" (task 27/12/2026 vòng 2 mục 2) cho tab Traffic:
 * tổng 7/28 ngày, top 10 bài, top 10 số. Mặc định CHỈ KHÁCH THẬT (view
 * `sim_card_clicks_khach`); `?all=1` đọc bảng gốc. View chưa có → lùi về bảng
 * gốc; BẢNG chưa có (migration 20261227100000 chưa chạy) → `{ missing: true }`
 * (200) để admin hiện "Chưa có dữ liệu" thay vì lỗi.
 *
 * GET /api/admin/sim-card-clicks[?all=1] →
 *   { missing, total7d, total28d, topPages: [{page_path,count}], topSims: [{sim_number,count}], truncated }
 */
export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if ("response" in gate) return gate.response;

  const empty = { total7d: 0, total28d: 0, topPages: [], topSims: [], truncated: false };
  try {
    const db = createAdminClient();
    const now = Date.now();
    const since = new Date(now - WINDOW_DAYS * 86_400_000).toISOString();
    let source = parseAllFlag(req.nextUrl.searchParams) ? "sim_card_clicks" : "sim_card_clicks_khach";

    const rows: SimCardClickStatRow[] = [];
    let truncated = false;
    for (let page = 0; page < MAX_PAGES; page++) {
      const from = page * PAGE;
      const read = () =>
        db
          .from(source)
          .select("sim_number, page_path, clicked_at")
          .gte("clicked_at", since)
          .order("clicked_at", { ascending: false })
          .range(from, from + PAGE - 1);
      let { data, error } = await read();
      if (error && page === 0 && source !== "sim_card_clicks" && isMissingDbObject(error)) {
        source = "sim_card_clicks";
        ({ data, error } = await read());
      }
      if (error && page === 0 && isMissingDbObject(error)) {
        return Response.json({ missing: true, ...empty });
      }
      if (error) throw new Error(`Đọc ${source} lỗi: ${error.message}`);
      const batch = (data ?? []) as SimCardClickStatRow[];
      for (const r of batch) rows.push(r);
      if (batch.length < PAGE) break;
      if (page === MAX_PAGES - 1) truncated = true;
    }

    return Response.json({ missing: false, ...aggregateSimCardClicks(rows, now), truncated });
  } catch (err) {
    return errorResponse(err);
  }
}
