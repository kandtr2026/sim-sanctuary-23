"use client";

import type { ReactNode } from "react";
import { toast } from "sonner";
import { copyText } from "@/lib/copyText";

export const ZALO_HREF = "https://zalo.me/0933686666";
export const COPIED_TOAST = "Đã chép, dán vào Zalo";
const TOAST_MS = 2500;

/**
 * Nút Zalo gắn với một số cụ thể (task 26/12 mục D): chép sẵn câu vào clipboard,
 * hiện toast 2.5s, rồi để chính thẻ <a> mở Zalo ở tab mới.
 *
 * Cố ý là <a href="https://zalo.me/…"> thật, KHÔNG preventDefault: listener toàn
 * cục `useConversionTracker` ghi click theo selector `a[href^='https://zalo.me']`
 * và đọc `data-sim-number` — giữ dạng này là giữ tracking. `writeText` được gọi
 * đồng bộ trong handler (trước khi trình duyệt điều hướng) nên vẫn nằm trong
 * cử chỉ người dùng; Zalo không nhận nội dung soạn sẵn qua URL (#24).
 */
export default function HoldSimButton({
  message,
  simNumber,
  className,
  ariaLabel,
  children,
}: {
  message: string;
  simNumber: string;
  className?: string;
  ariaLabel?: string;
  children: ReactNode;
}) {
  const onClick = () => {
    void copyText(message).then((ok) => {
      if (ok) toast(COPIED_TOAST, { duration: TOAST_MS });
    });
  };

  return (
    <a
      href={ZALO_HREF}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      data-sim-number={simNumber}
      data-hold-sim=""
      aria-label={ariaLabel}
      className={className}
    >
      {children}
    </a>
  );
}
