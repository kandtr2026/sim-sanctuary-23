"use client";

import { useState } from "react";
import SIMCardNew from "@/components/SIMCardNew";
import type { NormalizedSIM } from "@/lib/simUtils";

/**
 * Lưới gợi ý số trên /sim/*: hiện `initial` thẻ đầu + nút "Xem thêm" mở phần còn
 * lại TẠI CHỖ (task 26/12 mục E). Thẻ ẩn vẫn nằm trong HTML (chỉ `hidden`) nên
 * crawler vẫn đi theo link /sim/<số> của chúng. Thẻ chỉ còn 1 link (tới trang
 * số), không có nút Zalo riêng.
 */
export default function ExpandableSimGrid({
  sims,
  initial = 4,
}: {
  sims: NormalizedSIM[];
  initial?: number;
}) {
  const [open, setOpen] = useState(false);
  if (sims.length === 0) return null;
  const hasMore = sims.length > initial;

  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3 lg:grid-cols-4">
        {sims.map((s, i) => (
          <div key={s.id} className={!open && i >= initial ? "hidden" : undefined}>
            <SIMCardNew sim={s} hideZalo />
          </div>
        ))}
      </div>
      {hasMore && !open && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="min-h-11 rounded-lg border border-border bg-secondary/40 px-6 text-sm font-semibold text-foreground transition hover:border-gold/50"
          >
            Xem thêm
          </button>
        </div>
      )}
    </>
  );
}
