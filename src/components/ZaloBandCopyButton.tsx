"use client";

import { MessageCircle } from "lucide-react";
import { toast } from "sonner";

const ZALO_URL = "https://zalo.me/0933686666";

/**
 * Nút "Nhận 5 số hợp ngân sách qua Zalo" trên thẻ dải giá của /sim-gia.
 *
 * Zalo không nhận nội dung soạn sẵn qua URL (link zalo.me có query còn bị báo
 * "page doesn't exist" — xem useConversionTracker), nên: chép câu hỏi vào
 * clipboard rồi để thẻ <a> mở Zalo ở tab mới, kèm toast nhắc dán.
 *
 * Cố ý là thẻ <a href="https://zalo.me/…"> thật, KHÔNG preventDefault: listener
 * toàn cục `useConversionTracker` ghi click Zalo theo selector
 * `a[href^='https://zalo.me']`, nên giữ nguyên dạng này là giữ tracking.
 */
const copyText = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* rơi xuống fallback */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
};

interface ZaloBandCopyButtonProps {
  /** Nhãn dải đúng luật Ađ / Bđ, vd "1.000.000đ / 3.000.000đ". */
  bandLabel: string;
  /** Thẻ nền tối (dải cao cấp) → đổi màu nút cho đủ tương phản. */
  dark?: boolean;
}

export default function ZaloBandCopyButton({ bandLabel, dark = false }: ZaloBandCopyButtonProps) {
  const message = `Em cần sim Mobifone tầm ${bandLabel}, gửi giúp em 5 số đẹp`;

  const onClick = () => {
    void copyText(message).then((ok) => {
      if (ok) toast.success("Đã chép tin nhắn, dán vào Zalo để gửi");
      else toast(`Nhắn Zalo: "${message}"`);
    });
  };

  return (
    <a
      href={ZALO_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={`mt-3 inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
        dark
          ? "border-gold/50 text-gold hover:bg-gold hover:text-header-bg"
          : "border-sky-500/50 text-sky-600 hover:bg-sky-50"
      }`}
    >
      <MessageCircle className="h-4 w-4" aria-hidden="true" />
      Nhận 5 số hợp ngân sách qua Zalo
    </a>
  );
}
