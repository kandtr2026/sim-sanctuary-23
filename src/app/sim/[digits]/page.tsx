import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Phone, MessageCircle, CheckCircle, ChevronRight } from "lucide-react";
import type { NormalizedSIM } from "@/lib/simUtils";
import { formatPrice } from "@/lib/simUtils";
import { formatSimQuyAware } from "@/lib/simDisplay";
import {
  findSimByDigits,
  getIndexableSimDigits,
  isIndexableSim,
  getCategorySnapshot,
  getServerSims,
} from "@/lib/serverSimData";
import { BASE_URL, buildBreadcrumb } from "@/lib/seo";
import { describeSimTags, primaryTagMeta } from "@/lib/simMeta";
import TrustCommitments from "@/components/TrustCommitments";
import PhongThuyStory from "./PhongThuyStory";
import GoiYSimTot from "./GoiYSimTot";
import ExpandableSimGrid from "./ExpandableSimGrid";
import HoldSimButton from "./HoldSimButton";
import SimStickyBar from "./SimStickyBar";
import SimSoldView from "./SimSoldView";
import SoVuaXem from "@/components/SoVuaXem";
import { diemTongHop, nguHanhCuaSo } from "@/lib/phongThuy";
import { KHO_229K_BAT } from "@/lib/kho229k";
import {
  dauSoLinkFor,
  holdSimMessage,
  isValidSimDigits,
  menhLinkFor,
  priceBandLinkFor,
  simSubline,
} from "@/lib/simLienQuan";

// ISR: mỗi trang số làm tươi mỗi 5 phút. Số đã bán → lần regenerate kế tiếp
// `findSimByDigits` trả null → trang "số đã có chủ" (HTTP 200, noindex, 6 số
// cùng nét còn hàng — task 26/12 mục A). Dãy không phải số 10 chữ số → 404 như
// cũ. dynamicParams=true
// (mặc định) nên số ngoài tập prerender vẫn render on-demand cho khách bấm từ
// thẻ/Zalo — chỉ số "giá trị cao" mới được index (xem robots trong metadata).
export const revalidate = 300;
export const dynamicParams = true;

const CALL_NUMBER = "0933686666";
const CALL_DISPLAY = "0933.686.666";

type Props = { params: Promise<{ digits: string }> };

/** Prerender sẵn top số đẹp nhất; phần còn lại dựng on-demand qua ISR. */
export async function generateStaticParams(): Promise<{ digits: string }[]> {
  const digits = await getIndexableSimDigits(300);
  return digits.map((d) => ({ digits: d }));
}

const carrierLabel = (sim: NormalizedSIM): string =>
  sim.network && sim.network !== "Khác" ? sim.network : "";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { digits } = await params;
  const sim = await findSimByDigits(digits);
  if (!sim) {
    if (!isValidSimDigits(digits)) {
      return {
        title: { absolute: "Không tìm thấy số | CHONSOMOBIFONE.COM" },
        robots: { index: false, follow: true },
      };
    }
    // Số đã bán: 200 + noindex,follow, canonical về chính nó (không về trang chủ).
    const soldFormatted = formatSimQuyAware(digits);
    const soldCanonical = `/sim/${digits}`;
    const soldTitle = `Sim ${soldFormatted} đã có chủ`;
    const soldDescription = `${soldFormatted} vừa có chủ nhân. Bên em giữ sẵn vài số cùng nét cho Quý khách.`;
    return {
      title: { absolute: `${soldTitle} | CHONSOMOBIFONE.COM` },
      description: soldDescription,
      alternates: { canonical: soldCanonical },
      robots: { index: false, follow: true },
      openGraph: {
        type: "website",
        title: soldTitle,
        description: soldDescription,
        url: `${BASE_URL}${soldCanonical}`,
        images: [{ url: `${BASE_URL}/share-banner.png?v=999`, width: 1200, height: 630 }],
      },
    };
  }

  const formatted = formatSimQuyAware(sim.rawDigits);
  const carrier = carrierLabel(sim);
  const orderable = sim.price > 0;
  const priceLabel = formatPrice(sim.price);
  const primary = primaryTagMeta(sim);
  const canonical = `/sim/${sim.rawDigits}`;

  const title = orderable
    ? `Sim ${formatted} giá ${priceLabel}`
    : `Sim ${formatted}${carrier ? ` ${carrier}` : ""}`;

  const description =
    `Sim ${formatted}${carrier ? ` (${carrier})` : ""}` +
    `${primary ? ` — ${primary.label}` : ""}. ` +
    `${orderable ? `Giá niêm yết ${priceLabel}. ` : ""}` +
    `Đăng ký thông tin chính chủ, giao 30 phút toàn quốc. Nhắn Zalo hoặc gọi ${CALL_DISPLAY} để chốt số.`;

  return {
    title: { absolute: `${title} | CHONSOMOBIFONE.COM` },
    description,
    alternates: { canonical },
    // Chỉ số giá trị cao mới cho index; số thường vẫn có trang nhưng noindex để
    // không phình chỉ mục. follow=true để crawler vẫn đi tiếp các link nội bộ.
    robots: { index: isIndexableSim(sim), follow: true },
    openGraph: {
      type: "website",
      title,
      description,
      url: `${BASE_URL}${canonical}`,
      images: [{ url: `${BASE_URL}/share-banner.png?v=999`, width: 1200, height: 630 }],
    },
  };
}

