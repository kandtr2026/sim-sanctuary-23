import Link from "next/link";
import { getCategorySnapshot, type SnapshotFilter } from "@/lib/serverSimData";
import { planSimDisplay } from "@/lib/simDisplay";
import type { NormalizedSIM } from "@/lib/simUtils";
import { NL_META, nangLuongCuaCap } from "@/lib/batCuc";
import { CHIP_LOAI_CLASS } from "@/components/blog/batCucStyles";
import { DUOI_CAT_DU_PHONG, capDuoi, locSimDuoiKhongHung, loaiCuaCap, rutMauCachDeu } from "@/lib/batCucSoi";

interface ArticleSimTableProps {
  /** Tiêu đề khối, hiện dạng h3 trong bài. */
  title: string;
  filter: SnapshotFilter;
  limit?: number;
  /** Trang danh mục để xem thêm — bắt buộc, đây là link nội bộ chính của khối. */
  moreHref: string;
  moreLabel: string;
  /** Câu chú thích dưới bảng (nguồn dữ liệu, thời điểm). */
  note?: string;
  /**
   * "table" (mặc định, hành vi cũ của mọi bài) hoặc "cards": thẻ số lớn + chip
   * năng lượng 4 số cuối, cả thẻ link sang /sim/{số}. Chỉ bài Bát Cực dùng cards.
   */
  variant?: "table" | "cards";
  /**
   * Chỉ giữ số mà 3 cặp của 4 số cuối không có cặp hung (Bát Cực). Mặc định
   * false — các bài khác không đổi.
   */
  chiDuoiCat?: boolean;
  /**
   * Khi `chiDuoiCat` lọc xong còn dưới MIN_SAU_LOC số: nới sang các đuôi này
   * (mặc định: các cặp Sinh Khí / Thiên Y / Diên Niên từ engine).
   */
  duPhongSuffixes?: string[];
}

/** Ít hơn ngần này số sau lọc "đuôi không hung" thì nới sang đuôi cát dự phòng. */
const MIN_SAU_LOC = 4;

const priceFormatter = new Intl.NumberFormat("vi-VN");

/**
 * Bảng SIM THẬT chèn giữa bài viết — số thật, giá thật, lấy từ kho ngay lúc
 * render (Server Component) nên có mặt trong HTML thô, không cần JavaScript.
 *
 * Vì sao làm khối này: khảo sát các site sim đang top cho thấy họ chỉ chèn số
 * MẪU đã che chữ (dạng `09x.86.68.86`) hoặc link suông về trang lọc — không nơi
 * nào đưa số thật kèm giá vào giữa bài. Đây là điểm khác biệt rẻ nhất mà cũng
 * hữu ích nhất cho người đọc: đọc xong lý thuyết là thấy ngay số đang còn hàng.
 *
 * Ghi chú kỹ thuật:
 *  - Link "Đặt mua" trỏ /mua-ngay/{id} — route này bị chặn trong robots.txt,
 *    nên gắn rel="nofollow" để không đẩy bot vào URL đã disallow.
 *  - CỐ Ý không phát Product/Offer JSON-LD ở trang bài: đánh dấu sản phẩm nên
 *    nằm ở trang bán, không nằm trong bài kiến thức. Trang danh mục đã có schema
 *    riêng của nó.
 *  - Kho rỗng hoặc lỗi đọc kho → getCategorySnapshot trả [] → khối tự ẩn, bài
 *    vẫn đọc bình thường.
 */
