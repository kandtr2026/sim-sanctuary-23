import { describe, expect, it } from "vitest";
import { simDigitsFromHref, splitAfterSecondH2 } from "@/lib/articleSplit";

describe("splitAfterSecondH2", () => {
  it("cắt ngay sau </h2> thứ 2", () => {
    const html = "<p>a</p><h2>Một</h2><p>b</p><h2>Hai</h2><p>c</p><h2>Ba</h2><p>d</p>";
    const r = splitAfterSecondH2(html);
    expect(r).toEqual(["<p>a</p><h2>Một</h2><p>b</p><h2>Hai</h2>", "<p>c</p><h2>Ba</h2><p>d</p>"]);
    expect(r!.join("")).toBe(html);
  });

  it("h2 có thuộc tính / viết hoa vẫn đếm đúng", () => {
    const html = '<H2 id="x">Một</H2><p>b</p><h2 class="y">Hai</h2><p>c</p>';
    expect(splitAfterSecondH2(html)?.[0]).toBe('<H2 id="x">Một</H2><p>b</p><h2 class="y">Hai</h2>');
  });

  it("bài < 2 h2 → cắt sau </p> thứ 3", () => {
    const html = "<p>1</p><h2>Một</h2><p>2</p><p>3</p><p>4</p>";
    expect(splitAfterSecondH2(html)).toEqual(["<p>1</p><h2>Một</h2><p>2</p><p>3</p>", "<p>4</p>"]);
  });

  it("không đếm h2 / p nằm lồng trong thẻ khác (không cắt ngang thẻ đang mở)", () => {
    const html =
      "<blockquote><h2>Lồng</h2><p>x</p></blockquote><h2>Một</h2><div><h2>Lồng 2</h2></div><p>y</p><h2>Hai</h2><p>z</p>";
    const r = splitAfterSecondH2(html)!;
    expect(r[0].endsWith("<h2>Hai</h2>")).toBe(true);
    expect(r[1]).toBe("<p>z</p>");
  });

  it("thẻ rỗng, thẻ tự đóng và comment không làm lệch độ sâu", () => {
    const html = "<p>a<br>b<img src='x'/></p><!-- <h2>giả</h2> --><hr><h2>Một</h2><p>b</p><h2>Hai</h2><p>c</p>";
    expect(splitAfterSecondH2(html)?.[1]).toBe("<p>c</p>");
  });

  it("điểm cắt rơi đúng cuối bài → null (không chèn khối sau bài)", () => {
    expect(splitAfterSecondH2("<h2>Một</h2><p>x</p><h2>Hai</h2>  ")).toBeNull();
    expect(splitAfterSecondH2("<p>1</p><p>2</p><p>3</p>")).toBeNull();
  });

  it("không đủ h2 lẫn p → null; chuỗi rỗng → null", () => {
    expect(splitAfterSecondH2("<p>1</p><h2>A</h2><p>2</p>")).toBeNull();
    expect(splitAfterSecondH2("")).toBeNull();
  });
});

describe("simDigitsFromHref", () => {
  it("lấy số từ link thẻ /sim/<số>", () => {
    expect(simDigitsFromHref("/sim/0778789997")).toBe("0778789997");
    expect(simDigitsFromHref("/sim/0778789997/")).toBe("0778789997");
  });
  it("link khác → null", () => {
    expect(simDigitsFromHref("/")).toBeNull();
    expect(simDigitsFromHref("/sim/12345")).toBeNull();
    expect(simDigitsFromHref("https://zalo.me/0933686666")).toBeNull();
    expect(simDigitsFromHref(null)).toBeNull();
  });
});
