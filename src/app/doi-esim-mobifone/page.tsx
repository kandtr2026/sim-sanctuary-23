import type { Metadata } from "next";
import { buildArticle, buildBreadcrumb, BASE_URL } from "@/lib/seo";
import { InternalLinkGrid, QuickAnswerBox, SeoCtaBox } from "@/components/seo/SeoBlocks";

const PATH = "/doi-esim-mobifone";
const TITLE = "Đổi eSIM MobiFone ở đâu gần đây?";
const DESCRIPTION = "Đổi eSIM MobiFone tại 43A Đường số 9, Phường Tân Hưng, Quận 7, TP.HCM. Mở cửa 8:00–17:00 từ Thứ 2 đến Thứ 7, nghỉ Chủ nhật.";
const STORE_TEL = "tel:+84938868868";
const STORE_ZALO = "https://zalo.me/0938868868";
const MOBIFONE_STORE_FINDER = "https://www.mobifone.vn/ho-tro-khach-hang/vi-tri-cua-hang";
const STEPS = ["Giữ eSIM trên máy cũ khi chưa có QR mới.", "Mang CCCD của chủ thuê bao và điện thoại hỗ trợ eSIM đến cửa hàng để được cấp lại eSIM.", "Kết nối điện thoại mới với Wi-Fi và quét QR mới."];
const STEP_NOTE = "Lưu ý: Mã QR eSIM thường chỉ dùng được một lần.";

export const revalidate = 3600;
export const metadata: Metadata = { title: { absolute: TITLE }, description: DESCRIPTION, alternates: { canonical: `${BASE_URL}${PATH}` }, openGraph: { type: "article", title: TITLE, description: DESCRIPTION, url: `${BASE_URL}${PATH}` } };

const faqs = [
  { q: "Làm eSIM MobiFone ở đâu gần đây?", a: "Quý khách có thể đến đại lý MobiFone Viễn Thông Nam Khang tại 43A Đường số 9, Phường Tân Hưng, Quận 7, TP.HCM. Đại lý mở cửa từ 8:00 đến 17:00, Thứ 2 đến Thứ 7; Chủ nhật nghỉ. Quý khách có thể gọi hoặc nhắn Zalo 0938.868.868. Nếu ở xa Quận 7, Quý khách tra mục \"Tìm kiếm cửa hàng\" trên mobifone.vn hoặc gọi 1556." },
  { q: "Chuyển eSIM MobiFone từ máy này sang máy khác thế nào?", a: "Quý khách cần cấp lại eSIM để có QR mới. Không xóa eSIM trên máy cũ khi chưa có QR mới. Sau đó, kết nối máy mới với Wi-Fi để quét QR." },
  { q: "Đổi eSIM MobiFone cần mang gì?", a: "Quý khách mang CCCD của chủ thuê bao và điện thoại hỗ trợ eSIM. Quý khách cần Wi-Fi để quét QR." },
  { q: "Đổi eSIM MobiFone sang máy mới có dùng lại QR cũ được không?", a: "Nhiều trường hợp mã QR eSIM chỉ dùng một lần. Khi đổi sang máy mới, khách hàng thường cần cấp lại eSIM hoặc xác nhận lại thông tin chính chủ trước khi kích hoạt." },
  { q: "Đổi eSIM MobiFone online được không?", a: "Một số thao tác có thể kiểm tra trước qua online, nhưng việc cấp/đổi eSIM có thể yêu cầu xác thực chính chủ. Khách hàng nên nhắn Zalo để được kiểm tra tình trạng thuê bao trước." },
  { q: "Đổi eSIM sang SIM vật lý MobiFone được không?", a: "Có thể xử lý theo tình trạng thuê bao và quy định hiện hành. Cần chuẩn bị CCCD chính chủ và kiểm tra số trước khi làm thủ tục." },
];
const faqJsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) };
const articleJsonLd = buildArticle({ headline: TITLE, description: DESCRIPTION, path: PATH, datePublished: "2026-10-06T11:10:00+07:00", dateModified: "2026-12-17T08:30:00+07:00", image: `${BASE_URL}/share-banner.png` });
const breadcrumbJsonLd = buildBreadcrumb([{ name: "Trang chủ", path: "/" }, { name: "Đổi eSIM MobiFone", path: PATH }]);

