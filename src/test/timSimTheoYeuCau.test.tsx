import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
vi.mock("@/lib/gadsTracking", () => ({ GADS_CONV_SEND_TO: "AW-123/test-label" }));

import TimSimTheoYeuCauForm from "@/app/tim-sim-theo-yeu-cau/TimSimTheoYeuCauForm";

describe("TimSimTheoYeuCauForm", () => {
  it("gửi yêu cầu có UTM vào endpoint lead và chuyển khách sang Zalo", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 204 }));
    window.gtag = vi.fn();
    window.history.replaceState(null, "", "/tim-sim-theo-yeu-cau?utm_source=google&utm_campaign=sim_birthday_khach");

    render(<TimSimTheoYeuCauForm />);
    fireEvent.change(screen.getByLabelText("Đầu số mong muốn"), { target: { value: "093" } });
    fireEvent.change(screen.getByLabelText("Dạng số / đuôi số"), { target: { value: "6868" } });
    fireEvent.change(screen.getByLabelText("Ngân sách"), { target: { value: "2 - 5 triệu" } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi yêu cầu qua Zalo" }));

    expect(fetchSpy).toHaveBeenCalledWith("/api/track/lead", expect.objectContaining({ method: "POST", keepalive: true }));
    expect(open).toHaveBeenCalledWith("https://zalo.me/0933686666", "_blank", "noopener,noreferrer");
    expect(window.gtag).toHaveBeenCalledWith("event", "generate_lead", expect.objectContaining({ lead_type: "sim_request", utm_campaign: "sim_birthday_khach" }));
    expect(window.gtag).toHaveBeenCalledWith("event", "conversion", { send_to: "AW-123/test-label", lead_type: "sim_request" });
  });

  it("không gửi khi chưa có yêu cầu tìm SIM", () => {
    render(<TimSimTheoYeuCauForm />);
    fireEvent.click(screen.getByRole("button", { name: "Gửi yêu cầu qua Zalo" }));
    expect(screen.getByText("Anh/chị hãy nhập ít nhất đầu số, dạng số hoặc ghi chú cần tìm.")).toBeInTheDocument();
  });
});
