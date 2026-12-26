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
import { getTagInventory, getTagTail3Groups, formatTrieu, MIN_INDEXABLE_INVENTORY } from "@/lib/simDangSo";
import { formatSIMNumber } from "@/lib/simUtils";
import { getComboStat, getInStockDauSoCombos } from "@/app/sim-dau-so/inventory";

// ISR như các trang danh mục khác (khớp revalidate của /api/sims).
export const revalidate = 300;

const ZALO_URL = "https://zalo.me/0933686666";

// Tên tag lấy ĐÚNG chuỗi trong ALL_SIM_TAGS (src/lib/simUtils.ts) — sai một dấu
// là snapshot rỗng và cả bảng giá + Product/Offer biến mất mà build vẫn xanh.
const TAG = "Tam hoa";

// Title tĩnh dự phòng khi kho rỗng. Khi kho có số, title/meta lấy số lượng + giá
// thấp nhất thật từ kho (GSC 11/2026: "sim tam hoa" 12 imp/tuần, pos 35 → 21.7,
// 0 click — title cũ không có giá, không có số lượng nên CTR yếu).
const TITLE = "Sim Tam Hoa MobiFone — Đuôi 000 Đến 999, Giá Niêm Yết";
const DESCRIPTION =
  "Kho sim tam hoa MobiFone với ba số cuối giống nhau: 222, 555, 888, 999. Quý khách xem giá niêm yết ngay cạnh từng số, đăng ký thông tin chính chủ, giao tận nơi HCM.";
const CANONICAL = `${BASE_URL}/sim-tam-hoa`;

/**
 * Câu "số thật đang bán" — dùng CHUNG cho meta description và đoạn mở đầu dưới H1
 * (task 27/12 mục 3: đoạn mở đầu phải có cụm "sim tam hoa" + nói trang có số thật
 * đang bán, chỉ dùng câu đã có — câu này vốn là meta description của trang).
 */
const liveIntro = (count: number, min: number): string =>
  `${count.toLocaleString("vi-VN")} sim tam hoa MobiFone đuôi 000 đến 999, giá từ ${formatTrieu(min)}, niêm yết cạnh từng số. Đăng ký chính chủ, nhận SIM kiểm tra rồi mới trả tiền, giao tận nơi.`;

export async function generateMetadata(): Promise<Metadata> {
  // Kho tụt dưới ngưỡng → noindex, follow: giữ link equity, không đẩy trang
  // mỏng vào chỉ mục (cùng luật với /sim-nam-sinh/[year]).
  const { count, min } = await getTagInventory(TAG);
  const thin = count < MIN_INDEXABLE_INVENTORY;
  const live = count > 0 && min > 0;
  const countText = count.toLocaleString("vi-VN");
  const title = live ? `Sim Tam Hoa MobiFone Giá Từ ${formatTrieu(min)} — ${countText} Số Có Sẵn` : TITLE;
  const description = live ? liveIntro(count, min) : DESCRIPTION;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: CANONICAL },
    ...(thin ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: "website",
      title,
      description: "Sim tam hoa Mobifone — ba số cuối giống nhau. Giá công khai, đăng ký thông tin chính chủ.",
      url: CANONICAL,
      images: [{ url: "/share-banner.png?v=999", width: 1200, height: 630 }],
    },
  };
}

