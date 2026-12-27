import { afterEach, describe, expect, it, vi } from "vitest";

const insert = vi.fn();
vi.mock("@/lib/shopee/admin", () => ({
  createAdminClient: () => ({ from: (t: string) => ({ insert: (row: unknown) => insert(t, row) }) }),
  hasServiceRoleEnv: () => true,
}));

import { POST } from "@/app/api/track/sim-card/route";

const req = (body: unknown) =>
  ({
    json: async () => body,
    headers: new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1", "user-agent": "Mozilla/5.0" }),
  }) as unknown as Parameters<typeof POST>[0];

const body = { sim_number: "0767876686", block: "article_mid", page_path: "/tin-tuc/a", source: "google", device: "mobile" };

afterEach(() => insert.mockReset());

describe("POST /api/track/sim-card", () => {
  it("ghi bảng sim_card_clicks (không phải conversion_clicks) với IP/UA của server", async () => {
    insert.mockResolvedValue({ error: null });
    const res = await POST(req(body));
    expect(res.status).toBe(204);
    expect(insert).toHaveBeenCalledWith("sim_card_clicks", expect.objectContaining({ sim_number: "0767876686", ip: "1.2.3.4", user_agent: "Mozilla/5.0" }));
  });

  it("bảng chưa có (PGRST205) → vẫn 204 êm", async () => {
    insert.mockResolvedValue({ error: { code: "PGRST205", message: "Could not find the table 'public.sim_card_clicks'" } });
    expect((await POST(req(body))).status).toBe(204);
  });

  it("client ném lỗi → 204, không 500", async () => {
    insert.mockRejectedValue(new Error("network"));
    expect((await POST(req(body))).status).toBe(204);
  });

  it("body sai → 204, không ghi", async () => {
    expect((await POST(req({ ...body, block: "x" }))).status).toBe(204);
    expect(insert).not.toHaveBeenCalled();
  });
});
