import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { SimCardClicksSection } from "@/components/admin/SimCardClicksSection";

const okJson = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as unknown as Response;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SimCardClicksSection", () => {
  it("bảng chưa tồn tại (missing) → 'Chưa có dữ liệu', không lỗi", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => okJson({ missing: true, total7d: 0, total28d: 0, topPages: [], topSims: [] })));
    render(createElement(SimCardClicksSection, { token: "tok" }));
    expect(await screen.findByText("Chưa có dữ liệu")).toBeTruthy();
    expect(screen.getByText("Bấm thẻ số giữa bài")).toBeTruthy();
  });

  it("có số liệu → tổng 7/28 ngày + top bài + top số; gọi đúng route kèm token", async () => {
    const fetchMock = vi.fn(async () =>
      okJson({
        missing: false,
        total7d: 3,
        total28d: 9,
        topPages: [{ page_path: "/tin-tuc/goi-cuoc-mobifone", count: 5 }],
        topSims: [{ sim_number: "0767876686", count: 4 }],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(createElement(SimCardClicksSection, { token: "tok", khachThat: false }));
    expect(await screen.findByText("goi-cuoc-mobifone")).toBeTruthy();
    expect(screen.getByText("0767876686")).toBeTruthy();
    expect(screen.getByText("9")).toBeTruthy();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/admin/sim-card-clicks?all=1");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
  });

  it("API lỗi → hiện lỗi, không sập", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 500, json: async () => ({ error: "boom" }) }) as unknown as Response));
    render(createElement(SimCardClicksSection, { token: "tok" }));
    expect(await screen.findByText("boom")).toBeTruthy();
  });
});