export default async function ArticleSimTable({
  title,
  filter,
  limit = 8,
  moreHref,
  moreLabel,
  note,
  variant = "table",
  chiDuoiCat = false,
  duPhongSuffixes = DUOI_CAT_DU_PHONG,
}: ArticleSimTableProps) {
  // `getCategorySnapshot` sắp giá tăng dần, nên lấy đúng `limit` số đầu sẽ ra một
  // bảng mà cả 8 dòng cùng một mức giá thấp nhất — đọc xong không biết dòng số này
  // trải giá tới đâu. Lấy rộng hơn rồi rút mẫu cách đều để bảng có cả số rẻ nhất
  // lẫn số tầm trên, vẫn giữ thứ tự tăng dần.
  //
  // `chiDuoiCat`: kho thật 20/12 cho thấy chỉ ~1/3 số rẻ nhất đuôi 68/86 qua lọc
  // (24/64), nên pool lấy rộng gấp 5 lần trước khi lọc. Vẫn dưới MIN_SAU_LOC thì
  // nới sang đuôi cát dự phòng — không bao giờ tự bịa số.
  let pool = await getCategorySnapshot(filter, limit * (chiDuoiCat ? 40 : 8));
  let daNoi = false;
  if (chiDuoiCat) {
    pool = locSimDuoiKhongHung(pool);
    if (pool.length < MIN_SAU_LOC && duPhongSuffixes.length > 0) {
      const them = locSimDuoiKhongHung(
        await getCategorySnapshot({ ...filter, suffixes: duPhongSuffixes }, limit * 40),
      ).filter((s) => !pool.some((p) => p.id === s.id));
      if (them.length > 0) {
        daNoi = true;
        pool = [...pool, ...them].sort((a, b) => a.price - b.price);
      }
    }
  }
  if (pool.length === 0) return null;

  const sims = rutMauCachDeu(pool, limit);

  if (variant === "cards") {
    return (
      <SimCards
        title={title}
        sims={sims}
        moreHref={moreHref}
        moreLabel={moreLabel}
        note={note}
        chiDuoiCat={chiDuoiCat}
        daNoi={daNoi}
      />
    );
  }

  return (
    <section className="my-7 rounded-xl border border-gold/30 bg-card p-4 md:p-5">
      <h3 className="!mt-0 mb-1 text-base font-semibold text-gold md:text-lg">{title}</h3>
      <p className="mb-3 text-xs text-muted-foreground">
        Số thật đang còn trong kho, giá đã niêm yết — bảng lấy rải từ mức thấp nhất lên dần để Quý
        khách thấy khoảng giá của dòng số này.
      </p>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-card-elevated">
              <th scope="col" className="border-b border-border px-3 py-2.5 text-left font-semibold text-gold">
                Số SIM
              </th>
              <th scope="col" className="border-b border-border px-3 py-2.5 text-left font-semibold text-gold">
                Giá bán
              </th>
              <th scope="col" className="border-b border-border px-3 py-2.5 text-right font-semibold text-gold">
                &nbsp;
              </th>
            </tr>
          </thead>
          <tbody>
            {sims.map((sim, index) => (
              <tr key={sim.id} className={index % 2 === 1 ? "bg-card/60" : undefined}>
                <td className="whitespace-nowrap border-b border-border/60 px-3 py-2.5 font-semibold tracking-wide text-foreground">
                  {/* Cách chấm dấu đi qua planSimDisplay — nguồn duy nhất của
                      luật hiển thị số (xem src/lib/simDisplay.ts). Không tự
                      split('.') ở đây. */}
                  {planSimDisplay(sim.rawDigits, "", sim.displayNumber).display}
                </td>
                <td className="whitespace-nowrap border-b border-border/60 px-3 py-2.5 text-body">
                  {priceFormatter.format(sim.price)} đ
                </td>
                <td className="whitespace-nowrap border-b border-border/60 px-3 py-2.5 text-right">
                  <a
                    href="https://zalo.me/0933686666"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-sim-number={sim.rawDigits || sim.displayNumber}
                    className="text-xs font-semibold text-sky-500 hover:underline"
                  >
                    Chat Zalo
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-sm">
        <Link href={moreHref} className="font-medium text-gold hover:underline">
          {moreLabel} →
        </Link>
      </p>
      {note ? <p className="mt-1.5 text-xs text-muted-foreground">{note}</p> : null}
    </section>
  );
}

/** Chip năng lượng của các cặp 4 số cuối — màu cát / hung / trung tính, không chỉ bằng chữ. */
function ChipDuoi({ digits }: { digits: string }) {
  return (
    <ul className="mt-2.5 flex gap-1.5" aria-label="Năng lượng 4 số cuối">
      {capDuoi(digits).map((cap, i) => {
        const nl = nangLuongCuaCap(cap);
        const loai = loaiCuaCap(cap);
        return (
          <li
            key={`${cap}-${i}`}
            className={`flex min-w-0 flex-1 flex-col items-center rounded-md border px-1 py-1 leading-tight ${CHIP_LOAI_CLASS[loai]}`}
          >
            <span className="text-sm font-semibold tabular-nums">{cap}</span>
            <span className="truncate text-[10px] opacity-90">{nl ? NL_META[nl].label : "Trung tính"}</span>
          </li>
        );
      })}
    </ul>
  );
}

interface SimCardsProps {
  title: string;
  sims: NormalizedSIM[];
  moreHref: string;
  moreLabel: string;
  note?: string;
  chiDuoiCat: boolean;
  daNoi: boolean;
}

/**
 * Dạng THẺ cho bài Bát Cực: khách vào từ điện thoại cần thấy số to, đọc ngay
 * năng lượng đuôi và bấm thẳng sang trang số. Cả thẻ là link /sim/{số} (link
 * phủ kiểu "stretched"), nút Zalo nằm trên lớp phủ nên vẫn bấm riêng được —
 * không lồng <a> trong <a>.
 *
 * Zalo: repo đã xác nhận zalo.me KHÔNG nhận nội dung soạn sẵn (?text làm link
 * lỗi, xem useConversionTracker) → giữ link Zalo sạch như các trang khác;
 * data-sim-number để listener chuyển đổi biết khách bấm từ số nào.
 */
function SimCards({ title, sims, moreHref, moreLabel, note, chiDuoiCat, daNoi }: SimCardsProps) {
  return (
    <section className="not-prose my-7 rounded-xl border border-gold/30 bg-card p-4 md:p-5">
      <h3 className="mb-1 text-base font-semibold text-gold md:text-lg">{title}</h3>
      <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
        Số thật đang còn trong kho, giá niêm yết.
        {chiDuoiCat ? " Chỉ hiện số mà 4 số cuối không có cặp hung." : ""}
        {daNoi ? " Đuôi chính còn ít số đạt, nên bổ sung số có đuôi Sinh Khí, Thiên Y, Diên Niên." : ""}
        {" "}Chạm vào thẻ để xem luận giải đầy đủ.
      </p>

      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {sims.map((sim) => {
          const digits = sim.rawDigits || sim.displayNumber.replace(/\D/g, "");
          const display = planSimDisplay(sim.rawDigits, "", sim.displayNumber).display;
          return (
            <li
              key={sim.id}
              className="relative rounded-lg border border-border bg-card-elevated p-3 transition-colors hover:border-gold/60"
            >
              <div className="flex items-baseline justify-between gap-2">
                <Link
                  href={`/sim/${digits}`}
                  className="min-w-0 text-xl font-bold tabular-nums tracking-wide text-foreground after:absolute after:inset-0 after:rounded-lg after:content-[''] md:text-2xl"
                >
                  {display}
                </Link>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-gold">
                  {priceFormatter.format(sim.price)} đ
                </span>
              </div>
              <ChipDuoi digits={digits} />
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">Xem luận giải →</span>
                <a
                  href="https://zalo.me/0933686666"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-sim-number={digits}
                  aria-label={`Chat Zalo hỏi số ${display}`}
                  className="relative z-10 rounded-md border border-gold/50 px-3 py-1.5 text-xs font-semibold text-gold transition-colors hover:bg-gold hover:text-header-bg"
                >
                  Chat Zalo
                </a>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-sm">
        <Link href={moreHref} className="font-medium text-gold hover:underline">
          {moreLabel} →
        </Link>
      </p>
      {note ? <p className="mt-1.5 text-xs text-muted-foreground">{note}</p> : null}
    </section>
  );
}