const faqItems = [
  {
    q: "Sim tam hoa là gì?",
    a: "Tam hoa là ba chữ số giống nhau đứng liền nhau ở cuối dãy — 0906.839.222, 0938.366.000. Cách gọi đến từ chỗ ba con số cùng mặt xếp thành một cụm, đọc lên nghe như một nhịp duy nhất. Trên kho này, một số vào nhóm tam hoa khi đúng ba chữ số cuối giống nhau. Dạng tam hoa kép — sáu số cuối AAA.BBB như 0903.111.222 — nằm chung trong danh sách tam hoa này; còn bốn số cuối giống nhau đã là tứ quý.",
  },
  {
    q: "Sim tam hoa giá bao nhiêu?",
    a: "Giá đi theo ba thứ: con số được lặp (888, 999 đắt hơn 222, 000), đầu số (090, 093 cao hơn 07x) và phần thân số phía trước. Cùng một cụm 888, số có thân dễ đọc luôn cao hơn số thân rối. Từng số trong kho đều hiện giá niêm yết, Quý khách so trực tiếp trên bảng phía dưới.",
  },
  {
    q: "Tam hoa nào được hỏi nhiều nhất?",
    a: "Cụm 888 và 999 được hỏi nhiều nhất — dân gian đọc 8 là phát, 9 là trường cửu. Kế đến là 666 (lộc) và 777. Cụm 000 lại được nhóm khách khác chọn: dãy tròn, gọn, rất dễ đọc qua điện thoại nên phù hợp làm số liên hệ cho cửa hàng.",
  },
  {
    q: "Sim tam hoa và sim tứ quý khác nhau ở đâu?",
    a: "Tam hoa là ba số cuối giống nhau, tứ quý là bốn. Hơn một chữ số nhưng độ khan chênh nhiều, nên tứ quý thường đắt hơn tam hoa cùng đầu số vài lần. Anh Chị cần một dãy dễ nhớ ở tầm giá vừa phải thì tam hoa là bậc hợp lý nhất trong nhóm số lặp.",
  },
  {
    q: "Mua sim tam hoa có đăng ký thông tin chính chủ được không?",
    a: "Được. Toàn bộ sim tại CHONSOMOBIFONE.COM đều đăng ký thông tin chính chủ. Quý khách nhận SIM, kiểm tra kỹ rồi mới thanh toán; thủ tục chính chủ làm tại cửa hàng MobiFone hoặc trên ứng dụng My Mobifone.",
  },
  {
    q: "Giao sim tam hoa mất bao lâu?",
    a: "30 phút giao toàn quốc kể từ lúc Quý khách chốt số. Quý khách thanh toán COD lúc nhận hoặc chuyển khoản trước.",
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

export default async function SimTamHoaPage() {
  const [snapshotSims, stats, tailGroups, combos] = await Promise.all([
    getCategorySnapshot({ tags: [TAG] }, 8),
    getTagInventory(TAG),
    getTagTail3Groups(TAG),
    getInStockDauSoCombos(),
  ]);

  // Combo "tam hoa × đầu số" đạt ngưỡng tồn kho (cùng danh sách với sitemap →
  // không bao giờ link vào trang noindex). GSC 11/2026: 20 trang
  // /sim-dau-so/*/tam-hoa nằm trong sitemap nhưng trang mẹ không link tới trang nào.
  const prefixRows = (
    await Promise.all(
      combos
        .filter((c) => c.loai === "tam-hoa")
        .map(async (c) => ({ dauso: c.dauso, stat: await getComboStat(c.dauso, "tam-hoa") })),
    )
  ).sort((a, b) => a.dauso.length - b.dauso.length || b.stat.count - a.stat.count || a.dauso.localeCompare(b.dauso));

  return (
    <>
      <main className="min-h-screen bg-background">
        <section
          style={{ minHeight: "clamp(300px, 38vw, 380px)" }}
          className="relative flex items-center bg-gradient-to-b from-primary via-primary-dark to-primary text-primary-foreground"
        >
          <CategoryHeroArt numerals={["777", "888"]} />
          <div className="container relative mx-auto px-4 py-6 text-center">
            <div className="mb-2 flex justify-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/30 bg-gold/15">
                <Sparkles className="h-5 w-5 text-gold" />
              </div>
            </div>
            <h1 className="mx-auto mb-3 max-w-3xl text-2xl font-extrabold leading-tight sm:text-3xl md:text-4xl">
              Sim Tam Hoa Mobifone — <span className="text-gold">222, 555, 888, 999</span>
            </h1>
            <p className="mx-auto mb-5 max-w-xl text-sm leading-relaxed text-primary-foreground/85 md:text-base">
              {stats.count > 0 && stats.min > 0
                ? liveIntro(stats.count, stats.min)
                : "Kho tam hoa đang cập nhật. Quý khách nhắn Zalo để đội ngũ tư vấn báo số vừa về."}
            </p>
            <div className="mx-auto flex max-w-md flex-col justify-center gap-2.5 sm:flex-row">
              <a
                href="#kho-sim"
                className="flex items-center justify-center gap-2 rounded-lg bg-gold px-7 py-2.5 font-bold text-header-bg shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-gold-light hover:shadow-xl"
              >
                <Star className="h-4 w-4" /> Xem kho sim tam hoa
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
            title="Sim Tam Hoa Mới Cập Nhật"
            searchPlaceholder="Nhập số cần tìm, hoặc *888 / *999 để xem đuôi tam hoa"
            emptyText="Kho tạm hết số khớp yêu cầu này. Quý khách thử tìm *888 hoặc *222, hoặc gọi 0933.686.666 để đội ngũ tư vấn lọc số theo đúng ngân sách."
            matchTags={[TAG]}
          />

          {/* ── 1. Mở bài: đọc một số tam hoa ─────────────────────────────── */}
          <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
            <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
              <span className="h-8 w-1 rounded-full bg-primary" />
              Sim tam hoa là gì? Đọc thử một số sẽ rõ
            </h2>
            <div className="space-y-4 leading-relaxed text-muted-foreground">
              <p>
                Thử đọc to số <strong className="text-foreground">0906.839.222</strong>. Phần đuôi chỉ mất một nhịp:
                &ldquo;hai hai hai&rdquo;. Ba chữ số giống nhau nằm liền nhau ở cuối dãy — đó là{" "}
                <strong className="text-foreground">tam hoa</strong>. Tên gọi mộc mạc như vậy: ba con số cùng mặt xếp
                thành một cụm.
              </p>
              <p>
                Trên kho này, luật nhận số tam hoa rất rõ: đúng ba chữ số cuối giống nhau. Dạng{" "}
                <strong className="text-foreground">tam hoa kép</strong> — sáu số cuối AAA.BBB như 0903.111.222 — nằm
                chung trong danh sách tam hoa này; dãy có bốn số cuối giống nhau đã bước sang{" "}
                <a href="/mua-sim-tu-quy" className="font-medium text-primary underline-offset-2 hover:underline">
                  tứ quý
                </a>
                . Nhờ vậy con số Quý khách thấy dưới đây đúng là số đuôi tam hoa, không lẫn tứ quý.
              </p>
            </div>
          </section>

          {/* ── 2. Khoảng giá thật, đọc từ kho lúc render ──────────────────── */}
          {stats.count > 0 && (
            <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
              <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
                <span className="h-8 w-1 rounded-full bg-primary" />
                Sim tam hoa giá bao nhiêu — số liệu từ kho
              </h2>
              <p className="mb-4 leading-relaxed text-muted-foreground">
                Kho đang có <strong className="text-foreground">{stats.count.toLocaleString("vi-VN")}</strong> số tam
                hoa. Số rẻ nhất <strong className="text-foreground">{formatTrieu(stats.min)}</strong>, phần đông nằm
                trong khoảng <strong className="text-foreground">{formatTrieu(stats.p25)}</strong> đến{" "}
                <strong className="text-foreground">{formatTrieu(stats.p75)}</strong>, mức giữa là{" "}
                {formatTrieu(stats.median)}. Dãy đẹp nhất lên tới {formatTrieu(stats.max)}.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Số lượng sim tam hoa theo từng khoảng giá</caption>
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th scope="col" className="py-2 pr-4 font-semibold text-foreground">Khoảng giá</th>
                      <th scope="col" className="py-2 font-semibold text-foreground">Số lượng đang có</th>
                    </tr>
                  </thead>
                  <tbody className="text-muted-foreground">
                    {stats.bands.map((band) => (
                      <tr key={band.label} className="border-b border-border last:border-0">
                        <td className="py-2 pr-4 font-medium text-foreground">{band.label}</td>
                        <td className="py-2">{band.count.toLocaleString("vi-VN")} số</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Bảng đếm trực tiếp trên kho lúc trang được cập nhật, nên con số nhích lên xuống theo lượng hàng bán ra.
                Quý khách muốn khoanh vùng theo ngân sách trước thì xem{" "}
                <a href="/sim-gia" className="font-medium text-primary underline-offset-2 hover:underline">
                  sim theo giá
                </a>
                .
              </p>
            </section>
          )}

          {/* ── 2b. Theo từng cụm 000 → 999 (GSC 11/2026: "sim tam hoa" pos ~18,
                 trang 2; thêm dữ liệu thật theo cụm để đón truy vấn "tam hoa 888/999…") */}
          {tailGroups.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
              <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
                <span className="h-8 w-1 rounded-full bg-primary" />
                Giá sim tam hoa theo từng cụm 000 đến 999
              </h2>
              <p className="mb-4 leading-relaxed text-muted-foreground">
                Cùng là tam hoa nhưng mỗi cụm một mặt bằng giá. Bảng dưới đếm trực tiếp trên kho: mỗi cụm còn bao nhiêu
                số, số rẻ nhất giá bao nhiêu. Quý khách gõ <strong className="text-foreground">*888</strong>,{" "}
                <strong className="text-foreground">*999</strong>… vào ô tìm phía trên để xem hết số của cụm đó.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Số lượng và giá sim tam hoa theo cụm ba số cuối</caption>
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th scope="col" className="py-2 pr-4 font-semibold text-foreground">Cụm</th>
                      <th scope="col" className="py-2 pr-4 font-semibold text-foreground">Đang có</th>
                      <th scope="col" className="py-2 pr-4 font-semibold text-foreground">Giá từ</th>
                      <th scope="col" className="py-2 pr-4 font-semibold text-foreground">Mức giữa</th>
                      <th scope="col" className="hidden py-2 font-semibold text-foreground sm:table-cell">Ví dụ rẻ nhất</th>
                    </tr>
                  </thead>
                  <tbody className="text-muted-foreground">
                    {tailGroups.map((g) => (
                      <tr key={g.tail} className="border-b border-border last:border-0">
                        <td className="py-2 pr-4 font-medium text-foreground">Tam hoa {g.tail}</td>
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
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Theo cách đọc dân gian, 8 là phát và 9 là trường cửu nên hai cụm này thường cao giá nhất; đây chỉ là
                quan niệm để tham khảo, giá thật vẫn phụ thuộc đầu số và phần thân số.
              </p>
            </section>
          )}

          {/* ── 2c. Theo đầu số → link xuống các trang /sim-dau-so/[x]/tam-hoa */}
          {prefixRows.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
              <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
                <span className="h-8 w-1 rounded-full bg-primary" />
                Sim tam hoa theo đầu số
              </h2>
              <p className="mb-4 leading-relaxed text-muted-foreground">
                Quý khách đã chọn sẵn đầu số quen (090, 093, 07x…) thì vào thẳng trang của đầu số đó: chỉ còn số tam
                hoa đúng đầu, kèm giá từng số.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Số lượng và khoảng giá sim tam hoa theo đầu số</caption>
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th scope="col" className="py-2 pr-4 font-semibold text-foreground">Đầu số</th>
                      <th scope="col" className="py-2 pr-4 font-semibold text-foreground">Đang có</th>
                      <th scope="col" className="py-2 font-semibold text-foreground">Giá từ</th>
                    </tr>
                  </thead>
                  <tbody className="text-muted-foreground">
                    {prefixRows.map(({ dauso, stat }) => (
                      <tr key={dauso} className="border-b border-border last:border-0">
                        <td className="py-2 pr-4">
                          <a
                            href={`/sim-dau-so/${dauso}/tam-hoa`}
                            className="font-medium text-primary underline-offset-2 hover:underline"
                          >
                            Sim tam hoa {dauso}
                          </a>
                        </td>
                        <td className="py-2 pr-4">{stat.count.toLocaleString("vi-VN")} số</td>
                        <td className="py-2 font-semibold text-foreground">{formatTrieu(stat.minPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {/* ── 3. Chọn cụm số nào ─────────────────────────────────────────── */}
          <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
            <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
              <span className="h-8 w-1 rounded-full bg-primary" />
              Cụm ba số nào đáng chọn — và ai thường chọn
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-secondary/30 p-4">
                <h3 className="mb-1.5 font-semibold text-foreground">888 và 999 — nhóm được hỏi nhiều nhất</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Dân gian đọc 8 là phát, 9 là trường cửu, nên hai cụm này luôn đi nhanh và giá cao hơn phần còn lại.
                  Chủ doanh nghiệp, người làm bất động sản hay chọn để in lên danh thiếp.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-secondary/30 p-4">
                <h3 className="mb-1.5 font-semibold text-foreground">666 và 777 — cân giữa ý nghĩa và giá</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  666 gắn với lộc, 777 gắn với may mắn. Hai cụm này giữ được lớp ý nghĩa mà giá dễ chịu hơn 888, phù hợp
                  Anh Chị mở cửa hàng, làm dịch vụ.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-secondary/30 p-4">
                <h3 className="mb-1.5 font-semibold text-foreground">000 và 111 — gọn, rất dễ đọc qua điện thoại</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Đuôi tròn, đọc một lần là khách ghi được. Nhóm này thường rẻ nhất trong tam hoa, hợp làm số nhận đơn
                  hàng hay số tổng đài nhỏ.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-secondary/30 p-4">
                <h3 className="mb-1.5 font-semibold text-foreground">Đầu số quyết định phần lớn giá</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {stats.topPrefixes.length > 0
                    ? `Kho tam hoa hiện tập trung ở đầu ${stats.topPrefixes
                        .slice(0, 3)
                        .map((p) => p.prefix)
                        .join(", ")}. Cùng một cụm ba số, đầu 090 và 093 luôn cao hơn 07x.`
                    : "Cùng một cụm ba số, đầu 090 và 093 luôn cao hơn 07x — đầu số cổ giữ giá tốt hơn."}
                </p>
              </div>
            </div>
          </section>

          {/* ── 4. Bảng giá thật + ItemList/Product/Offer ──────────────────── */}
          <CategorySimPriceList
            title="Giá sim tam hoa đang bán"
            sims={snapshotSims}
            pageUrl={CANONICAL}
            note="Bảng lấy 8 số tam hoa có giá thấp nhất trong kho tại thời điểm cập nhật."
          />

          <TrustCommitments />
          <LocalServiceLinks />
          {/* ── 6. FAQ ─────────────────────────────────────────────────────── */}
          <FaqAccordion items={faqItems} />

          {/* ── 7. Liên kết chéo trong cụm dạng số ─────────────────────────── */}
          <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
            <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
              <span className="h-8 w-1 rounded-full bg-primary" />
              Các dạng số gần với tam hoa
            </h2>
            <ul className="flex flex-wrap gap-3 text-sm">
              <li><a href="/mua-sim-tu-quy" className="font-medium text-primary underline-offset-2 hover:underline">Sim tứ quý</a></li>
              <li><a href="/sim-tu-quy-giua" className="font-medium text-primary underline-offset-2 hover:underline">Sim tứ quý giữa</a></li>
              <li><a href="/sim-ngu-quy" className="font-medium text-primary underline-offset-2 hover:underline">Sim ngũ quý</a></li>
              <li><a href="/sim-lap-kep" className="font-medium text-primary underline-offset-2 hover:underline">Sim lặp kép</a></li>
              <li><a href="/sim-ganh-dao" className="font-medium text-primary underline-offset-2 hover:underline">Sim gánh đảo</a></li>
              <li><a href="/sim-taxi" className="font-medium text-primary underline-offset-2 hover:underline">Sim taxi</a></li>
              <li><a href="/sim-than-tai" className="font-medium text-primary underline-offset-2 hover:underline">Sim thần tài</a></li>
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
              { name: "Sim tam hoa", path: "/sim-tam-hoa" },
            ]),
          ),
        }}
      />
    </>
  );
}
