import type { Metadata } from "next";
import { buildArticle, buildBreadcrumb, BASE_URL } from "@/lib/seo";
import { InternalLinkGrid, QuickAnswerBox, SeoCtaBox } from "@/components/seo/SeoBlocks";
import ArticleMidSims from "@/components/blog/ArticleMidSims";

const PATH = "/lam-lai-sim-mobifone";
const TITLE = "Làm lại SIM MobiFone ở đâu gần nhất?";
const DESCRIPTION = "Làm lại SIM MobiFone tại 43A Đường số 9, Phường Tân Hưng, Quận 7, TP.HCM. Mở cửa 8:00–17:00 từ Thứ 2 đến Thứ 7, Chủ nhật nghỉ.";
const STORE_ZALO = "https://zalo.me/0938868868";
const STORE_TEL = "tel:+84938868868";
const MOBIFONE_STORE_FINDER = "https://www.mobifone.vn/ho-tro-khach-hang/vi-tri-cua-hang";
const WHERE_POINTS = [
  "Địa chỉ: 43A Đường số 9, Phường Tân Hưng, Quận 7, TP.HCM.",
  "Giờ mở cửa: 8:00–17:00 từ Thứ 2 đến Thứ 7; Chủ nhật nghỉ.",
  "Mang theo: CCCD của chủ thuê bao.",
];

