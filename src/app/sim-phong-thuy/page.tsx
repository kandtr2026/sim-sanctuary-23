import type { Metadata } from "next";
import { Suspense } from "react";
import { Sparkles } from "lucide-react";
import SimHopTuoiTool from "./SimHopTuoiTool";
import FaqAccordion from "@/components/FaqAccordion";
import LocalServiceLinks from "@/components/LocalServiceLinks";
import { HEXAGRAMS, getHexagramFromSuffix } from "@/lib/hexagrams";

// GSC 11/2026: "bói sim" 15 imp, pos 9.6, 0 click → title nhắm thẳng "bói sim điện thoại"
// + "4 số cuối chia 80" (Google Suggest), giữ nguyên URL đã index.
const TITLE = "Bói SIM Điện Thoại Hợp Tuổi Miễn Phí – 4 Số Cuối Chia 80 Quẻ";
const DESCRIPTION =
  "Bói SIM điện thoại miễn phí: nhập ngày sinh xem số hợp tuổi, hợp mệnh; tra 4 số cuối chia 80 ra quẻ Kinh Dịch. Kết quả tham khảo, kèm kho SIM MobiFone có sẵn.";
const CANONICAL = "https://www.chonsomobifone.com/sim-phong-thuy";

// Ví dụ minh họa lấy từ chính bảng 80 quẻ của engine (không viết tay để khỏi lệch).
const EXAMPLE_SUFFIXES = ["8386", "6868", "3979"];
const EXAMPLES = EXAMPLE_SUFFIXES.map((s) => ({ suffix: s, rem: parseInt(s, 10) % 80 || 80, h: getHexagramFromSuffix(s) }));
const DAI_CAT = Object.values(HEXAGRAMS).filter((h) => h.level === "Đại cát");

// Bảng 80 quẻ render phía server (GSC: "bói sim" từng 43 imp pos 9.6 tháng 10/2026,
// về 0 từ cuối 10 — HTML thô chỉ có 3 ví dụ, công cụ chạy client). Lấy thẳng từ
// HEXAGRAMS để không lệch với engine chấm điểm.
const ALL_HEXAGRAMS = Object.values(HEXAGRAMS).sort((a, b) => a.index - b.index);
const LEVEL_ORDER = ["Đại cát", "Cát", "Bình thường", "Hung", "Đại hung"] as const;
const LEVEL_COUNTS = LEVEL_ORDER.map((level) => ({
  level,
  count: ALL_HEXAGRAMS.filter((h) => h.level === level).length,
}));
const LEVEL_CLASS: Record<string, string> = {
  "Đại cát": "text-gold font-semibold",
  "Cát": "text-emerald-400",
  "Bình thường": "text-muted-foreground",
  "Hung": "text-red-400",
  "Đại hung": "text-red-500 font-semibold",
};

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: {
    type: "website",
    title: TITLE,
    description: "Xem SIM hợp tuổi theo ngày sinh, giờ sinh và giới tính. Điểm chấm theo ngũ hành, âm dương, quẻ dịch.",
    url: CANONICAL,
    images: [
      {
        url: "https://www.chonsomobifone.com/og-sim-phong-thuy.png?v=1",
        width: 1200,
        height: 630,
      },
    ],
  },
};

