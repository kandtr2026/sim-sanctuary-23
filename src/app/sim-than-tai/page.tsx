import type { Metadata } from "next";
import CategorySimGrid from "@/components/CategorySimGrid";
import CategorySimPriceList from "@/components/CategorySimPriceList";
import TrustCommitments from "@/components/TrustCommitments";
import FaqAccordion from "@/components/FaqAccordion";
import LocalServiceLinks from "@/components/LocalServiceLinks";
import { buildBreadcrumb } from "@/lib/seo";
import { KHO_229K_BAT } from "@/lib/kho229k";
import { getTagInventory, getThanTaiTailGroups, formatTrieu } from "@/lib/simDangSo";
import { getCategorySnapshot } from "@/lib/serverSimData";
import { formatSIMNumber } from "@/lib/simUtils";

export const revalidate = 300;

// Tên tag lấy ĐÚNG chuỗi trong ALL_SIM_TAGS (src/lib/simUtils.ts).
const TAG = "Thần tài";

const TITLE = "Sim Thần Tài 39 79 | Kho Sim Thần Tài Mobifone";
const DESCRIPTION =
  "Quý khách chọn sim thần tài Mobifone đẹp: đuôi 39 thần tài nhỏ, 79 thần tài lớn, 7939. Giá niêm yết công khai, đăng ký thông tin chính chủ, giao tận nơi HCM.";
const CANONICAL = "https://www.chonsomobifone.com/sim-than-tai";

// GSC 28 ngày tới 12/11/2026: 6 imp, pos 5.5, 0 click ("mobi thần tài") — title
// cũ không có giá, không có số lượng. Khi kho có số, title/meta lấy số lượng + giá
// thấp nhất thật từ kho (cùng cách đã làm cho /sim-tam-hoa, /sim-lap-kep, /sim-ngu-quy).
export async function generateMetadata(): Promise<Metadata> {
  const { count, min } = await getTagInventory(TAG);
  const live = count > 0 && min > 0;
  const countText = count.toLocaleString("vi-VN");
  const title = live
    ? `Sim Thần Tài MobiFone Giá Từ ${formatTrieu(min)} — ${countText} Số Đuôi 39, 79`
    : TITLE;
  const description = live
    ? `${countText} sim thần tài MobiFone đuôi 39, 79, 3979, 7939, giá từ ${formatTrieu(min)}, niêm yết cạnh từng số. Đăng ký chính chủ, nhận SIM kiểm tra rồi mới thanh toán.`
    : DESCRIPTION;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: CANONICAL },
    openGraph: {
      title,
      description,
      url: CANONICAL,
      type: "website",
      locale: "vi_VN",
    },
  };
}

const faqItems = [
  {
    "q": "Sim thần tài là gì?",
    "a": "Sim thần tài là SIM có đuôi 39 hoặc 79. Các đuôi 3979 và 7939 cũng thuộc nhóm này."
  },
  {
    "q": "Đuôi 39 và 79 khác nhau thế nào?",
    "a": "Theo quan niệm dân gian, 39 là thần tài nhỏ, còn 79 là thần tài lớn. Với cùng đầu số, đuôi 79 thường có giá cao hơn 39."
  },
  {
    "q": "Sim thần tài giá bao nhiêu?",
    "a": "Quý khách xem giá cạnh từng số và bảng theo khoảng giá ngay trên trang. Giá phụ thuộc vào đuôi, đầu số và phần thân số phía trước."
  },
  {
    "q": "Sim thần tài có hợp mệnh, hợp tuổi không?",
    "a": "Theo quan niệm dân gian, mỗi người có thể chọn số theo mệnh hoặc tuổi. Quý khách có thể xem thêm trang sim theo mệnh để tham khảo."
  },
  {
    "q": "Sim thần tài khác sim ông địa và lộc phát thế nào?",
    "a": "Sim thần tài có đuôi 39 hoặc 79. Sim ông địa có đuôi 38, 78; sim lộc phát có đuôi 68, 86."
  },
  {
    "q": "Sim có được đăng ký chính chủ không?",
    "a": "SIM được đăng ký thông tin chính chủ. Quý khách nhận SIM, kiểm tra rồi mới thanh toán; cần tư vấn có thể gọi hoặc nhắn Zalo 0933.686.666."
  }
];