export const revalidate = 3600;
export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${BASE_URL}${PATH}` },
  openGraph: { type: "article", title: TITLE, description: DESCRIPTION, url: `${BASE_URL}${PATH}` },
};

const faqs = [
  { q: "Làm lại SIM MobiFone ở đâu gần nhất?", a: "Tại Quận 7, Quý khách có thể đến đại lý Viễn Thông Nam Khang, 43A Đường số 9, Phường Tân Hưng. Nếu ở nơi khác, Quý khách tra cửa hàng gần nhất tại mục “Tìm kiếm cửa hàng” trên mobifone.vn." },
  { q: "Làm lại SIM MobiFone mất bao lâu?", a: "SIM thường được làm lại ngay tại quầy khi giấy tờ khớp; trường hợp cần xác minh thêm sẽ lâu hơn. Quý khách nên gọi trước để biết." },
  { q: "SIM MobiFone bị khóa có mở lại được không?", a: "Quý khách mang CCCD chính chủ đến cửa hàng hoặc gọi 1556 để kiểm tra lý do khóa và mở lại nếu đủ điều kiện." },
  { q: "Làm lại SIM MobiFone có giữ được số cũ không?", a: "Có. Nếu thuê bao đủ điều kiện xác thực chính chủ và không vướng tranh chấp, Quý khách có thể cấp lại SIM để giữ số MobiFone cũ." },
  { q: "Làm lại SIM MobiFone cần giấy tờ gì?", a: "Thông thường cần CCCD/giấy tờ chính chủ, thông tin thuê bao và một số dữ liệu xác minh theo quy định nhà mạng. Anh/Chị nên nhắn Zalo trước để kiểm tra trường hợp cụ thể." },
  { q: "Mất điện thoại có nên khóa SIM trước không?", a: "Anh/Chị nên liên hệ hỗ trợ sớm để khóa chiều hoặc cấp lại SIM, giúp giảm rủi ro gián đoạn OTP ngân hàng và các tài khoản cá nhân." },
];

const faqJsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) };
const articleJsonLd = buildArticle({ headline: TITLE, description: DESCRIPTION, path: PATH, datePublished: "2026-10-09T13:40:00+07:00", dateModified: "2026-12-14T08:30:00+07:00", image: `${BASE_URL}/share-banner.png` });
const breadcrumbJsonLd = buildBreadcrumb([{ name: "Trang chủ", path: "/" }, { name: "Làm lại SIM MobiFone", path: PATH }]);

export default function LamLaiSimMobifonePage() {
  return (
    <>
      <main className="container mx-auto px-4 py-8">
        <article className="mx-auto max-w-4xl space-y-8">
          <header>
            <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-gold">Dịch vụ MobiFone</p>
            <h1 className="text-2xl font-bold leading-tight text-primary md:text-4xl">Làm lại SIM MobiFone khi mất SIM, hỏng SIM hoặc mất điện thoại</h1>
            <p className="mt-4 text-base leading-7 text-body">Khi SIM MobiFone bị mất, hỏng, mất sóng hoặc điện thoại thất lạc, việc cần làm sớm là bảo vệ số thuê bao và quyền nhận OTP. Nội dung dưới đây giúp Quý khách nắm nhanh thủ tục cấp lại SIM trước khi Quý khách ghé điểm hỗ trợ.</p>
          </header>

          <QuickAnswerBox primaryHref="/lam-lai-sim-mobifone-quan-7" primaryLabel="Làm lại SIM tại Quận 7" secondaryHref="/doi-esim-mobifone" secondaryLabel="Đổi sang eSIM MobiFone">
            <p><strong>Làm lại SIM MobiFone</strong> thường cần xác minh chính chủ bằng CCCD và thông tin thuê bao. Nếu mất điện thoại hoặc nghi lộ OTP, nên xử lý sớm để giảm rủi ro gián đoạn OTP ngân hàng, Zalo và các tài khoản cá nhân.</p>
          </QuickAnswerBox>

          <section id="lam-lai-sim-o-dau" className="rounded-2xl border border-gold/40 bg-card p-5 text-body">
            <h2 className="text-xl font-bold text-foreground">Làm lại SIM MobiFone ở đâu?</h2>
            <p className="mt-2 leading-7">Quý khách có thể đến đại lý MobiFone Viễn Thông Nam Khang tại Quận 7 để cấp lại SIM. Nên gọi hoặc nhắn Zalo trước qua 0938.868.868 để kiểm tra giấy tờ.</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 leading-7">
              {WHERE_POINTS.map((p) => <li key={p}>{p}</li>)}
            </ul>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={STORE_TEL} className="inline-flex min-h-[44px] items-center rounded-lg bg-gold px-5 py-2 font-bold text-header-bg hover:bg-gold-light">Gọi 0938.868.868</a>
              <a href={STORE_ZALO} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center rounded-lg border border-border px-5 py-2 font-semibold text-foreground hover:bg-muted">Nhắn Zalo cửa hàng</a>
              <a href="/diem-giao-dich-mobifone-quan-7" className="inline-flex min-h-[44px] items-center rounded-lg border border-border px-5 py-2 font-semibold text-foreground hover:bg-muted">Xem bản đồ chỉ đường</a>
            </div>
            <p className="mt-4 text-sm leading-6">Nếu ở xa Quận 7, Quý khách có thể tìm cửa hàng MobiFone gần nhất tại mục <a href={MOBIFONE_STORE_FINDER} target="_blank" rel="noopener noreferrer" className="underline">“Tìm kiếm cửa hàng”</a> trên mobifone.vn hoặc gọi 1556, miễn phí cho thuê bao MobiFone.</p>
          </section>

          <section className="grid gap-3 md:grid-cols-3">
            {[
              ["01", "Mất SIM / mất máy", "Liên hệ hỗ trợ để khóa hoặc giữ số, giúp bảo vệ quyền nhận OTP."],
              ["02", "Chuẩn bị CCCD", "Mang giấy tờ chính chủ và thông tin số đang dùng."],
              ["03", "Cấp lại SIM", "Nhận SIM vật lý mới hoặc hỏi phương án eSIM nếu máy hỗ trợ."],
            ].map(([so, title, body]) => (
              <div key={so} className="rounded-2xl border border-border bg-card p-5">
                <p className="text-sm font-bold text-gold">{so}</p>
                <h2 className="mt-2 text-lg font-bold text-foreground">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-body">{body}</p>
              </div>
            ))}
          </section>

          {/* Khối "Chọn số đẹp MobiFone" giữa bài (task 27/12): h2 thứ 2 nằm trong
              lưới 3 bước ở trên, nên đặt ngay sau lưới — ranh giới gần nhất. */}
          <ArticleMidSims source="lam-lai-sim-mobifone" className="" />

          <section className="space-y-3 text-body">
            <h2 className="text-xl font-bold text-foreground">Khi nào cần làm lại SIM MobiFone ngay?</h2>
            <ul className="list-disc space-y-2 pl-5 leading-7">
              <li>Mất điện thoại, mất SIM hoặc nghi người khác đang giữ SIM.</li>
              <li>SIM vật lý cũ bị gãy, oxy hóa, lúc nhận sóng lúc không.</li>
              <li>Không nhận được OTP ngân hàng dù máy vẫn hoạt động bình thường.</li>
              <li>Muốn chuyển từ SIM vật lý sang eSIM hoặc ngược lại khi đổi máy.</li>
            </ul>
          </section>

          <SeoCtaBox title="Cần kiểm tra làm lại SIM MobiFone?" description="Gửi Zalo số MobiFone đang dùng, tình trạng mất/hỏng SIM và khu vực hiện tại. Chọn Số MobiFone sẽ hướng dẫn giấy tờ trước để Quý khách hạn chế phải đi lại nhiều lần." phoneHref="tel:+84933686666" />

          <section>
            <h2 className="mb-4 text-xl font-bold text-foreground">Câu hỏi thường gặp khi cấp lại SIM MobiFone</h2>
            <div className="space-y-3">
              {faqs.map((item) => (
                <details key={item.q} className="rounded-xl border border-border bg-card p-4">
                  <summary className="cursor-pointer font-semibold text-foreground">{item.q}</summary>
                  <p className="mt-3 text-sm leading-6 text-body">{item.a}</p>
                </details>
              ))}
            </div>
          </section>

          <InternalLinkGrid links={[
            { href: "/lam-lai-sim-mobifone-quan-7", label: "Làm lại SIM MobiFone Quận 7", desc: "Hướng dẫn cho Anh/Chị tại Him Lam, Tân Hưng, Phú Mỹ Hưng." },
            { href: "/doi-esim-mobifone", label: "Đổi eSIM MobiFone", desc: "Chuyển SIM vật lý sang eSIM hoặc cấp lại QR eSIM." },
            { href: "/diem-giao-dich-mobifone-quan-7", label: "MobiFone gần đây Quận 7", desc: "Địa chỉ, giờ mở cửa, chỉ đường và hotline." },
            { href: "/tin-tuc/kiem-tra-sim-chinh-chu-mobifone", label: "Kiểm tra SIM chính chủ", desc: "Xác minh thuê bao trước khi cấp lại SIM." },
          ]} />
        </article>
      </main>
      {[articleJsonLd, breadcrumbJsonLd, faqJsonLd].map((json, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }} />)}
    </>
  );
}
