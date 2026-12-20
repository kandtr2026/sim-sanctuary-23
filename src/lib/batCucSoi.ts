// ============================================================================
// SOI BÁT CỰC — hàm thuần cho ô soi số đầu bài /tin-tuc/bat-cuc-linh-so-la-gi
// và bảng SIM "đuôi không hung" trong bài. Chỉ dựng TRÊN engine `batCuc.ts`
// (bảng 64 cặp, NL_META, hoaGiai) — không có bảng cặp số thứ hai ở đây.
// Chạy được cả server (lọc kho) lẫn client (ô soi), không gọi API.
// ============================================================================

import {
  NL_HUNG,
  NL_META,
  NL_ORDER,
  nangLuongCuaCap,
  phanTichBatCuc,
  tachCap,
  type BatCucResult,
  type NangLuong,
} from "@/lib/batCuc";

export type LoaiCap = "cát" | "hung" | "trung";

/** Cặp số → cát / hung / trung tính (cặp chứa 0 hoặc 5 không thuộc năng lượng nào). */
export const loaiCuaCap = (cap: string): LoaiCap => {
  const nl = nangLuongCuaCap(cap);
  return nl ? NL_META[nl].loai : "trung";
};

/** 3 cặp chồng lấn của 4 số cuối: "0933686666" → ["66","66","66"]. */
export const capDuoi = (digits: string): string[] =>
  tachCap(digits.replace(/\D/g, "").slice(-4));

/**
 * 4 số cuối KHÔNG có cặp hung (Họa Hại / Lục Sát / Ngũ Quỷ / Tuyệt Mệnh).
 * Cặp trung tính (chứa 0/5) cho qua. Dãy ngắn hơn 4 số → false.
 */
export const duoiKhongHung = (digits: string): boolean => {
  const d = digits.replace(/\D/g, "");
  if (d.length < 4) return false;
  return capDuoi(d).every((cap) => loaiCuaCap(cap) !== "hung");
};

/** Giữ các SIM có 4 số cuối không cặp hung (giữ nguyên thứ tự đầu vào). */
export const locSimDuoiKhongHung = <T extends { rawDigits: string; displayNumber?: string }>(
  sims: T[],
): T[] =>
  sims.filter((s) => duoiKhongHung(s.rawDigits || s.displayNumber || ""));

/**
 * Rút `limit` phần tử cách đều trong `pool` (đã sắp giá tăng dần) để danh sách
 * có cả số rẻ nhất lẫn số tầm trên, vẫn giữ thứ tự. Không trùng phần tử.
 */
export const rutMauCachDeu = <T>(pool: T[], limit: number): T[] => {
  if (limit <= 0) return [];
  if (pool.length <= limit) return pool;
  if (limit === 1) return [pool[0]];
  const idx = new Set<number>();
  for (let i = 0; i < limit; i++) {
    idx.add(Math.min(pool.length - 1, Math.round((i * (pool.length - 1)) / (limit - 1))));
  }
  return [...idx].sort((a, b) => a - b).map((i) => pool[i]);
};

/**
 * Đuôi cát dự phòng khi kho đuôi chính (vd 68/86) lọc xong còn quá ít: các cặp
 * Sinh Khí, Thiên Y, Diên Niên — lấy thẳng từ engine, không gõ tay.
 */
export const DUOI_CAT_DU_PHONG: string[] = (["SinhKhí", "ThiênY", "DiênNiên"] as NangLuong[]).flatMap(
  (nl) => NL_META[nl].pairs,
);

// ────────────────────────────────────────────────────────────────────────────
// Ô SOI: chuẩn hoá input
// ────────────────────────────────────────────────────────────────────────────

export const SO_CHU_SO_MIN = 9;
export const SO_CHU_SO_MAX = 12;

export type LoaiDaySo = "sim" | "cccd" | "khac";

export interface KetQuaChuanHoa {
  digits: string;
  loai: LoaiDaySo;
  /** null = hợp lệ, soi được. */
  loi: string | null;
}

/**
 * Chuẩn hoá dãy khách gõ: bỏ dấu chấm, khoảng trắng, gạch, ngoặc; "+84"/"84…"
 * (11 số) về đầu 0. Nhận 9–12 chữ số (SIM 10 số, căn cước 12 số). Có chữ cái
 * thì báo lỗi thay vì lặng lẽ bỏ đi — tránh soi nhầm một dãy khác.
 */
