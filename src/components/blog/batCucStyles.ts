import type { LoaiCap } from "@/lib/batCucSoi";

/**
 * Màu chip cặp số Bát Cực — dùng chung cho ô soi, thẻ SIM và lưới 64 cặp để
 * cát/hung phân biệt bằng MÀU, không chỉ bằng chữ:
 *   cát   = vàng nhạt (gold)
 *   hung  = xám ấm (stone)
 *   trung = chỉ viền mờ
 */
export const CHIP_LOAI_CLASS: Record<LoaiCap, string> = {
  "cát": "border-gold/45 bg-gold/15 text-gold",
  hung: "border-stone-500/50 bg-stone-500/20 text-stone-300",
  trung: "border-border/70 bg-transparent text-muted-foreground",
};

/** Khung thẻ theo loại năng lượng (lưới 8 năng lượng). */
export const THE_LOAI_CLASS: Record<"cát" | "hung", string> = {
  "cát": "border-gold/35 bg-gold/[0.07]",
  hung: "border-stone-500/40 bg-stone-500/10",
};
