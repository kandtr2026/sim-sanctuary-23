import type { Metadata } from "next";
import { Phone, Star, Sparkles } from "lucide-react";
import CategorySimGrid from "@/components/CategorySimGrid";
import CategoryHeroArt from "@/components/CategoryHeroArt";
import CategorySimPriceList from "@/components/CategorySimPriceList";
import TrustCommitments from "@/components/TrustCommitments";
import FaqAccordion from "@/components/FaqAccordion";
import LocalServiceLinks from "@/components/LocalServiceLinks";
import { buildBreadcrumb, BASE_URL } from "@/lib/seo";
import { getCategorySnapshot } from "@/lib/serverSimData";
import { getTagInventory, getTagTail4Groups, formatTrieu, MIN_INDEXABLE_INVENTORY } from "@/lib/simDangSo";
import { formatSIMNumber } from "@/lib/simUtils";

export const revalidate = 300;

const ZALO_URL = "https://zalo.me/0933686666";

// Chuỗi tag đúng như trong ALL_SIM_TAGS (src/lib/simUtils.ts).
const TAG = "Lặp kép";

const TITLE = "Sim Lặp Kép Mobifone | Đuôi Kép Đôi 2288, 5500, 6688";
const DESCRIPTION =
  "Sim lặp kép Mobifone: bốn số cuối là hai cặp kép 2288, 6688 hoặc một cặp lặp lại 2929, 8585. Đọc một nhịp là nhớ. Giá niêm yết, đăng ký thông tin chính chủ.";
const CANONICAL = `${BASE_URL}/sim-lap-kep`;

export async function generateMetadata(): Promise<Metadata> {
  // GSC 28 ngày tới 11/11/2026: 31 imp, pos 9.8 nhưng CTR 3.2% — title cũ không
  // có giá, không có số lượng. Khi kho có số, title/meta lấy số lượng + giá thấp
  // nhất thật từ kho (cùng cách đã làm cho /sim-tam-hoa).
  const { count, min } = await getTagInventory(TAG);
  const thin = count < MIN_INDEXABLE_INVENTORY;
  const live = count > 0 && min > 0;
  const countText = count.toLocaleString("vi-VN");
  const title = live
    ? `Sim Lặp Kép MobiFone Giá Từ ${formatTrieu(min)} — ${countText} Số Đuôi 2288, 6688`
    : TITLE;
  const description = live
    ? `${countText} sim lặp kép (sim kép) MobiFone đuôi 2288, 6688, 2929, 8585, giá từ ${formatTrieu(min)}, niêm yết cạnh từng số. Đăng ký chính chủ, nhận SIM kiểm tra rồi mới trả tiền.`
    : DESCRIPTION;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: CANONICAL },
    ...(thin ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: "website",
      title,
      description: "Sim lặp kép Mobifone — đuôi 2288, 6688 hoặc 2929, 8585. Giá công khai, chính chủ.",
      url: CANONICAL,
      images: [{ url: "/share-banner.png?v=999", width: 1200, height: 630 }],
    },
  };
}

const faqItems = [
  {
    q: "Sim lặp kép là gì?",
    a: "Lặp kép là bốn số cuối chia thành hai cặp, theo một trong hai dạng. Hai cặp kép liền nhau (AABB): 0703.222.288 phần đuôi 2288, 0934.005.500 phần đuôi 5500, 0909.578.866 phần đuôi 8866. Hoặc một cặp lặp lại (ABAB): đuôi 2929, 8585, 0404. Dãy ba cặp liền nhau kiểu 11.22.33 cũng thuộc nhóm này, vì bốn số cuối 2233 đã là hai cặp kép.",
  },
  {
    q: "Sim lặp kép và sim kép bằng có giống nhau không?",
    a: "Không. Kép bằng là hai số cuối giống nhau (…88). Lặp kép cần cả bốn chữ số cuối chia thành hai đôi: hai cặp kép liền nhau (…2288) hoặc một cặp lặp lại (…2929). Dãy dài phần lặp nên nhịp đọc rõ hơn, và nguồn hàng cũng hẹp hơn kép bằng.",
  },
  {
    q: "Sim lặp kép giá bao nhiêu?",
    a: "Cặp số đứng sau quyết định phần lớn giá: đuôi 6688, 8899 cao nhất, đuôi 5500 hay 1100 mềm hơn. Đầu số 090, 093 cộng thêm một bậc. Bảng dưới đây lấy trực tiếp từ kho nên Quý khách thấy đúng giá đang bán, không phải giá tham khảo.",
  },
  {
    q: "Vì sao chủ shop hay chọn sim lặp kép làm hotline?",
    a: "Khách đọc theo cặp nên nhớ nhanh, nhân viên đọc qua điện thoại cũng ít sai. Dãy 22.88 chỉ mất hai nhịp thay vì bốn, và khi in lên bảng hiệu hay xe giao hàng thì mắt nhìn một lần là đủ.",
  },
  {
    q: "Đặt sim lặp kép rồi nhận hàng thế nào?",
    a: "Quý khách chọn số, đội ngũ giữ số và xác nhận qua điện thoại hoặc Zalo. Giao sim trong 30 phút nội thành TP.HCM. Kiểm tra SIM trên tay rồi mới thanh toán, hỗ trợ đăng ký thông tin chính chủ.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqItems.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a },
  })),
};

