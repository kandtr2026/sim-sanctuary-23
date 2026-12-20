import { MessageCircle, Phone, ShieldCheck, Store, Truck, UserCheck } from "lucide-react";

/**
 * Khối "Cam kết" trang chủ — đặt NGAY SAU lưới SIM (SimBrowser) để không đẩy thẻ
 * SIM đầu tiên xuống. Server Component, render tĩnh.
 *
 * Toàn bộ câu chữ lấy nguyên văn từ bản Terra viết, A Khoa duyệt 19/12/2026 —
 * không tự sửa chữ. Hai nút là <a href> thường để listener tracking toàn cục
 * (useConversionTracker) tự bắt tel:/zalo.me; KHÔNG thêm query vào link zalo.me.
 */
const COMMITMENTS = [
  {
    icon: Truck,
    title: "Giao miễn phí nội thành",
    text: "Giao sim nội thành TP.HCM trong 30 phút, miễn phí giao.",
  },
  {
    icon: ShieldCheck,
    title: "Kiểm tra trước khi trả tiền",
    text: "Quý khách nhận sim, kiểm tra đúng số và thông tin chính chủ rồi mới trả tiền.",
  },
  {
    icon: UserCheck,
    title: "Đăng ký chính chủ tận nơi",
    text: "Nhân viên đến tận nơi hỗ trợ đăng ký, Quý khách không cần ra cửa hàng.",
  },
  {
    icon: Store,
    title: "Đại lý MobiFone chính thức",
    text: "MobiFone Nam Khang là đại lý chính thức, có cửa hàng tại Quận 7, TP.HCM.",
  },
];

const STEPS = [
  { title: "Chọn và giữ số", text: "Chọn số trên web, nhắn Zalo 0933.686.666 để giữ số." },
  { title: "Nhận sim tận nơi", text: "Giao sim nội thành TP.HCM trong 30 phút, miễn phí giao." },
  { title: "Kiểm tra và thanh toán", text: "Kiểm tra số, đăng ký chính chủ rồi trả tiền." },
];

export default function ServiceCommitments() {
  return (
    <section
      aria-labelledby="cam-ket-dich-vu"
      className="mb-8 rounded-xl border border-border bg-card p-4 shadow-card md:p-6"
    >
      <h2
        id="cam-ket-dich-vu"
        className="mb-1 flex items-center gap-3 text-lg font-bold text-primary md:text-2xl"
      >
        <span aria-hidden className="h-6 w-1 rounded-full bg-primary md:h-8" />
        Cam kết từ MobiFone Nam Khang
      </h2>
      <p className="mb-4 text-sm text-muted-foreground md:mb-5">
        Thông tin giao sim và hỗ trợ đăng ký dành cho Quý khách.
      </p>

      <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">
        {COMMITMENTS.map((item) => (
          <li key={item.title} className="rounded-lg bg-secondary/40 p-3 md:p-4">
            <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 md:h-9 md:w-9">
              <item.icon aria-hidden className="h-4 w-4 text-primary md:h-5 md:w-5" />
            </div>
            <p className="text-sm font-semibold leading-snug text-foreground">{item.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground md:text-sm">{item.text}</p>
          </li>
        ))}
      </ul>

      <h3 className="mb-3 mt-5 text-base font-bold text-foreground md:mt-6 md:text-lg">
        Các bước mua sim
      </h3>
      <ol className="grid list-none gap-2.5 md:grid-cols-3 md:gap-4">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex items-start gap-3 rounded-lg border border-border/60 p-3">
            <span
              aria-hidden
              className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
            >
              {index + 1}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">{step.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground md:text-sm">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <a
          href="https://zalo.me/0933686666"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 text-sm font-bold text-white transition hover:bg-sky-600"
        >
          <MessageCircle aria-hidden className="h-4 w-4" />
          Nhắn Zalo giữ số
        </a>
        <a
          href="tel:0938868868"
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-gold/40 bg-gold/10 px-4 text-sm font-bold tabular-nums text-gold transition hover:border-gold"
        >
          <Phone aria-hidden className="h-4 w-4" />
          0938.868.868
        </a>
      </div>
    </section>
  );
}
