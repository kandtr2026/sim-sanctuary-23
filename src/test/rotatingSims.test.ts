import { describe, expect, it } from "vitest";
import type { NormalizedSIM } from "@/lib/simUtils";
import {
  ARTICLE_MID_CAP_DATA,
  ARTICLE_MID_CAP_SIM,
  articleMidSeed,
  buildArticleMidPool,
  hourSlot,
  pickRotatingSims,
  priceCapForArticle,
  tail3,
} from "@/lib/rotatingSims";

const sim = (digits: string, price: number): NormalizedSIM =>
  ({ id: digits, rawDigits: digits, price, last3: digits.slice(-3) }) as NormalizedSIM;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

describe("pickRotatingSims", () => {
  const pool = range(200).map((i) => `item${i}`);

  it("deterministic: cùng pool + seed → cùng kết quả", () => {
    expect(pickRotatingSims(pool, "a:1", 4)).toEqual(pickRotatingSims(pool, "a:1", 4));
  });

  it("đủ n phần tử, không trùng, đều thuộc pool, không đổi pool", () => {
    const copy = [...pool];
    const out = pickRotatingSims(pool, "seed", 10);
    expect(out).toHaveLength(10);
    expect(new Set(out).size).toBe(10);
    out.forEach((x) => expect(pool).toContain(x));
    expect(pool).toEqual(copy);
  });

  it("seed khác → bộ khác (đa số trường hợp)", () => {
    const sets = new Set(range(20).map((i) => pickRotatingSims(pool, `slug-${i}:1`, 4).join(",")));
    expect(sets.size).toBeGreaterThanOrEqual(19);
  });

  it("không phải luôn lấy đầu pool (đã trộn)", () => {
    const firsts = new Set(range(30).map((i) => pickRotatingSims(pool, `s${i}`, 1)[0]));
    expect(firsts.size).toBeGreaterThan(10);
  });

  it("n ≤ 0 / pool rỗng → []; n > pool → trả hết pool", () => {
    expect(pickRotatingSims(pool, "x", 0)).toEqual([]);
    expect(pickRotatingSims([], "x", 4)).toEqual([]);
    const small = ["a", "b", "c"];
    expect(pickRotatingSims(small, "x", 4).sort()).toEqual(small);
  });

  it("keyOf: không 2 phần tử cùng khoá (đuôi 3 số)", () => {
    // 100 số nhưng chỉ 5 đuôi 3 số khác nhau
    const sims = range(100).map((i) => sim(`0900${String(i).padStart(3, "0")}${["111", "222", "333", "444", "555"][i % 5]}`, 1));
    for (let k = 0; k < 20; k++) {
      const out = pickRotatingSims(sims, `k${k}`, 4, tail3);
      expect(out).toHaveLength(4);
      expect(new Set(out.map(tail3)).size).toBe(4);
    }
    // Chỉ 2 đuôi → trả 2
    const two = range(10).map((i) => sim(`09000000${i % 2 ? "11" : "22"}`, 1));
    expect(pickRotatingSims(two, "z", 4, tail3)).toHaveLength(2);
  });
});

describe("seed theo giờ", () => {
  it("cùng giờ → cùng seed; sang giờ mới → seed mới; slug khác → seed khác", () => {
    const t = Date.UTC(2026, 11, 27, 3, 10);
    expect(hourSlot(t)).toBe(Math.floor(t / 3_600_000));
    expect(articleMidSeed("a", t)).toBe(articleMidSeed("a", t + 40 * 60_000));
    expect(articleMidSeed("a", t)).not.toBe(articleMidSeed("a", t + 60 * 60_000));
    expect(articleMidSeed("a", t)).not.toBe(articleMidSeed("b", t));
  });
});

describe("priceCapForArticle", () => {
  it.each([
    ["cach-kiem-tra-dung-luong-data-mobifone", ARTICLE_MID_CAP_DATA],
    ["cach-nap-tien-mobifone-nhanh", ARTICLE_MID_CAP_DATA],
    ["cach-dang-ky-4g-5g-mobifone-tiet-kiem", ARTICLE_MID_CAP_DATA],
    ["cach-huy-goi-cuoc-mobifone", ARTICLE_MID_CAP_DATA],
    ["cach-dang-ky-4g-mobifone-9199", ARTICLE_MID_CAP_DATA],
    ["goi-cuoc-mobifone", ARTICLE_MID_CAP_DATA],
    ["sim-mobifone-bi-khoa-1-chieu-2-chieu-la-gi", ARTICLE_MID_CAP_SIM],
    ["lam-lai-sim-mobifone", ARTICLE_MID_CAP_SIM],
    ["chuyen-mang-giu-so-dieu-kien-cac-buoc", ARTICLE_MID_CAP_SIM],
    ["esim-du-lich-hay-chuyen-vung-mobifone", ARTICLE_MID_CAP_SIM],
    ["y-nghia-sim-so-dep", null],
  ])("%s → %s", (slug, cap) => {
    expect(priceCapForArticle(slug)).toBe(cap);
  });
});

describe("buildArticleMidPool", () => {
  const mk = (n: number, price: (i: number) => number) =>
    range(n).map((i) => sim(`09${String(10000000 + i).slice(-8)}`, price(i)));

  it("bỏ giá ≤ 0, áp trần, lọc phong thủy ≥ 7 khi vẫn ≥ 40", () => {
    const all = [...mk(100, (i) => (i % 2 ? 1_000_000 : 3_000_000)), sim("0900000000", 0)];
    const pool = buildArticleMidPool(all, 2_000_000, () => 8);
    expect(pool).toHaveLength(50);
    pool.forEach((s) => expect(s.price).toBeLessThanOrEqual(2_000_000));
  });

  it("sau lọc phong thủy < 40 → giữ pool theo giá", () => {
    const all = mk(60, () => 1_000_000);
    const pool = buildArticleMidPool(all, 2_000_000, (s) => (Number(s.rawDigits.slice(-1)) === 1 ? 8 : 5));
    expect(pool).toHaveLength(60);
  });

  it("trong trần < 40 số → bỏ trần", () => {
    const all = mk(100, (i) => (i < 10 ? 1_000_000 : 9_000_000));
    const pool = buildArticleMidPool(all, 2_000_000, () => 8);
    expect(pool).toHaveLength(100);
  });

  it("cap null → không trần", () => {
    const all = mk(50, (i) => (i + 1) * 1_000_000);
    expect(buildArticleMidPool(all, null, () => 9)).toHaveLength(50);
  });
});
