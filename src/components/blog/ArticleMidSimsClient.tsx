"use client";

import { useRef, type MouseEvent } from "react";
import SIMCardNew from "@/components/SIMCardNew";
import type { NormalizedSIM } from "@/lib/simUtils";
import { isNoiBoDevice } from "@/lib/noiBoDevice";
import { simDigitsFromHref } from "@/lib/articleSplit";
import { classifySource } from "@/lib/trackingUtils";
import { getFirstTouchSource } from "@/lib/attribution";
import { deviceFromWidth, shouldSendSimCardClick, type SimCardClickBody } from "@/lib/simCardClick";

/**
 * Phần client của ArticleMidSims: lưới 4 thẻ + ghi lượt bấm thẻ.
 *
 * Tracking: bấm thẻ (link /sim/<số>) bắn gtag event `select_item` với
 * `item_list_id` = slug bài (nguồn) — cùng đường gtag mà useConversionTracker dùng.
 * KHÔNG gọi /api/track/click: route đó chỉ nhận cú bấm liên hệ zalo/call/messenger
 * (CONVERSION_TYPES) và ghi bảng conversion_clicks — lượt mở trang số không phải
 * chuyển đổi liên hệ, ghi vào đó sẽ làm sai bảng Chuyển đổi trong admin.
 *
 * Vòng 2 (27/12): thêm đếm RIÊNG — POST /api/track/sim-card (bảng sim_card_clicks)
 * với `{sim_number, block:'article_mid', page_path, source, device}`, `fetch`
 * keepalive để sống qua lần chuyển trang sang /sim/<số>; mỗi số tối đa 1 lần / 3
 * giây. GA `select_item` giữ nguyên.
 * Máy nội bộ không bắn cả hai (giống useConversionTracker). Lỗi nuốt êm.
 */
export default function ArticleMidSimsClient({
  source,
  sims,
  className = "my-8",
}: {
  source: string;
  sims: NormalizedSIM[];
  /** Khoảng cách ngoài; trang dùng `space-y-*` truyền "" để khỏi cộng dồn. */
  className?: string;
}) {
  // Mốc gửi gần nhất theo từng số (throttle 3s/số) — sống theo lượt mở trang.
  const lastSentRef = useRef<Map<string, number>>(new Map());

  const onClickCapture = (e: MouseEvent<HTMLElement>) => {
    try {
      const a = (e.target as Element | null)?.closest?.("a[href^='/sim/']");
      const simNumber = simDigitsFromHref(a?.getAttribute("href") ?? null);
      if (!simNumber || isNoiBoDevice()) return;
      const sim = sims.find((s) => s.rawDigits === simNumber);
      window.gtag?.("event", "select_item", {
        item_list_id: source,
        item_list_name: "Chọn số đẹp MobiFone",
        position: "article-mid",
        sim_number: simNumber,
        items: [{ item_id: simNumber, item_name: simNumber, price: sim?.price, item_list_id: source }],
      });
      if (shouldSendSimCardClick(lastSentRef.current, simNumber)) {
        const body: SimCardClickBody = {
          sim_number: simNumber,
          block: "article_mid",
          page_path: window.location.pathname,
          // Nguồn lần vào đầu (usePageVisitTracker chốt) — cùng cách useConversionTracker.
          source: (getFirstTouchSource() ?? classifySource(document.referrer)).source,
          device: deviceFromWidth(window.innerWidth),
        };
        void fetch("/api/track/sim-card", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          keepalive: true,
        }).catch(() => {
          /* best-effort */
        });
      }
    } catch {
      /* theo dõi không bao giờ làm hỏng cú bấm */
    }
  };

  return (
    // not-prose: giữ style riêng của khối khi nằm trong `.article-prose`.
    <section
      aria-label="Chọn số đẹp MobiFone"
      data-article-mid-sims={source}
      onClickCapture={onClickCapture}
      className={`not-prose rounded-xl border border-gold/30 bg-card p-3 md:p-4 ${className}`}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-base font-bold text-primary md:text-lg">Chọn số đẹp MobiFone</p>
        <a
          href="/"
          className="whitespace-nowrap text-sm font-medium text-gold underline-offset-2 hover:underline"
        >
          Xem kho số
        </a>
      </div>
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3">
        {sims.map((s) => (
          <div key={s.id} className="min-w-0">
            <SIMCardNew sim={s} hideZalo />
          </div>
        ))}
      </div>
    </section>
  );
}
