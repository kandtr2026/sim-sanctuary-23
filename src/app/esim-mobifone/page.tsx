import type { Metadata } from "next";
import { buildArticle, buildBreadcrumb, BASE_URL } from "@/lib/seo";
import { InternalLinkGrid, QuickAnswerBox, SeoCtaBox } from "@/components/seo/SeoBlocks";

const PATH = "/esim-mobifone";
const TITLE = "eSIM MobiFone giá bao nhiêu? Cách đăng ký";
const DESCRIPTION = "Đổi eSIM MobiFone 25.000đ, hòa mạng mới 100.000đ. Xem cách đăng ký tại cửa hàng hoặc trên My MobiFone và kiểm tra máy hỗ trợ.";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${BASE_URL}${PATH}` },
  openGraph: { type: "article", title: TITLE, description: DESCRIPTION, url: `${BASE_URL}${PATH}` },
};

// Giá + cách đăng ký: Terra viết 30/12/2026, fact mobifone.vn/esim xem 30/12/2026.
const PRICE_ROWS: string[][] = [["Loại", "Phí", "Ghi chú"], ["Đổi hoặc thay eSIM", "25.000đ", "Phí cho mỗi eSIM"], ["Hòa mạng mới eSIM trả trước", "100.000đ", "Gồm 25.000đ tiền eSIM và 75.000đ phí hòa mạng"], ["Hòa mạng mới eSIM trả sau", "100.000đ", "Gồm 25.000đ tiền eSIM và 75.000đ phí hòa mạng"]];
const REGISTER_STORE = ["Đến cửa hàng MobiFone hoặc cửa hàng ủy quyền để đăng ký eSIM.", "Nếu chuyển từ SIM vật lý sang eSIM, mang theo CCCD hoặc hộ chiếu bản chính và chứng minh quyền sở hữu SIM cũ.", "Nên mang theo máy để nhân viên hỗ trợ cài đặt vì có trường hợp không tự quét được mã QR.", "Có thể liên hệ cửa hàng Nam Khang tại 43A Đường số 9, Phường Tân Hưng, Quận 7, TP.HCM; mở cửa T2–T7 từ 8:00 đến 17:00, nghỉ Chủ nhật."];
const REGISTER_APP = ["Trên ứng dụng My MobiFone, chọn “Đổi eSIM” và gửi yêu cầu.", "Tải ảnh CCCD hoặc hộ chiếu và xác minh danh tính.", "Nhập mã OTP được gửi về số thuê bao.", "Kiểm tra thông tin rồi kích hoạt eSIM trên máy."];
const CHECK_ITEMS = ["Trên iPhone, vào Cài đặt > Cài đặt chung > Giới thiệu và tìm mục SIM kỹ thuật số hoặc eSIM.", "Trên Android, vào Cài đặt > Mạng di động/Kết nối và tìm “Thêm eSIM”.", "Một số máy hỗ trợ gồm iPhone XS/XR trở lên, Galaxy S24 Ultra, S25, Z Fold7/Flip7, Xiaomi 14T Pro, Xiaomi 15, OPPO Find X8 và Reno14 5G."];

const faqs = [
  { q: "eSIM MobiFone giá bao nhiêu?", a: "Phí đổi hoặc thay eSIM là 25.000đ/eSIM. Hòa mạng mới eSIM trả trước hoặc trả sau có phí 100.000đ, gồm 25.000đ tiền eSIM và 75.000đ phí hòa mạng." },
  { q: "Mua/làm eSIM MobiFone ở đâu?", a: "Anh/Chị có thể đến cửa hàng MobiFone hoặc cửa hàng ủy quyền; nếu đổi eSIM, Anh/Chị cũng có thể thực hiện trên ứng dụng My MobiFone. Liên hệ Nam Khang qua hotline/Zalo 0938.868.868 để được hỗ trợ." },
  { q: "eSIM MobiFone có dùng data 4G/5G được không?", a: "Có. eSIM dùng data 4G/5G và nghe gọi như SIM vật lý; có thể dùng với tất cả gói cước trả trước, trả sau, doanh nghiệp và gia đình." },
  { q: "Lỡ xóa eSIM hoặc mất máy thì sao?", a: "Nếu lỡ xóa eSIM, Anh/Chị có thể quét lại mã QR cũ nếu còn hạn hoặc ra cửa hàng cấp lại mã mới. Nếu mất máy, hãy gọi ngay tổng đài 1556 hoặc 0908144144 để khóa số, sau đó ra cửa hàng đổi sang SIM khác." },
  { q: "eSIM MobiFone kích hoạt bao lâu?", a: "Thông thường việc cấp mã QR và kích hoạt eSIM tại điểm hỗ trợ chỉ mất vài phút. Thời gian thực tế phụ thuộc giấy tờ chính chủ, tình trạng thuê bao và thiết bị của khách hàng." },
  { q: "Đổi eSIM MobiFone sang máy mới làm thế nào?", a: "Khi đổi máy, khách hàng thường cần cấp lại mã QR eSIM mới. Nên sao lưu dữ liệu, chuẩn bị CCCD chính chủ và liên hệ điểm hỗ trợ MobiFone trước khi xóa eSIM ở máy cũ." },
];

const faqJsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) };
const articleJsonLd = buildArticle({ headline: TITLE, description: DESCRIPTION, path: PATH, datePublished: "2026-10-06T11:00:00+07:00", dateModified: "2026-12-30T08:30:00+07:00", image: `${BASE_URL}/share-banner.png` });
const breadcrumbJsonLd = buildBreadcrumb([{ name: "Trang chủ", path: "/" }, { name: "eSIM MobiFone", path: PATH }]);

export default function EsimMobifonePage() {
  return (
    <>
      <main className="container mx-auto px-4 py-8">
        <article className="mx-auto max-w-4xl space-y-8">
          <header>
            <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-gold">Hướng dẫn MobiFone</p>
            <h1 className="text-2xl font-bold leading-tight text-primary md:text-4xl">eSIM MobiFone: giá bao nhiêu, kích hoạt bao lâu và khi nào nên đổi?</h1>
            <p className="mt-4 text-base leading-7 text-body">Nhu cầu tìm eSIM MobiFone tăng mạnh vì khách đổi sang iPhone/Android đời mới, cần dùng 5G hoặc muốn bỏ SIM vật lý. Trang này gom các câu hỏi người dùng đang tìm trên Google và hướng dẫn cách xử lý an toàn.</p>
          </header>

          <QuickAnswerBox primaryHref="/doi-esim-mobifone" primaryLabel="Xem cách đổi eSIM" secondaryHref="/doi-esim-mobifone-quan-7" secondaryLabel="Đổi eSIM tại Quận 7">
            <p>Đổi hoặc thay eSIM MobiFone có phí 25.000đ; hòa mạng mới trả trước hoặc trả sau có phí 100.000đ. Anh/Chị có thể đăng ký tại cửa hàng MobiFone, cửa hàng ủy quyền hoặc tự đổi eSIM trên ứng dụng My MobiFone.</p>
            <p><strong>eSIM MobiFone</strong> là SIM điện tử được kích hoạt bằng mã QR trên thiết bị hỗ trợ eSIM. Sau khi kích hoạt đúng, eSIM vẫn nghe gọi, nhắn tin, nhận OTP ngân hàng và dùng data 4G/5G như SIM vật lý.</p>
          </QuickAnswerBox>

          <section id="gia-esim-mobifone" className="space-y-3 text-body">
            <h2 className="text-xl font-bold text-foreground">Bảng giá eSIM MobiFone</h2>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50">
                  <tr>{PRICE_ROWS[0].map((h) => <th key={h} className="p-3 font-semibold text-foreground">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {PRICE_ROWS.slice(1).map((row) => (
                    <tr key={row[0]} className="border-t border-border">
                      {row.map((c, i) => <td key={i} className={i === 1 ? "p-3 font-semibold text-primary whitespace-nowrap" : "p-3"}>{c}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-muted-foreground">Giá theo mobifone.vn ngày 30/12/2026 và có thể thay đổi.</p>
          </section>

          <section id="cach-dang-ky-esim-mobifone" className="space-y-3 text-body">
            <h2 className="text-xl font-bold text-foreground">Cách đăng ký, làm eSIM MobiFone</h2>
            <p>Anh/Chị có thể làm eSIM tại cửa hàng MobiFone, cửa hàng ủy quyền hoặc tự đổi eSIM trên ứng dụng My MobiFone.</p>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-4">
                <h3 className="mb-2 font-semibold text-foreground">Tại cửa hàng</h3>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-6">{REGISTER_STORE.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <h3 className="mb-2 font-semibold text-foreground">Trên app My MobiFone</h3>
                <ol className="list-decimal space-y-2 pl-5 text-sm leading-6">{REGISTER_APP.map((t) => <li key={t}>{t}</li>)}</ol>
              </div>
            </div>
          </section>

          <section id="kiem-tra-may-ho-tro-esim" className="space-y-3 text-body">
            <h2 className="text-xl font-bold text-foreground">Cách kiểm tra máy có hỗ trợ eSIM</h2>
            <ul className="list-disc space-y-2 pl-5 leading-7">{CHECK_ITEMS.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>

          <section className="space-y-3 text-body">
            <h2 className="text-xl font-bold text-foreground">1. Khi nào nên dùng eSIM MobiFone?</h2>
            <ul className="list-disc space-y-2 pl-5 leading-7">
              <li>Muốn dùng 2 số trên iPhone hoặc máy Android hỗ trợ eSIM.</li>
              <li>Muốn hạn chế mất SIM vật lý khi đi công tác, du lịch.</li>
              <li>Cần chuyển SIM sang thiết bị mới nhưng vẫn giữ số MobiFone hiện tại.</li>
              <li>Muốn dùng 4G/5G MobiFone ổn định nhưng khe SIM vật lý đã dùng cho số khác.</li>
            </ul>
          </section>

          <section className="space-y-3 text-body">
            <h2 className="text-xl font-bold text-foreground">2. eSIM MobiFone 5G cần điều kiện gì?</h2>
            <p>Để dùng 5G, khách hàng cần thiết bị hỗ trợ 5G, khu vực có phủ sóng 5G, thuê bao/gói cước phù hợp và cấu hình mạng đúng. Nếu máy có eSIM nhưng chưa vào 5G, nên kiểm tra từng bước thay vì đổi SIM nhiều lần.</p>
          </section>

          <section className="space-y-3 text-body">
            <h2 className="text-xl font-bold text-foreground">3. Lỗi thường gặp khi dùng eSIM MobiFone</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {["eSIM mất sóng sau khi đổi máy", "Quét QR báo mã đã sử dụng", "Không thấy tuỳ chọn 5G", "Máy nhận eSIM nhưng không gọi được"].map((item) => (
                <div key={item} className="rounded-xl border border-border bg-card p-4 text-sm leading-6">{item}</div>
              ))}
            </div>
            <p>Với các lỗi trên, không nên xóa eSIM liên tục nếu chưa chắc. Hãy chụp màn hình tình trạng máy và gửi Zalo để được hướng dẫn trước.</p>
          </section>

          <SeoCtaBox title="Cần đổi hoặc kiểm tra eSIM MobiFone?" description="Gửi Zalo mẫu máy, số MobiFone đang dùng và tình trạng lỗi. Chọn Số MobiFone sẽ kiểm tra trước khi khách ghé điểm hỗ trợ Quận 7." />

          <section>
            <h2 className="mb-4 text-xl font-bold text-foreground">Câu hỏi thường gặp về eSIM MobiFone</h2>
            <div className="space-y-3">
              {faqs.map((item) => (
                <details key={item.q} className="rounded-xl border border-border bg-card p-4">
                  <summary className="cursor-pointer font-semibold text-foreground">{item.q}</summary>
                  <p className="mt-3 text-sm leading-6 text-body">{item.a}</p>
                </details>
              ))}
            </div>
          </section>

          <InternalLinkGrid links={[{ href: "/doi-esim-mobifone", label: "Đổi eSIM MobiFone", desc: "Thủ tục đổi eSIM, đổi máy, đổi lại SIM vật lý." }, { href: "/doi-esim-mobifone-quan-7", label: "Đổi eSIM MobiFone Quận 7", desc: "Điểm hỗ trợ gần Tân Hưng, Him Lam, Phú Mỹ Hưng." }, { href: "/5g-mobifone", label: "5G MobiFone", desc: "Kiểm tra điều kiện dùng 5G và lỗi thường gặp." }, { href: "/sim-dau-so", label: "Kho SIM đầu số MobiFone", desc: "Chọn SIM 089, 090, 093, 070 chính chủ." }]} />
        </article>
      </main>
      {[articleJsonLd, breadcrumbJsonLd, faqJsonLd].map((json, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }} />)}
    </>
  );
}
