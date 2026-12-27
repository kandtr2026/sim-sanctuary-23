import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/shopee/admin";
import { clientIp } from "@/lib/trafficExclusions";
import { buildSimCardClickRow } from "@/lib/simCardClick";

export const dynamic = "force-dynamic";

/**
 * Ghi 1 lượt bấm THẺ SỐ (khối "Chọn số đẹp MobiFone" giữa bài) vào
 * `sim_card_clicks` — khuôn y /api/track/click nhưng bảng RIÊNG, để không lẫn số
 * Chuyển đổi (click liên hệ) trong admin (task 27/12/2026 vòng 2 mục 2).
 *
 * IP + user-agent do SERVER đọc (không nhận từ body) → view
 * `sim_card_clicks_khach` lọc nội bộ/bot bằng đúng `is_internal_visit` của
 * traffic_exclusions. Máy nội bộ đã được client bỏ qua (`isNoiBoDevice()`).
 *
 * Best-effort: mọi lỗi nuốt êm — kể cả bảng CHƯA tạo (migration chưa chạy) —
 * luôn trả 204, không bao giờ 500, không làm hỏng cú bấm của khách.
 *
 * POST /api/track/sim-card { sim_number, block: "article_mid", page_path, source, device } → 204
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const row = buildSimCardClickRow(body, clientIp(req.headers), req.headers.get("user-agent"));
    if (!row) return new NextResponse(null, { status: 204 });

    const db = createAdminClient();
    // Lỗi (vd. bảng chưa có: PGRST205 / 42P01) → bỏ qua, vẫn 204.
    await db.from("sim_card_clicks").insert(row);
    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}