// Chữ do Terra viết 04/12/2026 (GSC 90 ngày: "sim thần tài" 0 imp — trang chỉ có lưới số, thiếu nội dung).
const INTRO: string[] = [
  "Sim thần tài là số điện thoại có đuôi 39 hoặc 79. Nhóm này cũng gồm các số có đuôi 3979 và 7939.",
  "Theo quan niệm dân gian, 39 là thần tài nhỏ, còn 79 là thần tài lớn. Người kinh doanh, mở cửa hàng hay chọn những đuôi này.",
  "Ví dụ dạng chung 0906.xxx.x79 được đọc theo từng số ở đầu, kết thúc bằng bảy chín. Đây là cách viết minh họa, không phải số SIM cụ thể."
];

const CHON: { h: string; p: string }[] = [
  {
    "h": "Đuôi 39",
    "p": "Theo quan niệm dân gian, số 3 đọc gần như tài, số 9 gợi trường cửu. Đuôi 39 được gọi là thần tài nhỏ."
  },
  {
    "h": "Đuôi 79",
    "p": "Theo quan niệm dân gian, số 7 đọc gần như thất. Tuy vậy, cụm 79 gắn với ông Thần Tài nên vẫn được chuộng."
  },
  {
    "h": "Cặp 3979 và 7939",
    "p": "Quý khách có thể chọn đuôi 3979 hoặc 7939 nếu muốn ghép cả hai cặp thần tài. Gõ *7939 vào ô tìm kiếm để lọc số."
  },
  {
    "h": "Đầu số và giá",
    "p": "Đầu số 090, 093 cổ giữ giá hơn đầu 07x. Phần thân số phía trước và đuôi số cũng ảnh hưởng đến giá."
  }
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqItems.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.a,
    },
  })),
};

