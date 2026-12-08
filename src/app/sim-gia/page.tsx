import type { Metadata } from "next";
import Link from "next/link";
import { Phone } from "lucide-react";
import { buildBreadcrumb, BASE_URL } from "@/lib/seo";
import { formatTrieu, PRICE_BAND_SLUGS, resolvePriceBand, getBandInventory } from "@/lib/simDangSo";
import { KHO_229K_BAT } from "@/lib/kho229k";
import { formatPrice } from "@/lib/simUtils";
import type { NormalizedSIM } from "@/lib/simUtils";
import { formatSimQuyAware } from "@/lib/simDisplay";

export const revalidate = 300;

const ZALO_URL = "https://zalo.me/0933686666";

const TITLE = "Sim Số Đẹp Theo Giá | Chọn Đúng Ngân Sách";
const DESCRIPTION =
  "Chọn sim Mobifone theo đúng ngân sách: 1–3 triệu, 3–5 triệu, 5–10 triệu, 10–50 triệu. Mỗi dải một kho riêng, giá niêm yết công khai, đăng ký thông tin chính chủ.";
const CANONICAL = `${BASE_URL}/sim-gia`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: {
    type: "website",
    title: TITLE,
    description: "Sim Mobifone chia theo bốn dải giá, mỗi dải một kho riêng. Giá niêm yết công khai.",
    url: CANONICAL,
    images: [{ url: "/share-banner.png?v=999", width: 1200, height: 630 }],
  },
};

// Mô tả riêng cho từng dải — viết tay theo đặc điểm kho, KHÔNG sinh từ khuôn,
// để bốn thẻ trên hub không đọc như một câu nhân bốn lần.
const BAND_BLURB: Record<string, string> = {
  "1-3-trieu":
    "Dải đông hàng nhất kho. Đủ đuôi thần tài, lộc phát, gánh đảo cho Quý khách cần một số đẹp mà giữ ngân sách.",
  "3-5-trieu":
    "Bậc trung, nhiều tam hoa và lặp kép. Mức nhiều chủ shop chọn khi lấy số làm hotline nhận đơn.",
  "5-10-trieu":
    "Nhiều dãy đầu 090, 093 và đuôi tam hoa. Mức giá của số dùng lâu dài, in được lên danh thiếp.",
  "10-50-trieu":
    "Nhóm cao cấp: tứ quý, tam hoa kép, taxi và các đuôi tài lộc hiếm. Số ở đây giữ giá theo thời gian.",
};

/** Số dòng số thật trên mỗi thẻ dải. */
const SAMPLE_PER_BAND = 3;

/** Số đủ chuẩn để có trang riêng /sim/<số> (cùng regex với CategorySimPriceList). */
const VALID_SIM_DIGITS = /^0\d{9,10}$/;

/** Dải có thẻ nền tối viền vàng (dải cao cấp nhất). */
const PREMIUM_SLUG = "10-50-trieu";

/**
 * 3 số cho thẻ: ưu tiên `finest` (điểm đẹp cao nhất); thiếu thì bù từ `cheapest`
 * (hai danh sách vốn không trùng nhau, vẫn lọc id cho chắc). Chỉ lấy số có giá.
 */
const pickBandSims = (finest: NormalizedSIM[], cheapest: NormalizedSIM[]): NormalizedSIM[] => {
  const picked: NormalizedSIM[] = [];
  const seen = new Set<string>();
  for (const sim of [...finest, ...cheapest]) {
    if (picked.length >= SAMPLE_PER_BAND) break;
    if (sim.price <= 0 || seen.has(sim.id)) continue;
    seen.add(sim.id);
    picked.push(sim);
  }
  return picked;
};