const faqData = [
  {
    question: "Bói SIM phong thủy trên site có ý nghĩa gì?",
    answer:
      "Đây là cách xem tham khảo theo quan niệm dân gian: hệ thống đối chiếu ngày sinh, giờ sinh, giới tính với dãy số để gợi ý SIM dễ nhớ, hợp mệnh và cân bằng hơn. Kết quả không phải cam kết đổi vận hay bảo đảm tài lộc, mà là bộ lọc giúp Quý khách chọn số phù hợp ngân sách và sở thích.",
  },
  {
    question: "Công cụ tìm SIM hợp tuổi hoạt động như thế nào?",
    answer:
      "Quý khách nhập ngày sinh (chọn Dương lịch hoặc Âm lịch), giờ sinh và giới tính. Ngày dương lịch được quy về năm âm lịch (sinh trước Tết thì tính theo năm trước), rồi hệ thống tính mệnh theo nạp âm Can–Chi, cung phi Bát Trạch và trạng thái Âm–Dương, sau đó chấm điểm từng SIM trong kho theo ngũ hành, âm dương, tổng nút và quẻ Kinh Dịch. Bát Cực Linh Số dùng để lọc số khi Quý khách chọn mục tiêu.",
  },
  {
    question: "Mệnh được tính như thế nào?",
    answer:
      "Mệnh (Kim, Mộc, Thủy, Hỏa, Thổ) được xác định từ Thiên Can – Địa Chi của năm sinh âm lịch theo nạp âm 60 hoa giáp. Ví dụ người sinh năm 1990 (Canh Ngọ) thuộc mệnh Thổ (Lộ Bàng Thổ); riêng người sinh trước Tết Canh Ngọ (27/01/1990 dương lịch) vẫn thuộc tuổi Kỷ Tỵ, mệnh Mộc (Đại Lâm Mộc).",
  },
  {
    question: "Tổng nút là gì và vì sao nên chọn sim nhiều nút?",
    answer:
      "Tổng nút = tổng các chữ số của SIM chia 10 lấy số dư. SIM có 7–9 nút được xem là đại cát, mang lại cảm giác vẹn toàn và may mắn cho kinh doanh.",
  },
  {
    question: "Bói SIM 4 số cuối chia 80 làm thế nào?",
    answer:
      "Lấy 4 số cuối của SIM chia cho 80, phần dư là số thứ tự quẻ (dư 0 thì tính là quẻ 80). Ví dụ đuôi 8386: 8386 chia 80 dư 66, ứng với quẻ 66. Theo quan niệm dân gian, quẻ Cát / Đại cát được xem là số đuôi đẹp; đây là cách xem tham khảo, không phải cam kết vận may.",
  },
  {
    question: "Đuôi số đẹp như 6868 có chắc ra quẻ tốt không?",
    answer:
      "Không hẳn. Đuôi 6868 chia 80 dư 68, theo bảng 80 quẻ thuộc nhóm Hung, dù cặp 68 được nhiều người ưa vì đọc là “lộc phát”. Vì vậy nên xem tổng hợp cả mệnh, âm dương, tổng nút và sở thích cá nhân thay vì chỉ một tiêu chí.",
  },
  {
    question: "Làm sao để đặt mua SIM sau khi xem kết quả?",
    answer:
      "Quý khách bấm ĐẶT MUA ở số đã chọn, điền thông tin nhận hàng hoặc bấm Chat Zalo để nhân viên giữ số ngay. Giao 30 phút nội thành TP.HCM, đăng ký thông tin chính chủ, nhận hàng kiểm tra mới thanh toán.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqData.map((f) => ({
    "@type": "Question",
    name: f.question,
    acceptedAnswer: { "@type": "Answer", text: f.answer },
  })),
};

const PILLARS = [
  {
    title: "1. Ngũ hành bản mệnh & quan hệ sinh – khắc",
    body: "Mỗi người thuộc một mệnh Kim, Mộc, Thủy, Hỏa, Thổ theo nạp âm năm sinh. Số hợp tuổi là số có nhiều chữ số tương sinh hoặc đồng hành với bản mệnh, tránh chữ số tương khắc.",
  },
  {
    title: "2. Cân bằng Âm – Dương",
    body: "Số chẵn (Âm), số lẻ (Dương). Cung phi và giờ sinh cho biết Quý khách thiên Âm hay Dương. Số lý tưởng cần Âm – Dương bù trừ để giữ cân bằng.",
  },
  {
    title: "3. Tổng nút cao (≥ 7 nút)",
    body: "Tổng nút = tổng các chữ số chia 10 lấy dư. SIM đạt 7–9 nút được đánh giá tốt, thuận buồm xuôi gió.",
  },
  {
    title: "4. Quẻ dịch tốt (80 quẻ Kinh Dịch)",
    body: "4 số cuối chia 80 lấy quẻ. Ưu tiên SIM có quẻ Cát / Đại cát như 'Làm ăn phát đạt', 'Tên tuổi 4 phương', 'Thuận lợi xương thịnh'.",
  },
  {
    title: "5. (Phụ) Cặp số đẹp & cấu trúc đuôi",
    body: "Cộng điểm nhỏ cho đuôi tam hoa, tứ quý, sảnh tiến và các cặp đuôi được ưa chuộng như 68, 86, 39, 79. Bát Cực Linh Số (Sinh Khí, Thiên Y, Diên Niên, Phục Vị…) không cộng vào điểm, mà dùng để lọc khi Quý khách chọn mục tiêu kích hoạt.",
  },
];