export const chuanHoaSoSoi = (input: string): KetQuaChuanHoa => {
  const raw = (input ?? "").trim();
  if (!raw) return { digits: "", loai: "khac", loi: "Quý khách nhập dãy số cần soi." };
  if (/[^\d\s.\-+()/,_]/.test(raw)) {
    return { digits: "", loai: "khac", loi: "Chỉ nhập chữ số. Dấu chấm, khoảng trắng được chấp nhận." };
  }

  let digits = raw.replace(/\D/g, "");
  if (raw.startsWith("+84") || (digits.length === 11 && digits.startsWith("84"))) {
    digits = "0" + digits.replace(/^84/, "");
  }

  if (digits.length < SO_CHU_SO_MIN) {
    return { digits, loai: "khac", loi: "Cần ít nhất 9 chữ số. SIM có 10 số, căn cước có 12 số." };
  }
  if (digits.length > SO_CHU_SO_MAX) {
    return { digits, loai: "khac", loi: "Tối đa 12 chữ số (số căn cước)." };
  }

  const loai: LoaiDaySo =
    digits.length === 12 ? "cccd" : digits.length === 10 && digits.startsWith("0") ? "sim" : "khac";
  return { digits, loai, loi: null };
};

// ────────────────────────────────────────────────────────────────────────────
// Ô SOI: nhận xét 4 số cuối + năng lượng cần bù
// ────────────────────────────────────────────────────────────────────────────

/** Hung nặng dần theo bài viết: Họa Hại < Lục Sát < Ngũ Quỷ < Tuyệt Mệnh. */
const doNangHung = (nl: NangLuong): number => NL_HUNG.indexOf(nl);

export interface NhanXetDuoi {
  caps: { cap: string; nl: NangLuong | null; loai: LoaiCap }[];
  /** Năng lượng hung ở 3 cặp cuối, không trùng, nặng nhất trước. */
  hung: NangLuong[];
  soCat: number;
  soTrung: number;
}

export const nhanXetDuoi = (digits: string): NhanXetDuoi => {
  const caps = capDuoi(digits).map((cap) => {
    const nl = nangLuongCuaCap(cap);
    return { cap, nl, loai: loaiCuaCap(cap) };
  });
  const hung = [...new Set(caps.filter((c) => c.loai === "hung").map((c) => c.nl as NangLuong))].sort(
    (a, b) => doNangHung(b) - doNangHung(a),
  );
  return {
    caps,
    hung,
    soCat: caps.filter((c) => c.loai === "cát").length,
    soTrung: caps.filter((c) => c.loai === "trung").length,
  };
};

export type LyDoBu = "hoa-giai-duoi" | "hoa-giai" | "giu-chu-dao" | "mac-dinh";

export interface NangLuongBu {
  nl: NangLuong;
  lyDo: LyDoBu;
  /** Năng lượng hung được hoá giải (khi lyDo là hoá giải). */
  hung: NangLuong | null;
}

/**
 * Năng lượng cát nên tìm ở SIM mới, theo thứ tự ưu tiên:
 *  1. Có hung ở 4 số cuối → cát hoá giải của hung NẶNG NHẤT ở đuôi
 *     (bỏ qua bước này với số căn cước: `uuTienDuoi = false`).
 *  2. Có hung trong dãy → cát hoá giải của hung xuất hiện nhiều nhất (hoà thì nặng hơn).
 *  3. Không hung, chủ đạo là cát → giữ đúng năng lượng chủ đạo đó.
 *  4. Còn lại (dãy toàn cặp trung tính) → Thiên Y.
 */
export const nangLuongBu = (
  digits: string,
  { uuTienDuoi = true, ketQua }: { uuTienDuoi?: boolean; ketQua?: BatCucResult } = {},
): NangLuongBu => {
  const d = digits.replace(/\D/g, "");
  const r = ketQua ?? phanTichBatCuc(d);
  const duoi = nhanXetDuoi(d);

  if (uuTienDuoi && duoi.hung.length > 0) {
    const hung = duoi.hung[0];
    return { nl: NL_META[hung].hoaGiai as NangLuong, lyDo: "hoa-giai-duoi", hung };
  }

  const hungTrongDay = NL_HUNG.filter((nl) => r.counts[nl] > 0).sort(
    (a, b) => r.counts[b] - r.counts[a] || doNangHung(b) - doNangHung(a),
  );
  if (hungTrongDay.length > 0) {
    const hung = hungTrongDay[0];
    return { nl: NL_META[hung].hoaGiai as NangLuong, lyDo: "hoa-giai", hung };
  }

  if (r.chuDao && NL_META[r.chuDao].loai === "cát") {
    return { nl: r.chuDao, lyDo: "giu-chu-dao", hung: null };
  }
  return { nl: "ThiênY", lyDo: "mac-dinh", hung: null };
};

/** Link sang /sim-phong-thuy đã lọc sẵn "phải có" năng lượng này (tool đọc param). */
export const linkSimCoNangLuong = (nl: NangLuong): string =>
  `/sim-phong-thuy?nlPhaiCo=${encodeURIComponent(nl)}`;

/** Đọc danh sách năng lượng hợp lệ từ chuỗi "A,B" (≤5, bỏ giá trị lạ). */
export const docDanhSachNangLuong = (raw: string | null | undefined): NangLuong[] => {
  if (!raw) return [];
  const valid = new Set<string>(NL_ORDER);
  return [
    ...new Set(
      raw
        .split(",")
        .map((s) => s.trim().normalize("NFC"))
        .filter((s): s is NangLuong => valid.has(s)),
    ),
  ].slice(0, 5);
};
