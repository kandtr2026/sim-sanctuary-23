import type { Metadata } from "next";
import TimSimTheoYeuCauForm from "./TimSimTheoYeuCauForm";
import { BASE_URL } from "@/lib/seo";

const path = "/tim-sim-theo-yeu-cau";
export const metadata: Metadata = {
  title: "Tìm SIM MobiFone Theo Yêu Cầu | Chọn Đầu Số, Đuôi Số, Ngân Sách",
  description: "Gửi đầu số, dạng số, đuôi số và ngân sách để Chọn Số MobiFone kiểm tra kho, tư vấn số phù hợp qua Zalo.",
  alternates: { canonical: `${BASE_URL}${path}` },
  openGraph: { title: "Tìm SIM MobiFone theo yêu cầu", url: `${BASE_URL}${path}` },
};

export default function TimSimTheoYeuCauPage() {
 return <main className="container mx-auto px-4 py-8 pb-28"><article className="mx-auto max-w-4xl space-y-7">
  <header className="rounded-2xl bg-primary px-6 py-8 text-white md:px-10 md:py-12"><p className="text-sm font-semibold uppercase tracking-wide text-gold">Kiểm tra kho theo nhu cầu</p><h1 className="mt-3 text-3xl font-bold leading-tight md:text-5xl">Tìm SIM MobiFone theo yêu cầu</h1><p className="mt-4 max-w-2xl text-base leading-7 text-white/85">Chọn đầu số, dạng số hoặc đuôi số và ngân sách. Chúng tôi kiểm tra số đang có trong kho trước khi tư vấn, không cần khách tự lọc hàng nghìn số.</p></header>
  <section className="grid gap-4 md:grid-cols-3"><div className="rounded-xl border border-border bg-card p-5"><b className="text-primary">1. Gửi yêu cầu</b><p className="mt-2 text-sm leading-6 text-body">Đầu số, số lặp, ngày sinh hoặc mục đích dùng.</p></div><div className="rounded-xl border border-border bg-card p-5"><b className="text-primary">2. Kiểm tra kho</b><p className="mt-2 text-sm leading-6 text-body">Chỉ đề xuất số còn khả dụng tại thời điểm tư vấn.</p></div><div className="rounded-xl border border-border bg-card p-5"><b className="text-primary">3. Giữ số phù hợp</b><p className="mt-2 text-sm leading-6 text-body">Chốt qua Zalo sau khi khách xem số và giá.</p></div></section>
  <TimSimTheoYeuCauForm />
  <section className="rounded-2xl border border-border bg-card p-6"><h2 className="text-xl font-bold text-foreground">Lưu ý khi tìm SIM theo yêu cầu</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-body"><li>Kho biến động liên tục; số chỉ được xác nhận khi nhân viên kiểm tra trực tiếp.</li><li>Tư vấn miễn phí, minh bạch số và giá trước khi khách quyết định.</li><li>Không có mẫu số chung cho mọi nhu cầu; Chọn Số MobiFone tư vấn theo từng trường hợp.</li></ul></section>
 </article></main>;
}