export default function SimPhongThuyPage() {
  return (
    <>
      <main className="flex-1 flex flex-col bg-gradient-to-b from-neutral-950 via-neutral-900 to-neutral-950 pb-36">
        <div className="flex-1 container mx-auto px-3 sm:px-4 py-3 sm:py-6">
          <div className="max-w-6xl mx-auto">
            {/* Header tối giản để đẩy Form tra cứu lên ngay màn hình đầu tiên */}
            <div className="text-center mb-3 sm:mb-6">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-gold/10 border border-gold/30 px-2.5 py-0.5 text-[10px] sm:text-xs font-semibold text-gold mb-1">
                <Sparkles className="h-3 w-3" />
                <span>Bói SIM phong thủy • Bát Tự &amp; 80 Quẻ Kinh Dịch MobiFone</span>
              </div>
              <h1 className="text-lg sm:text-3xl font-extrabold text-foreground tracking-tight">
                Bói SIM Điện Thoại <span className="text-gold">Hợp Tuổi Theo Ngày Sinh</span>
              </h1>
              <p className="hidden sm:block text-xs sm:text-sm text-muted-foreground/80 mt-1 max-w-lg mx-auto">
                Nhập ngày sinh để xem SIM hợp tuổi, hợp mệnh và chấm điểm ngũ hành, âm dương, tổng nút, quẻ dịch trên kho hơn 50.000 SIM MobiFone.
              </p>
              {/* Trang bói → kho mua (25/11/2026): /sim-phong-thuy-hop-menh nhắm "sim phong thủy". */}
              <a
                href="/sim-phong-thuy-hop-menh"
                className="mt-2 inline-flex items-center rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs sm:text-sm font-semibold text-gold transition hover:bg-gold/20"
              >
                Mua sim phong thủy MobiFone theo mệnh →
              </a>
            </div>

            {/* Client Tool */}
            <Suspense fallback={<div className="h-96 rounded-2xl bg-card/50 animate-pulse" />}>
              <SimHopTuoiTool />
            </Suspense>

            {/* SEO Content: 5 Trụ Cột Thu Gọn */}
            <div className="mt-12 rounded-2xl border border-border/60 bg-card/60 p-5 sm:p-7">
              <div className="mb-6 rounded-2xl border border-gold/25 bg-gold/10 p-4 sm:p-5">
                <p className="text-sm font-semibold text-gold">Đang tìm “bói sim” hoặc “boi sim”?</p>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-muted-foreground">
                  Công cụ này dùng đúng engine chấm điểm của Chọn Số MobiFone để xem một số có hợp
                  tuổi, hợp mệnh không. Quý khách nên xem kết quả như một bộ lọc tham khảo theo quan
                  niệm dân gian: chọn số dễ nhớ, giá hợp ngân sách trước, rồi dùng điểm phong thủy để
                  so sánh giữa các SIM đang phân vân.
                </p>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-foreground mb-2 flex items-center gap-2">
                <span className="h-4 w-1 rounded-full bg-gold" />
                Cơ chế bói SIM: 5 trụ cột phong thủy
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                {PILLARS.map((p) => (
                  <div key={p.title} className="rounded-xl border border-border/40 bg-background/50 p-3.5">
                    <h3 className="text-xs sm:text-sm font-bold text-gold">{p.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{p.body}</p>
                  </div>
                ))}
              </div>

              {/* Ví dụ 4 số cuối chia 80 — lấy từ bảng quẻ thật của engine */}
              <div className="mt-6 pt-5 border-t border-border/40">
                <h2 className="text-base sm:text-lg font-bold text-foreground mb-2 flex items-center gap-2">
                  <span className="h-4 w-1 rounded-full bg-gold" />
                  Bói SIM 4 số cuối chia 80: ví dụ cụ thể
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Lấy 4 số cuối chia 80, phần dư là số quẻ (dư 0 tính là quẻ 80). Bảng dưới tính bằng
                  đúng bảng 80 quẻ mà công cụ phía trên dùng, chỉ để tham khảo theo quan niệm dân gian.
                </p>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm">
                    <thead>
                      <tr className="text-left text-gold">
                        <th className="py-1.5 pr-3">4 số cuối</th>
                        <th className="py-1.5 pr-3">Chia 80 dư</th>
                        <th className="py-1.5 pr-3">Mức</th>
                        <th className="py-1.5">Ý nghĩa quẻ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {EXAMPLES.map((e) => (
                        <tr key={e.suffix} className="border-t border-border/30 text-muted-foreground">
                          <td className="py-1.5 pr-3 font-semibold text-foreground">{e.suffix}</td>
                          <td className="py-1.5 pr-3">{e.rem}</td>
                          <td className="py-1.5 pr-3">{e.h?.level}</td>
                          <td className="py-1.5">{e.h?.title}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
                  Các quẻ xếp mức Đại cát trong bảng: {DAI_CAT.map((h) => h.index).join(", ")}. Muốn
                  xem nhanh một số cụ thể, Quý khách nhập ngày sinh ở công cụ phía trên rồi bấm vào
                  SIM để thấy quẻ, mệnh và tổng nút.
                </p>
              </div>

              {/* Bảng tra đủ 80 quẻ — server render, cùng bảng với engine */}
              <div className="mt-6 pt-5 border-t border-border/40">
                <h2 className="text-base sm:text-lg font-bold text-foreground mb-2 flex items-center gap-2">
                  <span className="h-4 w-1 rounded-full bg-gold" />
                  Bảng tra 80 quẻ bói SIM theo 4 số cuối
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Lấy 4 số cuối chia 80, tìm số dư ở cột &ldquo;Quẻ&rdquo; để xem mức và ý nghĩa. Trong 80
                  quẻ có{" "}
                  {LEVEL_COUNTS.map((c, i) => (
                    <span key={c.level}>
                      <strong className={LEVEL_CLASS[c.level]}>
                        {c.count} quẻ {c.level}
                      </strong>
                      {i < LEVEL_COUNTS.length - 1 ? ", " : "."}
                    </span>
                  ))}{" "}
                  Bảng chỉ để tham khảo theo quan niệm dân gian, không phải cam kết vận may.
                </p>
                <div className="mt-3 max-h-[28rem] overflow-y-auto overflow-x-auto rounded-xl border border-border/40">
                  <table className="w-full text-xs sm:text-sm">
                    <caption className="sr-only">Bảng 80 quẻ Kinh Dịch tra theo 4 số cuối SIM chia 80</caption>
                    <thead className="sticky top-0 bg-neutral-900">
                      <tr className="text-left text-gold">
                        <th scope="col" className="py-1.5 px-3">Quẻ</th>
                        <th scope="col" className="py-1.5 pr-3">Mức</th>
                        <th scope="col" className="py-1.5 pr-3">Ý nghĩa</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ALL_HEXAGRAMS.map((h) => (
                        <tr key={h.index} className="border-t border-border/30 text-muted-foreground">
                          <td className="py-1.5 px-3 font-semibold text-foreground">{h.index}</td>
                          <td className={`py-1.5 pr-3 whitespace-nowrap ${LEVEL_CLASS[h.level]}`}>{h.level}</td>
                          <td className="py-1.5 pr-3">{h.title}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
                  Ví dụ đuôi 3979: 3979 chia 80 dư {3979 % 80}, tra dòng quẻ {3979 % 80} ở bảng trên. Quý khách
                  muốn tra cả số 10 chữ số (ý nghĩa, nhà mạng, giá nếu còn trong kho) thì dùng{" "}
                  <a href="/tra-cuu-sim" className="font-medium text-gold underline-offset-2 hover:underline">
                    tra cứu sim
                  </a>
                  ; xem theo mệnh thì vào{" "}
                  <a href="/sim-theo-menh" className="font-medium text-gold underline-offset-2 hover:underline">
                    sim theo mệnh
                  </a>{" "}
                  hoặc{" "}
                  <a href="/sim-hop-tuoi" className="font-medium text-gold underline-offset-2 hover:underline">
                    sim hợp tuổi theo năm sinh
                  </a>
                  .
                </p>
              </div>

              {/* FAQ */}
              <div className="mt-6 pt-5 border-t border-border/40">
                <h3 className="text-sm font-bold text-foreground mb-3">Câu hỏi thường gặp về SIM phong thủy</h3>
                <FaqAccordion items={faqData.map((f) => ({ q: f.question, a: f.answer }))} />
              </div>
            </div>

            <LocalServiceLinks className="mt-6" />
          </div>
        </div>
      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
    </>
  );
}
