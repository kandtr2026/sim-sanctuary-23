import { describe, it, expect } from "vitest";
import {
  chuanHoaSoSoi,
  duoiKhongHung,
  locSimDuoiKhongHung,
  capDuoi,
  loaiCuaCap,
  nangLuongBu,
  nhanXetDuoi,
  rutMauCachDeu,
  docDanhSachNangLuong,
  linkSimCoNangLuong,
  DUOI_CAT_DU_PHONG,
} from "@/lib/batCucSoi";
import { NL_META } from "@/lib/batCuc";

describe("duoiKhongHung — 4 số cuối không có cặp hung", () => {
  it("tách đúng 3 cặp chồng lấn của 4 số cuối", () => {
    expect(capDuoi("0933686666")).toEqual(["66", "66", "66"]);
    expect(capDuoi("0938.362.086")).toEqual(["20", "08", "86"]);
  });

  it("đuôi toàn cát → qua", () => {
    expect(duoiKhongHung("0933686666")).toBe(true); // 66 66 66 Phục Vị
    expect(duoiKhongHung("0909991313")).toBe(true); // 13 31 13 Thiên Y
  });

  it("cặp trung tính (chứa 0/5) cho qua", () => {
    expect(duoiKhongHung("0938362086")).toBe(true); // 20, 08 trung tính, 86 Thiên Y
    expect(duoiKhongHung("0931500005")).toBe(true); // toàn trung tính
  });

  it("có một cặp hung bất kỳ ở đuôi → loại", () => {
    expect(duoiKhongHung("0901234868")).toBe(false); // 48 Tuyệt Mệnh
    expect(duoiKhongHung("0909991686")).toBe(false); // 16 Lục Sát
    expect(duoiKhongHung("0909992368")).toBe(false); // 23 Họa Hại
    expect(duoiKhongHung("0909991868")).toBe(false); // 18 Ngũ Quỷ
    expect(duoiKhongHung("0909996886")).toBe(true); // 68 88 86 cát
  });

  it("cặp hung nằm giữa dãy (ngoài 4 số cuối) không làm loại số", () => {
    // 12 (Tuyệt Mệnh) ở đầu, đuôi 6868 toàn cát
    expect(duoiKhongHung("0912006868")).toBe(true);
  });

  it("dãy quá ngắn → false; chấp nhận dấu chấm", () => {
    expect(duoiKhongHung("686")).toBe(false);
    expect(duoiKhongHung("0909.99.6886")).toBe(true);
  });

  it("locSimDuoiKhongHung giữ thứ tự, bỏ đúng số có hung ở đuôi", () => {
    const sims = [
      { rawDigits: "0938362086", price: 1 },
      { rawDigits: "0901234868", price: 2 },
      { rawDigits: "0933686666", price: 3 },
      { rawDigits: "", displayNumber: "0909.99.1686", price: 4 },
    ];
    expect(locSimDuoiKhongHung(sims).map((s) => s.price)).toEqual([1, 3]);
  });

  it("đuôi dự phòng chỉ gồm cặp cát lấy từ engine", () => {
    expect(DUOI_CAT_DU_PHONG).toHaveLength(24);
    expect(DUOI_CAT_DU_PHONG.every((c) => loaiCuaCap(c) === "cát")).toBe(true);
  });

  it("rutMauCachDeu lấy đủ, không trùng, giữ đầu–cuối", () => {
    const pool = Array.from({ length: 30 }, (_, i) => i);
    const out = rutMauCachDeu(pool, 8);
    expect(out).toHaveLength(8);
    expect(out[0]).toBe(0);
    expect(out[7]).toBe(29);
    expect(new Set(out).size).toBe(8);
    expect(rutMauCachDeu([1, 2], 8)).toEqual([1, 2]);
  });
});

