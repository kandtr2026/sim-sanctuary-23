import type { Metadata } from "next";
import Link from "next/link";
import { buildArticle, buildBreadcrumb } from "@/lib/seo";
import { articleOgImages } from "@/lib/articleSeo";
import ArticleStockSims from "@/components/blog/ArticleStockSims";

const TITLE = "Cách Xem Sim Phong Thủy Hợp Tuổi Chính Xác Nhất";
const DESCRIPTION =
  "3 cách xem SIM phong thủy hợp tuổi: theo ngũ hành bản mệnh, âm dương tương phối, và cách tính sim đại cát chia 80.";
const PATH = "/tin-tuc/cach-xem-sim-phong-thuy-hop-tuoi";
const _og = articleOgImages("cach-xem-sim-phong-thuy-hop-tuoi");

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: {
    canonical: `https://www.chonsomobifone.com${PATH}`,
  },
  openGraph: {
    type: "article",
    title: TITLE,
    description: DESCRIPTION,
    url: `https://www.chonsomobifone.com${PATH}`,
    images: _og.openGraph,
  },
  twitter: _og.twitter,
};

// Khối "Sim MobiFone gợi ý" cuối bài đọc kho thật → ISR mỗi giờ (như gia-sim-so-dep-mobifone).
export const revalidate = 3600;

export default function TinTucBai4Page() {
  return (
    <>
      <main className="container mx-auto px-4 py-8">
        <article className="max-w-4xl mx-auto">
          <h1 className="text-2xl md:text-3xl font-bold text-primary mb-6">
            Cách Xem Sim Phong Thủy Hợp Tuổi Chính Xác Nhất
          </h1>

          <div className="space-y-4 text-body">
            <p>
              Một dãy số hợp phong thủy giúp Quý khách vững vàng hơn khi trao số cho đối tác, và theo quan niệm dân gian còn được tin là thuận đường tài lộc. Dưới đây là 3 cách xem sim phong thủy hợp tuổi được dùng phổ biến nhất hiện nay.
            </p>

            <h2 className="text-xl md:text-2xl font-bold text-primary mt-8 mb-4">
              1. Xem sim hợp tuổi theo Ngũ Hành Bản Mệnh
            </h2>

            <p>
              Đây là yếu tố quan trọng nhất. Mỗi người sinh ra đều thuộc một trong năm mệnh: Kim, Mộc, Thủy, Hỏa, Thổ. Hãy chọn số điện thoại chứa các con số tương sinh với bản mệnh:
            </p>

            <ul className="list-disc pl-6 space-y-2">
              <li>Mệnh Kim: Nên chọn số có đuôi 2, 5, 8 (Thổ sinh Kim) hoặc 6, 7 (Kim hợp Kim).</li>
              <li>Mệnh Mộc: Ưu tiên số có đuôi 0, 1 (Thủy sinh Mộc) hoặc 3, 4 (Mộc hợp Mộc).</li>
              <li>Mệnh Thủy: Hợp với số đuôi 6, 7 (Kim sinh Thủy) hoặc 0, 1 (Thủy hợp Thủy).</li>
              <li>Mệnh Hỏa: Nên chọn số đuôi 3, 4 (Mộc sinh Hỏa) hoặc 9 (Hỏa hợp Hỏa).</li>
              <li>Mệnh Thổ: Hợp với số đuôi 9 (Hỏa sinh Thổ) hoặc 2, 5, 8 (Thổ hợp Thổ).</li>
            </ul>

            <h2 className="text-xl md:text-2xl font-bold text-primary mt-8 mb-4">
              2. Quy tắc Âm Dương Tương Phối
            </h2>

            <p>
              Một số sim phong thủy đẹp cần có sự cân bằng giữa số chẵn và số lẻ:
            </p>

            <ul className="list-disc pl-6 space-y-2">
              <li>Số chẵn (0, 2, 4, 6, 8): Mang năng lượng Âm.</li>
              <li>Số lẻ (1, 3, 5, 7, 9): Mang năng lượng Dương.</li>
            </ul>

            <p>
              Tỷ lệ vàng: Một số sim có 5 số chẵn và 5 số lẻ được xem là cân bằng trọn vẹn. Người thuộc nhóm tuổi &ldquo;Dương mệnh&rdquo; nên chọn sim lệch âm (nhiều số chẵn hơn) để trung hòa, và ngược lại.
            </p>

            <h2 className="text-xl md:text-2xl font-bold text-primary mt-8 mb-4">
              3. Cách tính Sim Đại Cát (Chia cho 80)
            </h2>

            <p>
              Đây là phương pháp phổ biến để kiểm tra độ &ldquo;cát - hung&rdquo; của 4 số cuối điện thoại:
            </p>

            <ol className="list-decimal pl-6 space-y-2">
              <li>Bước 1: Lấy 4 số cuối điện thoại chia cho 80.</li>
              <li>Bước 2: Lấy kết quả vừa tính được trừ đi phần số nguyên.</li>
              <li>Bước 3: Lấy số thập phân còn lại nhân với 80.</li>
              <li>Bước 4: Đối chiếu kết quả với bảng tra cứu đại cát.</li>
            </ol>

            <p>
              Ví dụ: Kết quả ra 01 (Đại Cát), 03 (Vạn sự hanh thông), 05 (Làm ăn phát đạt).
            </p>

            <h2 className="text-xl md:text-2xl font-bold text-primary mt-8 mb-4">
              4. Tổng kết
            </h2>

            <p>
              Chọn sim hợp tuổi là việc cân ba lớp cùng lúc: bản mệnh, âm dương và những con số mang ý nghĩa riêng với từng người. Một dãy số hài hoà sẽ theo Quý khách suốt nhiều năm làm ăn, nên đáng để dành thêm ít phút đối chiếu trước khi chốt.
            </p>

            <p>
              Để kiểm tra nhanh phần đuôi số, mời Quý khách dùng{" "}
              <Link href="/sim-phong-thuy" className="text-gold hover:underline font-semibold">
                công cụ xem sim phong thủy hợp tuổi
              </Link>{" "}
              của CHONSOMOBIFONE.COM. Cần thêm ý kiến, đội ngũ tư vấn luôn sẵn sàng đồng hành.
            </p>
          </div>

          <ArticleStockSims phongThuy />
        </article>
      </main>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildArticle({
              headline: TITLE,
              description: DESCRIPTION,
              path: PATH,
              datePublished: "2026-01-20T00:00:00+07:00",
              dateModified: "2026-08-04T00:00:00+07:00",
              image: "https://www.chonsomobifone.com/share-banner.png",
            }),
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildBreadcrumb([
              { name: "Trang chủ", path: "/" },
              { name: "Tin tức", path: "/tin-tuc" },
              { name: TITLE, path: PATH },
            ]),
          ),
        }}
      />
    </>
  );
}
