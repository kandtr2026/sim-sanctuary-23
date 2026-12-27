import { describe, expect, it } from "vitest";
import {
  aggregateSimCardClicks,
  buildSimCardClickRow,
  deviceFromWidth,
  shouldSendSimCardClick,
  SIM_CARD_THROTTLE_MS,
} from "@/lib/simCardClick";

describe("shouldSendSimCardClick (throttle 3s/số)", () => {
  it("lần đầu gửi; trong 3s cùng số không gửi; số khác vẫn gửi; quá 3s gửi lại", () => {
    const m = new Map<string, number>();
    expect(shouldSendSimCardClick(m, "0901234567", 1000)).toBe(true);
    expect(shouldSendSimCardClick(m, "0901234567", 1000 + SIM_CARD_THROTTLE_MS - 1)).toBe(false);
    expect(shouldSendSimCardClick(m, "0907654321", 1500)).toBe(true);
    expect(shouldSendSimCardClick(m, "0901234567", 1000 + SIM_CARD_THROTTLE_MS)).toBe(true);
  });
});

describe("deviceFromWidth", () => {
  it("mốc 768 / 1024 như useConversionTracker", () => {
    expect(deviceFromWidth(390)).toBe("mobile");
    expect(deviceFromWidth(800)).toBe("tablet");
    expect(deviceFromWidth(1280)).toBe("desktop");
    expect(deviceFromWidth(undefined)).toBe("unknown");
  });
});

describe("buildSimCardClickRow", () => {
  const ok = { sim_number: "0767876686", block: "article_mid", page_path: "/tin-tuc/goi-cuoc-mobifone", source: "google", device: "mobile" };

  it("body hợp lệ → row, IP + UA do server đặt (bỏ ip trong body)", () => {
    expect(buildSimCardClickRow({ ...ok, ip: "6.6.6.6" }, "1.2.3.4", "UA")).toEqual({
      sim_number: "0767876686",
      block: "article_mid",
      page_path: "/tin-tuc/goi-cuoc-mobifone",
      source: "google",
      device: "mobile",
      ip: "1.2.3.4",
      user_agent: "UA",
    });
  });

  it.each([
    ["số sai", { ...ok, sim_number: "12345" }],
    ["khối lạ", { ...ok, block: "footer" }],
    ["thiếu path", { ...ok, page_path: "" }],
    ["path không bắt đầu /", { ...ok, page_path: "http://x" }],
    ["body null", null],
  ])("%s → null", (_, body) => {
    expect(buildSimCardClickRow(body, null, null)).toBeNull();
  });
});

describe("aggregateSimCardClicks", () => {
  it("tổng 7/28 ngày, top bài (bỏ query), top số", () => {
    const now = Date.UTC(2026, 11, 27);
    const d = (days: number) => new Date(now - days * 86_400_000).toISOString();
    const rows = [
      { sim_number: "0900000001", page_path: "/tin-tuc/a", clicked_at: d(1) },
      { sim_number: "0900000001", page_path: "/tin-tuc/a?utm=x", clicked_at: d(2) },
      { sim_number: "0900000002", page_path: "/tin-tuc/b", clicked_at: d(10) },
      { sim_number: "0900000003", page_path: "/tin-tuc/b", clicked_at: d(20) },
      { sim_number: "0900000003", page_path: "/tin-tuc/b", clicked_at: d(40) }, // ngoài 28 ngày
    ];
    const r = aggregateSimCardClicks(rows, now);
    expect(r.total7d).toBe(2);
    expect(r.total28d).toBe(4);
    expect(r.topPages).toEqual([
      { page_path: "/tin-tuc/a", count: 2 },
      { page_path: "/tin-tuc/b", count: 2 },
    ]);
    expect(r.topSims[0]).toEqual({ sim_number: "0900000001", count: 2 });
    expect(r.topSims).toHaveLength(3);
  });

  it("giới hạn top 10", () => {
    const now = Date.now();
    const rows = Array.from({ length: 15 }, (_, i) => ({
      sim_number: `09000000${String(i).padStart(2, "0")}`,
      page_path: `/tin-tuc/p${i}`,
      clicked_at: new Date(now - 1000).toISOString(),
    }));
    const r = aggregateSimCardClicks(rows, now);
    expect(r.topPages).toHaveLength(10);
    expect(r.topSims).toHaveLength(10);
  });
});