export default async function SimDetailPage({ params }: Props) {
  const { digits } = await params;
  const sim = await findSimByDigits(digits);
  if (!sim) {
    if (!isValidSimDigits(digits)) notFound();
    return <SimSoldView digits={digits} />;
  }

  const formatted = formatSimQuyAware(sim.rawDigits);
  const carrier = carrierLabel(sim);
  const orderable = sim.price > 0;
  const priceLabel = formatPrice(sim.price);
  const tagMetas = describeSimTags(sim);
  const primary = primaryTagMeta(sim);
  const canonical = `/sim/${sim.rawDigits}`;

  // Số cùng nhóm: cùng dạng chính (thần tài, tứ quý…) hoặc cùng đầu số; loại
  // chính nó. Nối link nội bộ sang các trang /sim/* khác để crawler đi sâu.
  const relatedRaw = await getCategorySnapshot(
    primary ? { tags: [primary.label] } : { prefixes: [sim.prefix3] },
    12,
  );
  const related = relatedRaw.filter((s) => s.rawDigits !== sim.rawDigits).slice(0, 8);

  // A Khoa 14/09: gợi ý số hợp phong thủy HƠN nhưng CÙNG TẦM GIÁ (bằng giá hoặc
  // nhỉnh ≤50%, KHÔNG đẩy số đắt hẳn). Chấm bằng chính engine đang tư vấn
  // (chamBatCuc), giữ số điểm cao hơn số đang xem, ưu tiên điểm cao + giá gần nhất.
  // Cắt 400 số gần giá nhất trước khi chấm cho nhẹ build/ISR.
  const curScore = diemTongHop(sim.rawDigits).diem;
  const goiY: NormalizedSIM[] =
    sim.price > 0
      ? (await getServerSims())
          .filter(
            (s) => s.rawDigits !== sim.rawDigits && s.price >= sim.price && s.price <= sim.price * 1.5,
          )
          .sort((a, b) => a.price - b.price)
          .slice(0, 400)
          .map((s) => ({ s, sc: diemTongHop(s.rawDigits).diem }))
          .filter((x) => x.sc > curScore + 0.05)
          .sort((a, b) => b.sc - a.sc || a.s.price - b.s.price)
          .slice(0, 8)
          .map((x) => x.s)
      : [];

  // Link Zalo sạch (không ?text): Zalo không hỗ trợ prefill tin nhắn qua URL, gắn
  // query làm link ra lỗi "This page doesn't exist" (góp ý #24).
  const zaloHref = `https://zalo.me/${CALL_NUMBER}`;

  // ── JSON-LD: Product (+ Offer nếu có giá) ──────────────────────────────────
  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `SIM ${formatted}`,
    brand: { "@type": "Brand", name: "MobiFone" },
    category: primary?.label ?? "SIM số đẹp",
    description:
      `SIM số đẹp ${formatted}${carrier ? ` — ${carrier}` : ""}` +
      `${tagMetas.length ? ` (${tagMetas.map((t) => t.label).join(", ")})` : ""}.` +
      `${orderable ? ` Giá niêm yết ${priceLabel}.` : ""}`,
    url: `${BASE_URL}${canonical}`,
    ...(orderable
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "VND",
            price: sim.price,
            availability: "https://schema.org/InStock",
            url: `${BASE_URL}${canonical}`,
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = buildBreadcrumb([
    { name: "Trang chủ", path: "/" },
    ...(primary?.path ? [{ name: `Sim ${primary.label}`, path: primary.path }] : []),
    { name: `SIM ${formatted}`, path: canonical },
  ]);

  // Hero (task 26/12 mục B): dòng nhỏ dưới H1 + link danh mục liên quan.
  const hanh = nguHanhCuaSo(sim.rawDigits).chinh;
  const subline = simSubline({ carrier, primaryTag: primary?.label ?? null, hanh });
  const holdMessage = holdSimMessage(formatted, priceLabel);
  const categoryLinks = [
    dauSoLinkFor(sim.rawDigits),
    priceBandLinkFor(sim.price),
    menhLinkFor(sim.rawDigits),
  ].filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <>
      <main className="min-h-screen bg-background">
        {/* ── Hồ sơ số: số + giá + CTA ─────────────────────────────────────── */}
        <section className="relative bg-gradient-to-b from-primary via-primary-dark to-primary text-primary-foreground">
          <div className="container mx-auto px-4 py-6 md:py-10">
            {/* Breadcrumb hiển thị — ẩn ở ≤ 640px (JSON-LD BreadcrumbList vẫn giữ). */}
            <nav aria-label="Breadcrumb" className="mb-5 hidden sm:block">
              <ol className="flex flex-wrap items-center gap-1 text-xs text-primary-foreground/70">
                <li>
                  <Link href="/" className="hover:text-gold">Trang chủ</Link>
                </li>
                {primary?.path && (
                  <>
                    <ChevronRight aria-hidden className="h-3 w-3" />
                    <li>
                      <Link href={primary.path} className="hover:text-gold">Sim {primary.label}</Link>
                    </li>
                  </>
                )}
                <ChevronRight aria-hidden className="h-3 w-3" />
                <li className="text-primary-foreground/90">SIM {formatted}</li>
              </ol>
            </nav>

            <h1 className="sim-number-h1">{formatted}</h1>
            {subline && <p className="mt-1.5 text-sm text-primary-foreground/80">{subline}</p>}

            <p className="mt-4 inline-flex items-baseline rounded-lg border border-gold/60 px-3 py-1.5 text-xl font-bold text-primary-foreground">
              {priceLabel}
            </p>
            <p className="mt-2 text-sm text-primary-foreground/85">
              Nhận SIM, kiểm tra rồi mới thanh toán (COD).
            </p>

            {/* CTA: Zalo-first (chép câu giữ số) + gọi */}
            <div id="sim-hero-cta" className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <HoldSimButton
                message={holdMessage}
                simNumber={sim.rawDigits}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-gold px-6 py-3 font-bold text-header-bg shadow-lg transition hover:-translate-y-0.5 hover:bg-gold-light"
              >
                <MessageCircle aria-hidden className="h-5 w-5" /> Giữ số {formatted} qua Zalo
              </HoldSimButton>
              <a
                href={`tel:${CALL_NUMBER}`}
                data-sim-number={sim.rawDigits}
                aria-label={`Gọi tư vấn hotline ${CALL_DISPLAY}`}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-primary-foreground/25 bg-primary-foreground/10 px-6 py-3 font-semibold text-primary-foreground transition hover:bg-primary-foreground/20"
              >
                <Phone aria-hidden className="h-5 w-5" /> Gọi {CALL_DISPLAY}
              </a>
            </div>
          </div>
        </section>

        <div className="container mx-auto space-y-8 px-4 py-6 md:space-y-12 md:py-10">
          {/* ── Số vừa xem (giúp khách nhảy lại số đã xem, khỏi lạc) ─────────── */}
          <SoVuaXem current={{ d: sim.rawDigits, label: formatted, p: sim.price }} />

          {/* ── Chấm điểm phong thủy — GIỮ NGUYÊN, hiện đủ (luật 1) ─────────── */}
          <PhongThuyStory digits={sim.rawDigits} formatted={formatted} zaloHref={zaloHref} />

          {/* ── Ý nghĩa số ──────────────────────────────────────────────────── */}
          <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
            <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
              <span className="h-8 w-1 rounded-full bg-primary" />
              Ý nghĩa &amp; thông tin số {formatted}
            </h2>

            <div className="space-y-4 leading-relaxed text-muted-foreground">
              <p>
                {carrier ? (
                  <>
                    Số <strong className="text-foreground">{formatted}</strong> là SIM{" "}
                    <strong className="text-foreground">{carrier}</strong>
                  </>
                ) : (
                  <>
                    Số <strong className="text-foreground">{formatted}</strong>
                  </>
                )}
                {tagMetas.length > 0 ? (
                  <>
                    {" "}thuộc dòng{" "}
                    <strong className="text-foreground">
                      {tagMetas.map((t) => t.label).join(", ")}
                    </strong>
                    . Tổng các chữ số bằng {sim.sumDigits}.
                  </>
                ) : (
                  <> . Tổng các chữ số bằng {sim.sumDigits}.</>
                )}{" "}
                {orderable
                  ? `Giá niêm yết công khai ${priceLabel}, không phát sinh chi phí khác.`
                  : "Số này được báo giá trực tiếp — Quý khách nhắn Zalo hoặc gọi để nhận giá."}
              </p>

              {tagMetas.length > 0 && (
                <ul className="space-y-2">
                  {tagMetas.map((t) => (
                    <li key={t.label} className="flex items-start gap-2">
                      <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span>
                        <strong className="text-foreground">{t.label}:</strong> {t.blurb}
                        {t.path && (
                          <>
                            {" "}
                            <Link
                              href={t.path}
                              className="font-medium text-primary underline-offset-2 hover:underline"
                            >
                              Xem thêm sim {t.label.toLowerCase()}
                            </Link>
                          </>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Link nội bộ: đầu số + tầm giá + mệnh — một dòng link chữ. */}
              {categoryLinks.length > 0 && (
                <p className="text-sm">
                  {categoryLinks.map((l, i) => (
                    <span key={l.href}>
                      {i > 0 && <span className="px-1.5 text-muted-foreground/60">·</span>}
                      <Link href={l.href} className="font-medium text-primary underline-offset-2 hover:underline">
                        {l.label}
                      </Link>
                    </span>
                  ))}
                </p>
              )}
            </div>
          </section>

          {/* ── Cam kết ─────────────────────────────────────────────────────── */}
          <TrustCommitments />

          {/* ── Số cùng nhóm (link nội bộ sang /sim/*) ──────────────────────── */}
          {related.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
              <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-primary md:text-2xl">
                <span className="h-8 w-1 rounded-full bg-primary" />
                Số cùng nhóm {primary ? primary.label : `đầu ${sim.prefix3}`}
              </h2>
              <ExpandableSimGrid sims={related} />
              {primary?.path && (
                <p className="mt-3 text-sm">
                  <Link href={primary.path} className="font-medium text-primary underline-offset-2 hover:underline">
                    Xem toàn bộ kho sim {primary.label.toLowerCase()} →
                  </Link>
                </p>
              )}
            </section>
          )}

          {/* ── Cross-links ─────────────────────────────────────────────────── */}
          <section className="rounded-xl border border-border bg-card p-6 shadow-card md:p-8">
            <h2 className="mb-4 flex items-center gap-3 text-lg font-bold text-primary md:text-xl">
              <span className="h-7 w-1 rounded-full bg-primary" />
              Khám phá thêm
            </h2>
            <ul className="flex flex-wrap gap-3 text-sm">
              <li><Link href="/mua-sim-tu-quy" className="font-medium text-primary underline-offset-2 hover:underline">Sim tứ quý</Link></li>
              <li><Link href="/sim-than-tai" className="font-medium text-primary underline-offset-2 hover:underline">Sim thần tài</Link></li>
              <li><Link href="/sim-loc-phat" className="font-medium text-primary underline-offset-2 hover:underline">Sim lộc phát</Link></li>
              <li><Link href="/sim-nam-sinh" className="font-medium text-primary underline-offset-2 hover:underline">Sim năm sinh</Link></li>
              <li><Link href={`/sim-dau-so/${sim.prefix3}`} className="font-medium text-primary underline-offset-2 hover:underline">Sim đầu {sim.prefix3}</Link></li>
              {KHO_229K_BAT && (
                <li><Link href="/mua-sim-gia-re" className="font-medium text-primary underline-offset-2 hover:underline">Sim giá rẻ</Link></li>
              )}
              <li><Link href="/tra-cuu-sim" className="font-medium text-primary underline-offset-2 hover:underline">Tra cứu sim</Link></li>
            </ul>
          </section>

          {/* ── "Số cùng nét, cùng tầm giá" — cuối trang, sau Cam kết (mục C*) ── */}
          <GoiYSimTot sims={goiY} curScore={curScore} />
        </div>
      </main>

      <SimStickyBar
        simNumber={sim.rawDigits}
        message={holdMessage}
        summary={`${formatted} · ${priceLabel}`}
        actionLabel="Giữ số"
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