export default async function SimThanTaiPage() {
  const [snapshotSims, stats, tailGroups] = await Promise.all([
    getCategorySnapshot({ tags: [TAG] }, 8),
    getTagInventory(TAG),
    getThanTaiTailGroups(TAG),
  ]);
  const card = "rounded-xl border border-border bg-card p-6 shadow-card md:p-8";
  const h2 = "mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl";
  const bar = <span className="h-8 w-1 rounded-full bg-primary" />;
  const lnk = "font-medium text-primary underline-offset-2 hover:underline";

  return (
    <>
      <main className="min-h-screen bg-background pb-12">
        <div className="container mx-auto px-4 pt-3 pb-2">
          {/* Vào thẳng việc chính: Kho sim 100% + Bộ lọc */}
          <CategorySimGrid
            title="Sim Thần Tài Mobifone"
            searchPlaceholder="Nhập số cần tìm, ví dụ *39, *79, 090*..."
            emptyText="Kho tạm hết số khớp bộ lọc này. Quý khách thử đổi khoảng giá hoặc đầu số, hoặc gọi 0933.686.666 để nhân viên hỗ trợ tìm nhanh."
            matchSuffixes={["39", "79"]}
          />

          <div className="mt-8 space-y-6 pt-6 border-t border-border/40">
            {/* 1. Sim thần tài là gì */}
            <section className={card}>
              <h2 className={h2}>{bar}Sim thần tài là gì?</h2>
              <div className="space-y-3 leading-relaxed text-muted-foreground">
                {INTRO.map((t) => (
                  <p key={t}>{t}</p>
                ))}
              </div>
            </section>

            {/* 2. Giá theo nhóm đuôi — đếm thật từ kho lúc render */}
            {tailGroups.length > 0 && (
              <section className={card}>
                <h2 className={h2}>{bar}Giá sim thần tài theo đuôi 39, 79, 3979, 7939</h2>
                <p className="mb-4 leading-relaxed text-muted-foreground">
                  Kho đang có <strong className="text-foreground">{stats.count.toLocaleString("vi-VN")}</strong> số thần
                  tài, giá từ <strong className="text-foreground">{formatTrieu(stats.min)}</strong>. Quý khách gõ{" "}
                  <strong className="text-foreground">*79</strong>, <strong className="text-foreground">*39</strong> hoặc{" "}
                  <strong className="text-foreground">*7939</strong> vào ô tìm phía trên để xem hết số của nhóm đó.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <caption className="sr-only">Số lượng và giá sim thần tài theo đuôi</caption>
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
                          <td className="py-2 pr-4 font-medium text-foreground">Đuôi {g.tail}</td>
                          <td className="py-2 pr-4">{g.count.toLocaleString("vi-VN")} số</td>
                          <td className="py-2 pr-4 font-semibold text-foreground">{formatTrieu(g.min)}</td>
                          <td className="py-2 pr-4">{formatTrieu(g.median)}</td>
                          <td className="hidden py-2 sm:table-cell">
                            <a href={`/sim/${g.sample}`} className={lnk}>{formatSIMNumber(g.sample)}</a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* 3. Giá theo khoảng */}
            {stats.bands.length > 0 && (
              <section className={card}>
                <h2 className={h2}>{bar}Sim thần tài theo khoảng giá</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <caption className="sr-only">Số lượng sim thần tài theo khoảng giá</caption>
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
                  Bảng đếm trực tiếp trên kho, con số thay đổi theo lượng hàng bán ra. Xem thêm{" "}
                  <a href="/sim-gia" className={lnk}>sim theo giá</a>.
                </p>
              </section>
            )}

            {/* 4. Chọn đuôi nào */}
            <section className={card}>
              <h2 className={h2}>{bar}Chọn đuôi thần tài nào</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {CHON.map((x) => (
                  <div key={x.h} className="rounded-xl border border-border bg-secondary/30 p-4">
                    <h3 className="mb-1.5 font-semibold text-foreground">{x.h}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{x.p}</p>
                  </div>
                ))}
              </div>
            </section>

            <CategorySimPriceList
              title="Giá sim thần tài đang bán"
              sims={snapshotSims}
              pageUrl={CANONICAL}
              note="Bảng lấy 8 số thần tài có giá thấp nhất trong kho tại thời điểm cập nhật."
            />

            <TrustCommitments />
            <FaqAccordion items={faqItems} />
            <LocalServiceLinks />

            <section className="rounded-xl border border-border bg-card p-6 shadow-card">
              <h2 className="mb-4 flex items-center gap-3 text-lg font-bold text-primary">
                <span className="h-6 w-1 rounded-full bg-primary" />
                Xem thêm các dòng sim khác
              </h2>
              <ul className="flex flex-wrap gap-3 text-sm">
                <li><a href="/sim-loc-phat" className="font-medium text-primary underline-offset-2 hover:underline">Sim lộc phát</a></li>
                <li><a href="/sim-ong-dia" className="font-medium text-primary underline-offset-2 hover:underline">Sim ông địa</a></li>
                <li><a href="/sim-theo-menh" className="font-medium text-primary underline-offset-2 hover:underline">Sim theo mệnh</a></li>
                <li><a href="/mua-sim-tu-quy" className="font-medium text-primary underline-offset-2 hover:underline">Sim tứ quý</a></li>
                <li><a href="/sim-tam-hoa" className="font-medium text-primary underline-offset-2 hover:underline">Sim tam hoa</a></li>
                <li><a href="/sim-phong-thuy-hop-menh" className="font-medium text-primary underline-offset-2 hover:underline">Sim phong thủy hợp mệnh</a></li>
                <li><a href="/sim-nam-sinh" className="font-medium text-primary underline-offset-2 hover:underline">Sim năm sinh</a></li>
                {KHO_229K_BAT && (
                  <li><a href="/mua-sim-gia-re" className="font-medium text-primary underline-offset-2 hover:underline">Sim giá rẻ</a></li>
                )}
              </ul>
            </section>
          </div>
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
              { name: "Sim thần tài", path: "/sim-than-tai" },
            ]),
          ),
        }}
      />
    </>
  );
}
