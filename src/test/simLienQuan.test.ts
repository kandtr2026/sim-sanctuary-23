import { describe, expect, it } from "vitest";
import type { NormalizedSIM } from "@/lib/simUtils";
import { detectSimTags, formatSIMNumber } from "@/lib/simUtils";
import {
  dauSoLinkFor,
  holdSimMessage,
  isValidSimDigits,
  menhLinkFor,
  pickSimilarSims,
  priceBandLinkFor,
  similarSimMessage,
  simSubline,
} from "@/lib/simLienQuan";

const mk = (rawDigits: string, price: number): NormalizedSIM => ({
  id: `ID_${rawDigits}`,
  rawDigits,
  displayNumber: rawDigits,
  formattedNumber: formatSIMNumber(rawDigits),
  price,
  prefix3: rawDigits.slice(0, 3),
  prefix4: rawDigits.slice(0, 4),
  last2: rawDigits.slice(-2),
  last3: rawDigits.slice(-3),
  last4: rawDigits.slice(-4),
  last5: rawDigits.slice(-5),
  last6: rawDigits.slice(-6),
  digitCounts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  sumDigits: 0,
  tags: detectSimTags(rawDigits),
  isVIP: false,
  network: "Mobifone",
  beautyScore: 0,
});

describe("isValidSimDigits", () => {
  it("chỉ nhận đúng 10 chữ số bắt đầu bằng 0", () => {
    expect(isValidSimDigits("0903723839")).toBe(true);
    expect(isValidSimDigits("090372383")).toBe(false);
    expect(isValidSimDigits("09037238391")).toBe(false);
    expect(isValidSimDigits("1903723839")).toBe(false);
    expect(isValidSimDigits("abc")).toBe(false);
    expect(isValidSimDigits("")).toBe(false);
  });
});

describe("pickSimilarSims", () => {
  const target = { rawDigits: "0903723839", price: 3_000_000 };

  it("ưu tiên trùng 4 số cuối → 3 số cuối → cùng đầu 4 số trong ±30% giá", () => {
    const pool = [
      mk("0909111222", 3_000_000), // chỉ cùng đầu 090 (bậc lấp chỗ)
      mk("0903000111", 3_500_000), // cùng đầu 0903, trong ±30%
      mk("0903000222", 9_000_000), // cùng đầu 0903 nhưng ngoài ±30%
      mk("0777123839", 5_000_000), // trùng 4 số cuối
      mk("0777555839", 2_000_000), // trùng 3 số cuối
    ];
    const out = pickSimilarSims(target, pool, 6).map((s) => s.rawDigits);
    expect(out[0]).toBe("0777123839");
    expect(out[1]).toBe("0777555839");
    expect(out[2]).toBe("0903000111");
    expect(out.indexOf("0903000222")).toBeGreaterThan(out.indexOf("0903000111"));
  });

  it("không trả lại chính số đó, số giá 0, hay số trùng; tôn trọng limit", () => {
    const pool = [
      mk("0903723839", 3_000_000),
      mk("0777123839", 0),
      ...Array.from({ length: 10 }, (_, i) => mk(`07771${String(i).padStart(2, "0")}839`, 3_000_000 + i)),
    ];
    const out = pickSimilarSims(target, pool, 6);
    expect(out).toHaveLength(6);
    expect(out.some((s) => s.rawDigits === "0903723839")).toBe(false);
    expect(out.every((s) => s.price > 0)).toBe(true);
    expect(new Set(out.map((s) => s.rawDigits)).size).toBe(out.length);
  });

  it("không biết giá cũ → bỏ điều kiện giá ở bậc đầu 4 số", () => {
    const pool = [mk("0903000222", 90_000_000)];
    const out = pickSimilarSims({ rawDigits: "0903723838", price: null }, pool, 6);
    expect(out.map((s) => s.rawDigits)).toEqual(["0903000222"]);
  });

  it("trong cùng bậc, biết giá → số gần giá cũ nhất trước", () => {
    const pool = [mk("0777000839", 10_000_000), mk("0777111839", 3_100_000), mk("0777222839", 1_000_000)];
    const out = pickSimilarSims(target, pool, 6).map((s) => s.rawDigits);
    expect(out[0]).toBe("0777111839");
  });

  it("kho rỗng → mảng rỗng", () => {
    expect(pickSimilarSims(target, [], 6)).toEqual([]);
  });
});

describe("link danh mục", () => {
  it("tầm giá: chỉ 4 dải có trang", () => {
    expect(priceBandLinkFor(2_000_000)).toEqual({ href: "/sim-gia/1-3-trieu", label: "Sim giá 1–3 triệu" });
    expect(priceBandLinkFor(6_000_000)?.href).toBe("/sim-gia/5-10-trieu");
    expect(priceBandLinkFor(500_000)).toBeNull();
    expect(priceBandLinkFor(80_000_000)).toBeNull();
    expect(priceBandLinkFor(null)).toBeNull();
  });

  it("đầu số: chỉ đầu 3 số có trang cố định", () => {
    expect(dauSoLinkFor("0778789997")).toEqual({ href: "/sim-dau-so/077", label: "Sim đầu 077" });
    expect(dauSoLinkFor("0912345678")).toBeNull();
  });

  it("mệnh: theo hành chủ đạo của số", () => {
    const l = menhLinkFor("0778789997");
    expect(l?.href).toMatch(/^\/sim-theo-menh\/(kim|moc|thuy|hoa|tho)$/);
  });
});

describe("chữ cho khách", () => {
  it("dòng phụ dưới H1 bỏ trường thiếu", () => {
    expect(simSubline({ carrier: "Mobifone", primaryTag: "Dễ nhớ", hanh: "Kim" })).toBe("Mobifone · Dễ nhớ · Hành Kim");
    expect(simSubline({ carrier: "", primaryTag: null, hanh: "Thổ" })).toBe("Hành Thổ");
    expect(simSubline({})).toBe("");
  });

  it("câu chép sẵn đúng mẫu của task", () => {
    expect(holdSimMessage("0778.789.997", "2.000.000đ")).toBe("Em muốn giữ số 0778.789.997 – 2.000.000đ");
    expect(similarSimMessage("0903.723.839")).toBe("Em muốn tìm số giống 0903.723.839");
  });
});
