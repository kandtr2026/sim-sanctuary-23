import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import SIMCardNew from "@/components/SIMCardNew";
import { formatSimQuyAware } from "@/lib/simDisplay";
import { findLastKnownSimPrice, getServerSims } from "@/lib/serverSimData";
import { BASE_URL, buildBreadcrumb } from "@/lib/seo";
import { dauSoLinkFor, pickSimilarSims, priceBandLinkFor, similarSimMessage } from "@/lib/simLienQuan";
import HoldSimButton from "./HoldSimButton";
import SimStickyBar from "./SimStickyBar";

const CALL_NUMBER = "0933686666";
const CALL_DISPLAY = "0933.686.666";

/**
 * Trang `/sim/<số>` khi số ĐÃ BÁN (task 26/12 mục A) — thay cho 404 chết.
 * HTTP 200 + noindex,follow (đặt ở generateMetadata của page.tsx). Gợi ý 6 số
 * còn hàng cùng nét (pickSimilarSims) + link xuống trang đầu số / tầm giá để
 * Google và khách đi tiếp. Chỉ ĐỌC dữ liệu.
 */
export default async function SimSoldView({ digits }: { digits: string }) {
  const formatted = formatSimQuyAware(digits);
  const canonical = `/sim/${digits}`;
  const [oldPrice, pool] = await Promise.all([findLastKnownSimPrice(digits), getServerSims()]);
  const similar = pickSimilarSims({ rawDigits: digits, price: oldPrice }, pool, 6);
  const message = similarSimMessage(formatted);
  const links = [dauSoLinkFor(digits), priceBandLinkFor(oldPrice)].filter(
    (x): x is NonNullable<typeof x> => x !== null,
  );

  // Product đã hết hàng: giữ Offer với SoldOut khi biết giá cũ, không biết thì bỏ Offer.
  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `SIM ${formatted}`,
    brand: { "@type": "Brand", name: "MobiFone" },
    url: `${BASE_URL}${canonical}`,
    ...(oldPrice
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "VND",
            price: oldPrice,
            availability: "https://schema.org/SoldOut",
            url: `${BASE_URL}${canonical}`,
          },
        }
      : {}),
  };
  const breadcrumbJsonLd = buildBreadcrumb([
    { name: "Trang chủ", path: "/" },
    { name: `SIM ${formatted}`, path: canonical },
  ]);

  return (
    <>
      <main className="min-h-screen bg-background">
        <section className="relative bg-gradient-to-b from-primary via-primary-dark to-primary text-primary-foreground">
          <div className="container mx-auto px-4 py-6 md:py-10">
            <h1 className="sim-number-h1">{formatted} vừa có chủ nhân.</h1>
            <p className="mt-2 text-base text-primary-foreground/85">
              Bên em giữ sẵn vài số cùng nét cho Quý khách.
            </p>
            <div id="sim-hero-cta" className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <HoldSimButton
                message={message}
                simNumber={digits}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-gold px-6 py-3 font-bold text-header-bg shadow-lg transition hover:-translate-y-0.5 hover:bg-gold-light"
              >
                <MessageCircle aria-hidden className="h-5 w-5" /> Tìm số giống {formatted}
              </HoldSimButton>
              <a
                href={`tel:${CALL_NUMBER}`}
                data-sim-number={digits}
                aria-label={`Gọi tư vấn hotline ${CALL_DISPLAY}`}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-primary-foreground/25 bg-primary-foreground/10 px-6 py-3 font-semibold text-primary-foreground transition hover:bg-primary-foreground/20"
              >
                <Phone aria-hidden className="h-5 w-5" /> Gọi {CALL_DISPLAY}
              </a>
            </div>
          </div>
        </section>

        <div className="container mx-auto space-y-6 px-4 py-6 md:py-10">
          {similar.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3">
              {similar.map((s) => (
                <SIMCardNew key={s.id} sim={s} hideZalo />
              ))}
            </div>
          )}

          {links.length > 0 && (
            <p className="text-sm">
              {links.map((l, i) => (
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
      </main>

      <SimStickyBar simNumber={digits} message={message} actionLabel={`Tìm số giống ${formatted}`} />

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