export default async function SimLapKepPage() {
  const [snapshotSims, stats, tailGroups] = await Promise.all([
    getCategorySnapshot({ tags: [TAG] }, 8),
    getTagInventory(TAG),
    getTagTail4Groups(TAG, 12),
  ]);

  return (
    <>
      <main className="min-h-screen bg-background">
        <section
          style={{ minHeight: "clamp(300px, 38vw, 380px)" }}
          className="relative flex items-center bg-gradient-to-b from-primary via-primary-dark to-primary text-primary-foreground"
        >
          <CategoryHeroArt numerals={["6688", "3399"]} />
          <div className="container relative mx-auto px-4 py-6 text-center">
            <div className="mb-2 flex justify-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/30 bg-gold/15">
                <Sparkles className="h-5 w-5 text-gold" />
              </div>
            </div>
            <h1 className="mx-auto mb-3 max-w-3xl text-2xl font-extrabold leading-tight sm:text-3xl md:text-4xl">
              Sim Lặp Kép Mobifone — <span className="text-gold">2288, 5500, 6688</span>
            </h1>
            <p className="mx-auto mb-5 max-w-xl text-sm leading-relaxed text-primary-foreground/85 md:text-base">
              {stats.count > 0
                ? `Đuôi chia thành hai cặp, đọc hai nhịp là hết. Kho còn ${stats.count.toLocaleString("vi-VN")} số, giá từ ${formatTrieu(stats.min)}, giá hiện sẵn cạnh từng số.`
                : "Đuôi chia thành hai cặp, đọc hai nhịp là hết. Kho đang cập nhật — Quý khách nhắn Zalo để nhận số mới về."}
            </p>
            <div className="mx-auto flex max-w-md flex-col justify-center gap-2.5 sm:flex-row">
              <a
                href="#kho-sim"
                className="flex items-center justify-center gap-2 rounded-lg bg-gold px-7 py-2.5 font-bold text-header-bg shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-gold-light hover:shadow-xl"
              >
                <Star className="h-4 w-4" /> Xem kho sim lặp kép
              </a>
              <a
                href={ZALO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-lg border border-primary-foreground/25 bg-primary-foreground/10 px-7 py-2.5 font-semibold text-primary-foreground transition-all duration-200 hover:bg-primary-foreground/20"
              >
                <Phone className="h-4 w-4" /> Tư vấn chọn sim
              </a>
            </div>
          </div>
        </section>

        <div className="container mx-auto space-y-10 px-4 py-8 md:space-y-14 md:py-12">
          {/* Kho + ô tìm lên đầu để khách vừa vào tìm được ngay (góp ý #32) */}
          <CategorySimGrid
            headingLevel="h2"
            title="Sim Lặp Kép Mới Cập Nhật"
            searchPlaceholder="Nhập số cần tìm, hoặc *6688 / *2288 để thử một đuôi cụ thể"
            emptyText="Kho tạm hết số khớp yêu cầu này. Quý khách thử đuôi khác như *5500, hoặc gọi 0933.686.666 để đội ngũ tư vấn lọc theo ngân sách."
            matchTags={[TAG]}
          />

          {/* ── 1. Mở bài: nhịp đọc ────────────────────────────────────────── */}
          <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
            <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
              <span className="h-8 w-1 rounded-full bg-primary" />
              Đọc bốn chữ số cuối trong hai nhịp
            </h2>
            <div className="space-y-4 leading-relaxed text-muted-foreground">
              <p>
                Một số bình thường có đuôi 2837, khách phải nghe đủ bốn con số rời. Đuôi{" "}
                <strong className="text-foreground">22.88</strong> thì khác: hai nhịp là xong, và người nghe gần như
                không cần nhắc lại. Đó là lợi thế thật của <strong className="text-foreground">sim lặp kép</strong> —
                bốn số cuối chia thành hai cặp: hai cặp kép liền nhau như 22.88, hoặc một cặp lặp lại như 29.29.
              </p>
              <p>
                Ví dụ trong kho: <strong className="text-foreground">0703.222.288</strong> (đuôi 2288),{" "}
                <strong className="text-foreground">0934.005.500</strong> (đuôi 5500),{" "}
                <strong className="text-foreground">0909.578.866</strong> (đuôi 8866). Dạng một cặp lặp lại gồm các đuôi
                như 2929, 8585, 0404 — đọc &ldquo;hai chín, hai chín&rdquo; là đủ. Dãy có ba cặp liền nhau kiểu 11.22.33
                cũng nằm trong nhóm, vì bốn số cuối 2233 đã là hai cặp kép — nhịp đọc còn gọn hơn nữa.
              </p>
              <p>
                Đuôi bốn số giống nhau là{" "}
                <a href="/mua-sim-tu-quy" className="font-medium text-primary underline-offset-2 hover:underline">
                  tứ quý
                </a>
                , không tính là lặp kép. Riêng đuôi một cặp lặp lại như 8585 thì vừa thuộc lặp kép, vừa thuộc{" "}
                <a href="/sim-de-nho" className="font-medium text-primary underline-offset-2 hover:underline">
                  sim dễ nhớ
                </a>
                , nên Quý khách sẽ gặp nó ở cả hai trang. Danh sách dưới đây gồm mọi dãy có bốn số cuối đúng một trong
                hai dạng trên.
              </p>
            </div>
          </section>

          {/* ── 2. Cặp số nào đắt, cặp nào mềm ─────────────────────────────── */}
          <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
            <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
              <span className="h-8 w-1 rounded-full bg-primary" />
              Cặp đứng sau quyết định giá
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Ý nghĩa và mặt bằng giá theo cặp số đứng sau</caption>
                <thead>
                  <tr className="border-b border-border text-left">
                    <th scope="col" className="py-2 pr-4 font-semibold text-foreground">Đuôi</th>
                    <th scope="col" className="py-2 pr-4 font-semibold text-foreground">Cách đọc dân gian</th>
                    <th scope="col" className="py-2 font-semibold text-foreground">Mặt bằng giá</th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr className="border-b border-border">
                    <td className="py-2 pr-4 font-medium text-foreground">…6688 / …8899</td>
                    <td className="py-2 pr-4">Lộc phát, phát mãi</td>
                    <td className="py-2">Cao nhất nhóm</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 pr-4 font-medium text-foreground">…3399 / …7799</td>
                    <td className="py-2 pr-4">Tài lộc lâu bền</td>
                    <td className="py-2">Bậc trên trung bình</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="py-2 pr-4 font-medium text-foreground">…2288 / …1188</td>
                    <td className="py-2 pr-4">Vào lộc, thuận đường</td>
                    <td className="py-2">Trung bình</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-medium text-foreground">…5500 / …1100</td>
                    <td className="py-2 pr-4">Gọn, tròn, dễ đọc</td>
                    <td className="py-2">Mềm nhất nhóm</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Quý khách cần một hotline dễ đọc mà không phải trả cho lớp ý nghĩa thì hai dòng cuối bảng là chỗ đáng xem
              trước.
            </p>
          </section>
          {/* ── 3. Khoảng giá thật ─────────────────────────────────────────── */}
          {stats.count > 0 && (
            <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
              <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
                <span className="h-8 w-1 rounded-full bg-primary" />
                Sim lặp kép giá bao nhiêu — đếm trên kho
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-secondary/30 p-4">
                  <p className="mb-2 text-sm font-semibold text-foreground">Mặt bằng giá</p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Thấp nhất <strong className="text-foreground">{formatTrieu(stats.min)}</strong>, mức giữa{" "}
                    <strong className="text-foreground">{formatTrieu(stats.median)}</strong>. Nửa số hàng nằm trong khoảng{" "}
                    {formatTrieu(stats.p25)} – {formatTrieu(stats.p75)}, dãy cao nhất {formatTrieu(stats.max)}.
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-secondary/30 p-4">
                  <p className="mb-2 text-sm font-semibold text-foreground">Tồn kho theo dải</p>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    {stats.bands.map((band) => (
                      <li key={band.label} className="flex justify-between gap-3">
                        <span>{band.label}</span>
                        <span className="font-semibold text-foreground">
                          {band.count.toLocaleString("vi-VN")} số
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                Tổng {stats.count.toLocaleString("vi-VN")} số lặp kép đang bán. Muốn khoanh theo ngân sách trước, Quý
                khách xem{" "}
                <a href="/sim-gia" className="font-medium text-primary underline-offset-2 hover:underline">
                  sim theo giá
                </a>
                .
              </p>
            </section>
          )}

          {/* ── 3b. Theo từng đuôi (GSC 11/2026: trang 31 imp pos ~9.8 nhưng
                 "Crawled - currently not indexed"; thêm dữ liệu riêng của trang
                 để Google thấy khác biệt với lưới số chung) */}
          {tailGroups.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
              <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
                <span className="h-8 w-1 rounded-full bg-primary" />
                Giá sim kép theo từng đuôi
              </h2>
              <p className="mb-4 leading-relaxed text-muted-foreground">
                {tailGroups.length} đuôi lặp kép đang có nhiều số nhất trong kho, đếm trực tiếp tại thời điểm cập nhật.
                Quý khách gõ <strong className="text-foreground">*{tailGroups[0].tail}</strong> vào ô tìm phía trên để
                xem hết số của một đuôi.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Số lượng và giá sim lặp kép theo bốn số cuối</caption>
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th scope="col" className="py-2 pr-4 font-semibold text-foreground">Đuôi</th>
                      <th scope="col" className="py-2 pr-4 font-semibold text-foreground">Đang có</th>
                      <th scope="col" className="py-2 pr-4 font-semibold text-foreground">Giá từ</th>
                      <th scope="col" className="py-2 pr-4 font-semibold text-foreground">Mức giữa</th>
                      <th scope="col" className="hidden py-2 font-semibold text-foreground sm:table-cell">Ví dụ rẻ nhất</th>
                    </tr>
                  </thead>
                  <tbody className="text-muted-foreground">
                    {tailGroups.map((g) => (
                      <tr key={g.tail} className="border-b border-border last:border-0">
                        <td className="py-2 pr-4 font-medium text-foreground">…{g.tail}</td>
                        <td className="py-2 pr-4">{g.count.toLocaleString("vi-VN")} số</td>
                        <td className="py-2 pr-4 font-semibold text-foreground">{formatTrieu(g.min)}</td>
                        <td className="py-2 pr-4">{formatTrieu(g.median)}</td>
                        <td className="hidden py-2 sm:table-cell">
                          <a
                            href={`/sim/${g.sample}`}
                            className="font-medium text-primary underline-offset-2 hover:underline"
                          >
                            {formatSIMNumber(g.sample)}
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ── 4. Bảng giá thật + ItemList/Product/Offer ──────────────────── */}
          <CategorySimPriceList
            title="Giá sim lặp kép đang bán"
            sims={snapshotSims}
            pageUrl={CANONICAL}
            note="Bảng lấy 8 số lặp kép có giá thấp nhất trong kho tại thời điểm cập nhật."
          />

          <TrustCommitments />
          <LocalServiceLinks />
          {/* ── 6. FAQ ─────────────────────────────────────────────────────── */}
          <FaqAccordion items={faqItems} />

          {/* ── 7. Liên kết chéo ───────────────────────────────────────────── */}
          <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
            <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
              <span className="h-8 w-1 rounded-full bg-primary" />
              Xem thêm dạng số khác
            </h2>
            <ul className="flex flex-wrap gap-3 text-sm">
              <li><a href="/sim-de-nho" className="font-medium text-primary underline-offset-2 hover:underline">Sim dễ nhớ</a></li>
              <li><a href="/sim-ganh-dao" className="font-medium text-primary underline-offset-2 hover:underline">Sim gánh đảo</a></li>
              <li><a href="/sim-tam-hoa" className="font-medium text-primary underline-offset-2 hover:underline">Sim tam hoa</a></li>
              <li><a href="/sim-taxi" className="font-medium text-primary underline-offset-2 hover:underline">Sim taxi</a></li>
              <li><a href="/sim-tien-len" className="font-medium text-primary underline-offset-2 hover:underline">Sim tiến lên</a></li>
              <li><a href="/sim-loc-phat" className="font-medium text-primary underline-offset-2 hover:underline">Sim lộc phát</a></li>
              <li><a href="/sim-gia/3-5-trieu" className="font-medium text-primary underline-offset-2 hover:underline">Sim giá 3–5 triệu</a></li>
            </ul>
          </section>
        </div>
      </main>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildBreadcrumb([
              { name: "Trang chủ", path: "/" },
              { name: "Sim lặp kép", path: "/sim-lap-kep" },
            ]),
          ),
        }}
      />
    </>
  );
}
