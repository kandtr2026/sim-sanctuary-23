import { describe, expect, it } from "vitest";
import { getSimNumber, simNumberFromPath } from "@/hooks/useConversionTracker";

describe("sim_number khi bấm Zalo/Gọi", () => {
  it("lấy số từ đường dẫn /sim/<số>", () => {
    expect(simNumberFromPath("/sim/0778789997")).toBe("0778789997");
    expect(simNumberFromPath("/sim/0778789997/")).toBe("0778789997");
    expect(simNumberFromPath("/sim-gia/5-10-trieu")).toBeNull();
    expect(simNumberFromPath("/")).toBeNull();
  });

  it("ưu tiên data-sim-number, không có thì lấy số của trang /sim/*", () => {
    const wrap = document.createElement("div");
    wrap.setAttribute("data-sim-number", "0931141086");
    const a = document.createElement("a");
    wrap.appendChild(a);
    expect(getSimNumber(a, "/sim/0778789997")).toBe("0931141086");

    const header = document.createElement("a");
    expect(getSimNumber(header, "/sim/0778789997")).toBe("0778789997");
    expect(getSimNumber(header, "/")).toBeNull();
  });
});