export default function DoiEsimMobifonePage() {
  return (
    <>
      <main className="container mx-auto px-4 py-8">
        <article className="mx-auto max-w-4xl space-y-8">
          <header>
            <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-gold">Dịch vụ eSIM</p>
            <h1 className="text-2xl font-bold leading-tight text-primary md:text-4xl">Đổi eSIM MobiFone ở đâu? Cần chuẩn bị gì trước khi đổi?</h1>
            <p className="mt-4 text-base leading-7 text-body">Người dùng thường tìm “đổi eSIM MobiFone ở đâu”, “đổi eSIM sang máy mới”, “đổi eSIM online” khi vừa mua máy mới hoặc eSIM bị lỗi. Dưới đây là checklist thực tế để tránh mất sóng, mất OTP.</p>
          </header>
          <QuickAnswerBox primaryHref="/doi-esim-mobifone-quan-7" primaryLabel="Đổi eSIM tại Quận 7" secondaryHref="/esim-mobifone" secondaryLabel="Tìm hiểu eSIM MobiFone">
            <p><strong>Đổi eSIM MobiFone</strong> nên thực hiện tại điểm hỗ trợ có xác thực thông tin chính chủ. Trước khi đổi, khách hàng cần chuẩn bị CCCD, giữ máy cũ nếu còn dùng được và không xóa eSIM hiện tại nếu chưa có mã mới.</p>
          </QuickAnswerBox>
          <section id="doi-esim-gan-day" className="rounded-2xl border border-gold/40 bg-card p-5 text-body">
            <h2 className="text-xl font-bold text-foreground">Làm eSIM MobiFone gần đây ở Quận 7</h2>
            <p className="mt-2 leading-7">Quý khách có thể đến đại lý MobiFone Viễn Thông Nam Khang tại 43A Đường số 9, Phường Tân Hưng, Quận 7, TP.HCM. Đại lý mở cửa từ 8:00 đến 17:00, Thứ 2 đến Thứ 7; Chủ nhật nghỉ.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={STORE_TEL} className="inline-flex min-h-[44px] items-center rounded-lg bg-gold px-5 py-2 font-bold text-header-bg hover:bg-gold-light">Gọi 0938.868.868</a>
              <a href={STORE_ZALO} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center rounded-lg border border-border px-5 py-2 font-semibold text-foreground hover:bg-muted">Nhắn Zalo cửa hàng</a>
              <a href="/diem-giao-dich-mobifone-quan-7" className="inline-flex min-h-[44px] items-center rounded-lg border border-border px-5 py-2 font-semibold text-foreground hover:bg-muted">Xem bản đồ chỉ đường</a>
            </div>
            <p className="mt-4 text-sm leading-6">Nếu ở xa Quận 7, Quý khách tra mục <a href={MOBIFONE_STORE_FINDER} target="_blank" rel="noopener noreferrer" className="underline">“Tìm kiếm cửa hàng”</a> trên mobifone.vn hoặc gọi 1556.</p>
          </section>
          <section id="chuyen-esim-may-moi" className="space-y-3 text-body">
            <h2 className="text-xl font-bold text-foreground">Cách chuyển eSIM MobiFone sang máy khác</h2>
            <ol className="list-decimal space-y-2 pl-5 leading-7">
              {STEPS.map((s) => <li key={s}>{s}</li>)}
            </ol>
            <p className="text-sm leading-6"><strong>{STEP_NOTE}</strong></p>
          </section>
          <section className="space-y-3 text-body">
            <h2 className="text-xl font-bold text-foreground">1. Checklist trước khi đổi eSIM</h2>
            <ol className="list-decimal space-y-2 pl-5 leading-7">
              <li>Kiểm tra số MobiFone đang đứng tên ai, còn hoạt động hai chiều không.</li>
              <li>Chuẩn bị CCCD bản gốc trùng thông tin thuê bao.</li>
              <li>Đảm bảo điện thoại mới có hỗ trợ eSIM và còn kết nối Wi-Fi khi quét QR.</li>
              <li>Sao lưu dữ liệu, không xóa eSIM cũ trước khi được hướng dẫn.</li>
            </ol>
          </section>
          <section className="space-y-3 text-body">
            <h2 className="text-xl font-bold text-foreground">2. Các trường hợp cần đổi/cấp lại eSIM</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {["Đổi iPhone/Android sang máy mới", "eSIM mất sóng hoặc lỗi cấu hình", "Muốn chuyển eSIM về SIM vật lý", "Mất điện thoại cần bảo toàn số"].map((item) => <div key={item} className="rounded-xl border border-border bg-card p-4 text-sm leading-6">{item}</div>)}
            </div>
          </section>
          <SeoCtaBox title="Nhắn Zalo kiểm tra thủ tục đổi eSIM" description="Gửi số MobiFone, dòng máy đang dùng và nhu cầu đổi sang máy mới/cấp lại. Đội Chọn Số MobiFone kiểm tra trước để khách không phải đi lại nhiều lần." />
          <section>
            <h2 className="mb-4 text-xl font-bold text-foreground">Câu hỏi thường gặp khi đổi eSIM MobiFone</h2>
            <div className="space-y-3">{faqs.map((item) => <details key={item.q} className="rounded-xl border border-border bg-card p-4"><summary className="cursor-pointer font-semibold text-foreground">{item.q}</summary><p className="mt-3 text-sm leading-6 text-body">{item.a}</p></details>)}</div>
          </section>
          <InternalLinkGrid links={[{ href: "/doi-esim-mobifone-quan-7", label: "Đổi eSIM MobiFone Quận 7", desc: "Điểm hỗ trợ gần Tân Hưng, Him Lam, Phú Mỹ Hưng." }, { href: "/esim-mobifone", label: "eSIM MobiFone", desc: "Giải thích eSIM, 5G, lỗi thường gặp." }, { href: "/diem-giao-dich-mobifone-quan-7", label: "MobiFone gần đây Quận 7", desc: "Địa chỉ, giờ mở cửa, chỉ đường Google Maps." }, { href: "/tin-tuc/kiem-tra-sim-chinh-chu-mobifone", label: "Kiểm tra SIM chính chủ", desc: "Xác nhận thông tin thuê bao trước khi đổi eSIM." }]} />
        </article>
      </main>
      {[articleJsonLd, breadcrumbJsonLd, faqJsonLd].map((json, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }} />)}
    </>
  );
}