describe("chuanHoaSoSoi — chuẩn hoá input ô soi", () => {
  it("bỏ dấu chấm, khoảng trắng, gạch", () => {
    expect(chuanHoaSoSoi("0933.686.666")).toEqual({ digits: "0933686666", loai: "sim", loi: null });
    expect(chuanHoaSoSoi(" 0933 686 666 ")).toMatchObject({ digits: "0933686666", loi: null });
    expect(chuanHoaSoSoi("0933-686-666")).toMatchObject({ digits: "0933686666", loi: null });
  });

  it("+84 / 84 về đầu 0", () => {
    expect(chuanHoaSoSoi("+84 933 686 666")).toMatchObject({ digits: "0933686666", loai: "sim" });
    expect(chuanHoaSoSoi("84933686666")).toMatchObject({ digits: "0933686666", loai: "sim" });
  });

  it("nhận 9–12 số; 12 số là căn cước", () => {
    expect(chuanHoaSoSoi("933686666")).toMatchObject({ digits: "933686666", loi: null });
    expect(chuanHoaSoSoi("079 090 001 234")).toMatchObject({ digits: "079090001234", loai: "cccd", loi: null });
    expect(chuanHoaSoSoi("12345678901")).toMatchObject({ loi: null, loai: "khac" });
  });

  it("báo lỗi: rỗng, quá ngắn, quá dài, có chữ", () => {
    expect(chuanHoaSoSoi("").loi).toBeTruthy();
    expect(chuanHoaSoSoi("0933 686").loi).toMatch(/ít nhất 9/);
    expect(chuanHoaSoSoi("0933686666123").loi).toMatch(/Tối đa 12/);
    expect(chuanHoaSoSoi("0933abc666").loi).toMatch(/Chỉ nhập chữ số/);
  });
});

describe("nhận xét đuôi + năng lượng bù", () => {
  it("đuôi có hung → bù bằng cát hoá giải của hung nặng nhất ở đuôi", () => {
    // 4 số cuối 1248: 12 Tuyệt Mệnh, 24 Ngũ Quỷ, 48 Tuyệt Mệnh
    const nx = nhanXetDuoi("0909991248");
    expect(nx.hung).toEqual(["TuyệtMệnh", "NgũQuỷ"]);
    const bu = nangLuongBu("0909991248");
    expect(bu).toEqual({ nl: NL_META.TuyệtMệnh.hoaGiai, lyDo: "hoa-giai-duoi", hung: "TuyệtMệnh" });
    expect(bu.nl).toBe("SinhKhí");
  });

  it("đuôi sạch nhưng giữa dãy có hung → hoá giải hung đó", () => {
    // 0912006868: 12 Tuyệt Mệnh ở giữa
    expect(nangLuongBu("0912006868")).toMatchObject({ nl: "SinhKhí", lyDo: "hoa-giai", hung: "TuyệtMệnh" });
  });

  it("không có hung → giữ năng lượng chủ đạo cát", () => {
    // 0778886868: Thiên Y 4, Phục Vị 3, Diên Niên 1, không hung
    expect(nangLuongBu("0778886868")).toMatchObject({ nl: "ThiênY", lyDo: "giu-chu-dao", hung: null });
    // 0933686666 có 36 (Ngũ Quỷ) giữa dãy dù đuôi 6666 sạch → hoá giải bằng Thiên Y
    expect(nangLuongBu("0933686666")).toMatchObject({ nl: "ThiênY", lyDo: "hoa-giai", hung: "NgũQuỷ" });
  });

  it("căn cước bỏ ưu tiên đuôi, xét cả dãy", () => {
    // Họa Hại 3 cặp (23,32,23) ở đầu, Tuyệt Mệnh 1 cặp (12) ở đuôi
    const cccd = "023230000012";
    expect(nangLuongBu(cccd).lyDo).toBe("hoa-giai-duoi");
    expect(nangLuongBu(cccd, { uuTienDuoi: false })).toMatchObject({ nl: "PhụcVị", hung: "HọaHại" });
  });
});

describe("tham số năng lượng trên URL", () => {
  it("link sang /sim-phong-thuy mã hoá đúng id năng lượng", () => {
    expect(linkSimCoNangLuong("ThiênY")).toBe("/sim-phong-thuy?nlPhaiCo=Thi%C3%AAnY");
    expect(docDanhSachNangLuong(new URL("http://x" + linkSimCoNangLuong("ThiênY")).searchParams.get("nlPhaiCo"))).toEqual([
      "ThiênY",
    ]);
  });

  it("bỏ giá trị lạ, bỏ trùng, tối đa 5, nhận cả chuỗi NFD", () => {
    expect(docDanhSachNangLuong("ThiênY,xyz,ThiênY,SinhKhí")).toEqual(["ThiênY", "SinhKhí"]);
    expect(docDanhSachNangLuong("ThiênY".normalize("NFD"))).toEqual(["ThiênY"]);
    expect(
      docDanhSachNangLuong("SinhKhí,ThiênY,DiênNiên,PhụcVị,HọaHại,LụcSát"),
    ).toHaveLength(5);
    expect(docDanhSachNangLuong(null)).toEqual([]);
  });
});
