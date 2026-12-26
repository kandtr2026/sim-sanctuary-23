"use client";

import { useEffect, useState } from "react";
import { MessageCircle, Phone } from "lucide-react";
import HoldSimButton from "./HoldSimButton";

const CALL_HREF = "tel:0933686666";

/**
 * Thanh đáy mobile RIÊNG của trang /sim/<số> (thay thanh chung StickyCtaBottomBar,
 * thanh chung tự ẩn trên các trang này). Cao 60px + safe-area (≤ 64px theo task).
 * Ẩn khi cụm CTA ở đầu trang (#sim-hero-cta) còn trên màn hình, như thanh cũ.
 *
 *   - số còn hàng: "<số> · <giá>" + nút "Giữ số" + nút gọi nhỏ
 *   - số đã bán:   nút "Tìm số giống <số>" + nút gọi nhỏ
 */
export default function SimStickyBar({
  simNumber,
  message,
  summary,
  actionLabel,
}: {
  simNumber: string;
  message: string;
  /** "<số định dạng> · <giá>" — bỏ trống trên trang số đã bán. */
  summary?: string;
  actionLabel: string;
}) {
  const [heroVisible, setHeroVisible] = useState(true);

  useEffect(() => {
    const target = document.getElementById("sim-hero-cta");
    if (!target) {
      setHeroVisible(false);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setHeroVisible(entry.isIntersecting), {
      threshold: 0,
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      id="sticky-cta-bottom"
      data-sim-number={simNumber}
      inert={heroVisible}
      className="fixed bottom-0 left-0 right-0 z-[70] flex items-center gap-2 px-3 transition-transform duration-200 md:hidden"
      style={{
        backgroundColor: "hsl(var(--header-bg))",
        paddingTop: 8,
        paddingBottom: "calc(8px + env(safe-area-inset-bottom, 0px))",
        boxShadow: "0 -2px 10px rgba(0,0,0,0.3)",
        transform: heroVisible ? "translateY(100%)" : "translateY(0)",
      }}
    >
      {summary && (
        <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-[#F3EBDD]">{summary}</span>
      )}
      <HoldSimButton
        message={message}
        simNumber={simNumber}
        className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-gold px-4 text-sm font-bold text-header-bg ${
          summary ? "shrink-0" : "min-w-0 flex-1"
        }`}
      >
        <MessageCircle aria-hidden className="h-4 w-4 shrink-0" />
        <span className="truncate">{actionLabel}</span>
      </HoldSimButton>
      <a
        href={CALL_HREF}
        aria-label="Gọi 0933.686.666"
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-primary-foreground/25 bg-primary-foreground/10 text-primary-foreground"
      >
        <Phone aria-hidden className="h-4 w-4" />
      </a>
    </div>
  );
}
