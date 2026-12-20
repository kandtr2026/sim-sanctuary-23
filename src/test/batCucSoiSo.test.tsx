import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { createElement, type ReactNode } from "react";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) =>
    createElement("a", { href, ...rest }, children),
}));

const { default: BatCucSoiSo } = await import("@/components/blog/BatCucSoiSo");

afterEach(cleanup);

const input = () => screen.getByLabelText(/Nhập số SIM hoặc số căn cước/) as HTMLInputElement;

describe("BatCucSoiSo — ô soi đầu bài Bát Cực", () => {
  it("gõ 10 số có dấu chấm → tự soi: 9 chip, chủ đạo, nhận xét đuôi, CTA lọc kho", () => {
    const { container } = render(createElement(BatCucSoiSo));
    fireEvent.change(input(), { target: { value: "0909.99.1248" } });

    expect(container.querySelectorAll("ol > li")).toHaveLength(9);
    expect(screen.getByText(/Năng lượng chủ đạo/)).toBeTruthy();
    // 4 số cuối 1248 có Tuyệt Mệnh + Ngũ Quỷ → hoá giải bằng Sinh Khí / Thiên Y
    expect(screen.getByText(/Tuyệt Mệnh được hoá giải bằng Sinh Khí/)).toBeTruthy();
    expect(screen.getByText(/Ngũ Quỷ được hoá giải bằng Thiên Y/)).toBeTruthy();

    const cta = screen.getByRole("link", { name: /Xem SIM đang còn hàng có Sinh Khí/ });
    expect(cta.getAttribute("href")).toBe(`/sim-phong-thuy?nlPhaiCo=${encodeURIComponent("SinhKhí")}`);
  });

  it("đuôi toàn cát → báo đuôi thuận", () => {
    render(createElement(BatCucSoiSo));
    fireEvent.change(input(), { target: { value: "0778 886 868" } });
    expect(screen.getByText(/cả 3 cặp đều cát/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /có Thiên Y/ })).toBeTruthy();
  });

  it("căn cước 12 số soi được (11 chip, nhận xét căn cước)", () => {
    const { container } = render(createElement(BatCucSoiSo));
    fireEvent.change(input(), { target: { value: "023 230 000 012" } });
    expect(container.querySelectorAll("ol > li")).toHaveLength(11);
    expect(screen.getByText(/Số căn cước\s*không đổi được/)).toBeTruthy();
    // Căn cước có Họa Hại 3 cặp → bù Phục Vị (không ưu tiên đuôi như SIM)
    expect(screen.getByRole("link", { name: /có Phục Vị/ })).toBeTruthy();
  });

  it("chưa đủ số mà bấm Soi → báo lỗi, không hiện kết quả", () => {
    const { container } = render(createElement(BatCucSoiSo));
    fireEvent.change(input(), { target: { value: "0933 686" } });
    fireEvent.click(screen.getByRole("button", { name: /Soi số/ }));
    expect(screen.getByRole("alert").textContent).toMatch(/ít nhất 9/);
    expect(container.querySelector("ol")).toBeNull();
  });

  it("9 số: chỉ soi khi bấm nút", () => {
    const { container } = render(createElement(BatCucSoiSo));
    fireEvent.change(input(), { target: { value: "933686666" } });
    expect(container.querySelector("ol")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Soi số/ }));
    expect(container.querySelectorAll("ol > li")).toHaveLength(8);
  });
});