export default async function SimGiaHubPage() {
  // Đếm tồn kho thật cho từng dải ngay lúc render — thẻ trên hub hiện số thật
  // thay vì con số viết cứng rồi mốc dần.
  const bands = await Promise.all(
    PRICE_BAND_SLUGS.map(async (slug) => {
      const band = resolvePriceBand(slug);
      if (!band) return null;
      const inv = await getBandInventory(band, SAMPLE_PER_BAND);
      return {
        slug,
        band,
        count: inv.count,
        min: inv.min,
        median: inv.median,
        sims: pickBandSims(inv.finest, inv.cheapest),
      };
    }),
  );
  const cards = bands.filter((b): b is NonNullable<typeof b> => b !== null);
  const bandNav = cards.map((c) => ({ slug: c.slug, label: c.band.label }));

  return (
    <>
      <main className="min-h-screen bg-background">
        {/* Hero thấp (A, 08/12/2026): mobile 390px phải thấy được thẻ dải giá ngay
            màn đầu, nên bỏ icon trang trí + minHeight lớn, chỉ còn H1, một câu
            phụ và thanh 4 nút dải giá (anchor tới thẻ bên dưới, không cần JS). */}
        <section className="relative bg-gradient-to-b from-primary via-primary-dark to-primary text-primary-foreground">
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.07]"
            style={{
              backgroundImage: `radial-gradient(circle at 25% 50%, hsl(var(--gold)) 0%, transparent 50%), radial-gradient(circle at 75% 50%, hsl(var(--gold)) 0%, transparent 50%)`,
            }}
          />
          <div className="container relative mx-auto px-4 py-4 text-center md:py-8">
            <h1 className="mx-auto mb-1.5 max-w-3xl text-xl font-extrabold leading-tight sm:text-3xl md:text-4xl">
              Chọn sim theo số tiền <span className="text-gold">Quý khách định chi</span>
            </h1>
            <p className="mx-auto mb-3 max-w-xl text-sm leading-snug text-primary-foreground/85 md:mb-5 md:text-base">
              Giá niêm yết từng số, đăng ký chính chủ, giao trong 30 phút.
            </p>
            <nav aria-label="Chọn dải giá" className="-mx-4 overflow-x-auto px-4 pb-1">
              <ul className="mx-auto flex w-max gap-2 md:flex-wrap md:justify-center">
                {bandNav.map((b) => (
                  <li key={b.slug}>
                    <a
                      href={`#dai-${b.slug}`}
                      className="block whitespace-nowrap rounded-full border border-gold/50 bg-header-bg/30 px-3.5 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:border-gold hover:bg-gold hover:text-header-bg sm:text-sm"
                    >
                      {b.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <a
              href={ZALO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mx-auto mt-3 inline-flex items-center justify-center gap-2 rounded-lg border border-primary-foreground/25 bg-primary-foreground/10 px-5 py-2 text-sm font-semibold text-primary-foreground transition-all duration-200 hover:bg-primary-foreground/20"
            >
              <Phone className="h-4 w-4" /> Tư vấn theo ngân sách
            </a>
          </div>
        </section>

        <div className="container mx-auto space-y-10 px-4 py-5 md:space-y-14 md:py-12">
          {/* ── 1. Bốn dải giá ─────────────────────────────────────────────── */}
          <section id="danh-sach-dai-gia" className="scroll-mt-[var(--nav-height)]">
            <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
              <span className="h-8 w-1 rounded-full bg-primary" />
              Bốn dải giá đang có hàng
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {cards.map((card) => {
                const premium = card.slug === PREMIUM_SLUG;
                const more = card.count - card.sims.length;
                return (
                  <article
                    key={card.slug}
                    id={`dai-${card.slug}`}
                    className={`flex scroll-mt-[var(--nav-height)] flex-col rounded-xl p-5 shadow-card ${
                      premium
                        ? "border border-gold/60 bg-header-bg text-header-foreground"
                        : "border border-border bg-card"
                    }`}
                  >
                    <h3 className="mb-3 text-lg font-bold">
                      <a
                        href={`/sim-gia/${card.slug}`}
                        className={`underline-offset-2 hover:underline ${premium ? "text-gold" : "text-foreground hover:text-primary"}`}
                      >
                        {card.band.label}
                      </a>
                    </h3>

                    {card.sims.length > 0 && (
                      <ul
                        className={`mb-3 divide-y rounded-lg border ${
                          premium ? "divide-white/10 border-white/15" : "divide-border border-border"
                        }`}
                      >
                        {card.sims.map((sim) => {
                          const rowClass = "flex items-center justify-between gap-3 px-3 py-2.5";
                          const body = (
                            <>
                              <span className="whitespace-nowrap font-semibold tracking-wide">
                                {formatSimQuyAware(sim.rawDigits || sim.formattedNumber)}
                              </span>
                              <span
                                className={`whitespace-nowrap text-sm font-semibold ${premium ? "text-gold" : "text-primary"}`}
                              >
                                {formatPrice(sim.price)}
                              </span>
                            </>
                          );
                          return (
                            <li key={sim.id}>
                              {/* Cùng luật link với CategorySimPriceList: chỉ trỏ /sim/<số> khi số hợp lệ. */}
                              {VALID_SIM_DIGITS.test(sim.rawDigits) ? (
                                <Link
                                  href={`/sim/${sim.rawDigits}`}
                                  className={`${rowClass} transition-colors ${premium ? "hover:bg-white/5" : "hover:bg-secondary/40"}`}
                                >
                                  {body}
                                </Link>
                              ) : (
                                <div className={rowClass}>{body}</div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    <p className={`text-sm leading-relaxed ${premium ? "text-header-foreground/75" : "text-muted-foreground"}`}>
                      {BAND_BLURB[card.slug]}
                    </p>
                    {card.count > 0 && (
                      <p className={`mt-2 text-sm ${premium ? "text-header-foreground/75" : "text-muted-foreground"}`}>
                        Đang có <strong className={premium ? "text-header-foreground" : "text-foreground"}>{card.count.toLocaleString("vi-VN")}</strong> số, mức
                        giữa {formatTrieu(card.median)}.
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
                      {more > 0 ? (
                        <span className={premium ? "text-header-foreground/75" : "text-muted-foreground"}>
                          +{more.toLocaleString("vi-VN")} số khác trong dải
                        </span>
                      ) : (
                        <span />
                      )}
                      <a
                        href={`/sim-gia/${card.slug}`}
                        className={`font-semibold underline-offset-2 hover:underline ${premium ? "text-gold" : "text-primary"}`}
                      >
                        Xem cả dải →
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* ── 2. Dưới 1 triệu thì xem đâu (ẩn khi kho 229K tắt) ─────────── */}
          {KHO_229K_BAT && (
          <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
            <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
              <span className="h-8 w-1 rounded-full bg-primary" />
              Ngân sách dưới 1 triệu — xem kho khuyến mãi
            </h2>
            <p className="leading-relaxed text-muted-foreground">
              Dưới 1 triệu, kho số đẹp thường xuyên còn rất ít hàng nên chúng tôi không mở một danh sách riêng dễ trống.
              Chỗ đáng xem ở tầm này là{" "}
              <a href="/mua-sim-gia-re" className="font-medium text-primary underline-offset-2 hover:underline">
                kho SIM khuyến mãi đồng giá
              </a>{" "}
              — mọi số cùng một mức giá, một phần kèm sẵn gói cước, Quý khách chỉ việc chọn dãy ưng ý. Cần trả dần cho
              một số ở tầm cao hơn thì xem{" "}
              <a href="/sim-tra-gop" className="font-medium text-primary underline-offset-2 hover:underline">
                mua sim trả góp
              </a>
              .
            </p>
          </section>
          )}

          {/* ── 3. Liên kết chéo sang cụm dạng số ──────────────────────────── */}
          <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
            <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
              <span className="h-8 w-1 rounded-full bg-primary" />
              Hoặc chọn theo dạng số
            </h2>
            <ul className="flex flex-wrap gap-3 text-sm">
              <li><a href="/sim-tam-hoa" className="font-medium text-primary underline-offset-2 hover:underline">Sim tam hoa</a></li>
              <li><a href="/sim-tu-quy-giua" className="font-medium text-primary underline-offset-2 hover:underline">Sim tứ quý giữa</a></li>
              <li><a href="/sim-ganh-dao" className="font-medium text-primary underline-offset-2 hover:underline">Sim gánh đảo</a></li>
              <li><a href="/sim-lap-kep" className="font-medium text-primary underline-offset-2 hover:underline">Sim lặp kép</a></li>
              <li><a href="/sim-de-nho" className="font-medium text-primary underline-offset-2 hover:underline">Sim dễ nhớ</a></li>
              <li><a href="/sim-taxi" className="font-medium text-primary underline-offset-2 hover:underline">Sim taxi</a></li>
              <li><a href="/sim-tien-len" className="font-medium text-primary underline-offset-2 hover:underline">Sim tiến lên</a></li>
              <li><a href="/mua-sim-tu-quy" className="font-medium text-primary underline-offset-2 hover:underline">Sim tứ quý</a></li>
              <li><a href="/sim-than-tai" className="font-medium text-primary underline-offset-2 hover:underline">Sim thần tài</a></li>
              <li><a href="/sim-dau-so" className="font-medium text-primary underline-offset-2 hover:underline">Sim theo đầu số</a></li>
            </ul>
          </section>
          {/* ── Mở bài (chuyển xuống cuối trang 08/12/2026, giữ nguyên chữ cho SEO) */}
          <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
            <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
              <span className="h-8 w-1 rounded-full bg-primary" />
              Đặt ngân sách trước, chọn số sau
            </h2>
            <div className="space-y-4 leading-relaxed text-muted-foreground">
              <p>
                Phần lớn khách hỏi số theo hai cách. Cách thứ nhất: nói dạng số muốn — tam hoa, thần tài, tứ quý. Cách
                thứ hai, và cũng là cách nhanh hơn: nói luôn khoảng tiền định chi. Kho lọc theo ngân sách rồi Quý khách
                chọn dãy đẹp nhất trong tầm đó.
              </p>
              <p>
                Bốn dải dưới đây bao phủ gần như toàn bộ hàng đang bán. Mỗi dải có một trang riêng, kèm bảng giá số thật
                và danh sách những dạng số đang có nhiều nhất trong dải.
              </p>
            </div>
          </section>
        </div>
      </main>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildBreadcrumb([
              { name: "Trang chủ", path: "/" },
              { name: "Sim theo giá", path: "/sim-gia" },
            ]),
          ),
        }}
      />
    </>
  );
}
