import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/shopee/admin";
import { clientIp } from "@/lib/trafficExclusions";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || body.lead_type !== "sim_request") return new NextResponse(null, { status: 204 });
    const db = createAdminClient();
    await db.from("conversion_clicks").insert({
      type: "zalo", position: "sim-request-form", path: String(body.path ?? "/tim-sim-theo-yeu-cau"),
      source: String(body.utm_source ?? "direct"), device: "unknown", user_agent: req.headers.get("user-agent") ?? "",
      variant: "sim_request", ip: clientIp(req.headers),
    });
  } catch { /* lead logging is intentionally best-effort */ }
  return new NextResponse(null, { status: 204 });
}
