import type { MetadataRoute } from "next";
import { getPublishedPosts } from "@/lib/blogPosts";
import { getInStockBirthYears } from "@/lib/serverSimData";
import { TIN_TUC_ARTICLES } from "@/content/tinTucArticles";
import { getDauSoSitemapEntries } from "@/app/sim-dau-so/inventory";
import { ALL_YEARS } from "@/app/sim-hop-tuoi/_lib/yearContent";
import { PRICE_BAND_SLUGS } from "@/lib/simDangSo";
import { conLink229K } from "@/lib/kho229k";

// Sitemap now reads live data (published blog posts + in-stock birth-year
// clusters) in addition to the fixed static/taxonomy routes. It therefore runs
// as an ISR route (regenerated hourly) instead of `force-static`, so new blog
// posts and inventory changes reach the sitemap WITHOUT a redeploy. Every data
// read degrades to [] on failure (see getPublishedPosts / getInStockBirthYears),
// so a transient Supabase/edge outage can never fail the build — it just omits
// the dynamic tail until the next regeneration.
export const revalidate = 3600;

const BASE_URL = "https://www.chonsomobifone.com";

interface StaticRoute {
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
  /** Build-time lastModified; otherwise a fixed date. */
  dynamic?: boolean;
  /**
   * Ngày sửa nội dung thật của trang tĩnh (ISO, +07:00). Bỏ trống = STATIC_LAST_MODIFIED.
   * 05/12/2026: mọi landing tĩnh cùng khai 2026-08-23 dù /diem-giao-dich-mobifone-quan-7
   * sửa 02/12 + 04/12 và vẫn "Discovered - currently not indexed" (URL Inspection 05/12).
   * Khi sửa nội dung một trang dưới đây, cập nhật ngày tương ứng.
   */
  updated?: string;
}

const ROUTES: StaticRoute[] = ([
  { path: "/", changeFrequency: "daily", priority: 1.0, dynamic: true },
  { path: "/mua-sim-gia-re", changeFrequency: "daily", priority: 0.9, dynamic: true },
  { path: "/mua-sim-tu-quy", changeFrequency: "weekly", priority: 0.9, dynamic: true },
  // Hub "sim theo đầu số" (Front dựng trang này).
  { path: "/sim-dau-so", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-phong-thuy", changeFrequency: "weekly", priority: 0.8, updated: "2026-12-02T00:00:00+07:00" },
  // Công cụ tra cứu ý nghĩa + giá một số bất kỳ (đợt-2).
  { path: "/tra-cuu-sim", changeFrequency: "monthly", priority: 0.7, updated: "2026-09-15T00:00:00+07:00" },
  // Công cụ so sánh phong thủy 2 số + lọc số hợp mục tiêu (đợt phong thủy 14/09).
  { path: "/so-sanh-sim", changeFrequency: "monthly", priority: 0.6, updated: "2026-09-14T00:00:00+07:00" },
  { path: "/sim-hop/tai-loc", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-hop/cong-danh", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-hop/tinh-duyen", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-hop/quy-nhan", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  // SIM theo mệnh (ngũ hành của số) — hub + 5 hành.
  { path: "/sim-theo-menh", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-theo-menh/kim", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-theo-menh/moc", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-theo-menh/thuy", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-theo-menh/hoa", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-theo-menh/tho", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  // Hub "sim năm sinh". Trước đây chỉ 38 trang con /sim-nam-sinh/<năm> có trong
  // sitemap còn trang hub thì không, dù nó có trong Navigation — tức một trang
  // money page vô hình với sitemap.
  { path: "/diem-giao-dich-mobifone-quan-7", changeFrequency: "weekly", priority: 0.9, updated: "2026-12-04T00:00:00+07:00" },
  { path: "/esim-mobifone", changeFrequency: "weekly", priority: 0.8, updated: "2026-10-09T00:00:00+07:00" },
  { path: "/doi-esim-mobifone", changeFrequency: "weekly", priority: 0.8, updated: "2026-10-09T00:00:00+07:00" },
  { path: "/doi-esim-mobifone-quan-7", changeFrequency: "weekly", priority: 0.85, updated: "2026-10-10T00:00:00+07:00" },
  { path: "/lam-lai-sim-mobifone", changeFrequency: "weekly", priority: 0.8, updated: "2026-10-10T00:00:00+07:00" },
  { path: "/lam-lai-sim-mobifone-quan-7", changeFrequency: "weekly", priority: 0.85, updated: "2026-10-10T00:00:00+07:00" },
  { path: "/sim-nam-sinh", changeFrequency: "weekly", priority: 0.8, dynamic: true },
  // Landing Google Ads "sim ngày tháng năm sinh" — tìm SIM đuôi DDMMYY.
  { path: "/sim-ngay-thang-nam-sinh", changeFrequency: "weekly", priority: 0.8, dynamic: true },
  { path: "/sim-than-tai", changeFrequency: "weekly", priority: 0.8, dynamic: true },
  { path: "/sim-loc-phat", changeFrequency: "weekly", priority: 0.8, dynamic: true },
  { path: "/sim-ngu-quy", changeFrequency: "weekly", priority: 0.8, dynamic: true },
  // 25/11/2026: trang "Sim Phong Thủy MobiFone" nhắm "sim phong thủy" (22.200/tháng).
  { path: "/sim-phong-thuy-hop-menh", changeFrequency: "weekly", priority: 0.9, updated: "2026-12-04T00:00:00+07:00" },
  { path: "/sim-tra-gop", changeFrequency: "monthly", priority: 0.7, updated: "2026-12-04T00:00:00+07:00" },
  // Hub của 3 cụm trang programmatic mới (29/08/2026).
  { path: "/sim-hop-tuoi", changeFrequency: "weekly", priority: 0.8, dynamic: true },
  // KHÔNG khai "/sim-hop-menh": trang đó chỉ `permanentRedirect` sang
  // /sim-phong-thuy-hop-menh (đã có ở trên). Khai một URL 308 trong sitemap là tự
  // gửi cho Google một địa chỉ nó phải bỏ đi — tốn crawl budget và làm nhiễu tín
  // hiệu canonical giữa hai URL cùng chủ đề. Trang redirect vẫn giữ nguyên để bot
  // cắt bớt URL giữa cụm /sim-hop-menh/<mệnh> không ăn 404.
  { path: "/sim-gia", changeFrequency: "weekly", priority: 0.8, dynamic: true },
  // Trang theo DẠNG SỐ — tag đã gắn sẵn cho cả kho, mỗi trang là một cụm từ khoá
  // riêng mà trước đây site không có trang nào phủ (đối thủ có ~60 trang dạng này).
  { path: "/sim-tam-hoa", changeFrequency: "weekly", priority: 0.8, dynamic: true },
  // KHÔNG khai "/sim-tam-hoa-kep": A Khoa 24/09 gộp vào /sim-tam-hoa, trang cũ chỉ
  // còn `permanentRedirect` (cùng lý do với /sim-hop-menh ở trên).
  { path: "/sim-tu-quy-giua", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-ganh-dao", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-lap-kep", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-de-nho", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-taxi", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/sim-tien-len", changeFrequency: "weekly", priority: 0.7, dynamic: true },
  { path: "/tin-tuc", changeFrequency: "weekly", priority: 0.6, dynamic: true },
  // Bài /tin-tuc/* viết cứng trong repo được sinh từ sổ đăng ký
  // `src/content/tinTucArticles.ts` (xem `fileArticleEntries` bên dưới), không
  // liệt kê tay ở đây nữa — trước đây thêm bài mới rất dễ quên cập nhật sitemap.
  { path: "/chinh-sach-bao-mat", changeFrequency: "yearly", priority: 0.3, updated: "2026-12-03T00:00:00+07:00" },
  { path: "/dieu-khoan-su-dung", changeFrequency: "yearly", priority: 0.3, updated: "2026-12-03T00:00:00+07:00" },
  { path: "/chinh-sach-giao-hang", changeFrequency: "yearly", priority: 0.3, updated: "2026-12-03T00:00:00+07:00" },
] satisfies StaticRoute[]).filter(conLink229K);

// Static pages that genuinely change only on a code deploy get a fixed
// lastModified instead of the build timestamp, so the sitemap stops "pinging"
// every deployment and diluting the crawl signal.
const STATIC_LAST_MODIFIED = "2026-08-23T00:00:00+07:00";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Pages whose content updates regularly (live SIM inventory, new posts) can
  // honestly use the regeneration time as their lastmod.
  const lastModified = new Date();

  const staticEntries = ROUTES.map((route) => ({
    url: `${BASE_URL}${route.path}`,
    lastModified:
      "dynamic" in route && route.dynamic
        ? lastModified
        : ("updated" in route && route.updated) || STATIC_LAST_MODIFIED,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  // Đầu số 4 chữ số + combo: dùng helper của chính route, nó ĐÃ loại các URL đang
  // `noindex` vì mỏng hàng. Bản đầu tôi tự gộp `comboLegacy ∪ comboInStock` → khai
  // luôn 6 combo mỏng (076/ong-dia, 078/ong-dia, 079/{than-tai,loc-phat,ong-dia},
  // 089/ong-dia) vào sitemap, tức mời Google vào đúng 6 trang mình vừa chặn index.
  //
  // 08/12/2026: chỉ khai 8 trang đầu số 3 chữ số (/sim-dau-so/090 …). Bỏ 30 trang
  // đầu số 4 chữ số + 67 combo (/sim-dau-so/<đầu>/<loại>): GSC 90 ngày 0 hiển thị
  // cả 97 URL, URL Inspection mẫu (0938, 0909/tam-hoa, 093/than-tai, 090/loc-phat,
  // 090/tam-hoa) đều "Crawled - currently not indexed" — Google cào rồi bỏ, chỉ
  // tốn crawl budget của các landing chính (/diem-giao-dich-mobifone-quan-7 vẫn
  // "Discovered - not indexed"). Trang vẫn sống + link nội bộ, chỉ không khai.
  const dauSoAllEntries = (await getDauSoSitemapEntries())
    .filter(({ path }) => /^\/sim-dau-so\/\d{3}$/.test(path))
    .map(({ path, priority }) => ({
    url: `${BASE_URL}${path}`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority,
  }));

  const hopTuoiEntries = ALL_YEARS.map((nam) => ({
    url: `${BASE_URL}/sim-hop-tuoi/${nam}`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  // KHÔNG khai /sim-hop-menh/<mệnh> nữa (25/11/2026): 5 trang đó canonical về
  // /sim-theo-menh/<mệnh> (đã có trong ROUTES). Khai URL không-canonical trong
  // sitemap là gửi cho Google tín hiệu ngược với thẻ canonical.

  const giaEntries = PRICE_BAND_SLUGS.map((slug) => ({
    url: `${BASE_URL}/sim-gia/${slug}`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  // Bài viết cứng trong repo — lastModified lấy đúng ngày cập nhật đã khai
  // trong sổ đăng ký, nên sitemap không "ping" lại toàn bộ bài mỗi lần deploy.
  const fileArticleEntries = TIN_TUC_ARTICLES.map((article) => ({
    url: `${BASE_URL}/tin-tuc/${article.slug}`,
    lastModified: article.dateModified,
    changeFrequency: "monthly" as const,
    priority: article.legacy ? 0.5 : 0.6,
  }));

  // Dynamic DB-backed blog posts, de-duped against the static file-based
  // /tin-tuc/* articles already listed in ROUTES.
  const existingTinTuc = new Set<string>([
    ...ROUTES.filter((r) => r.path.startsWith("/tin-tuc/")).map((r) => r.path),
    ...TIN_TUC_ARTICLES.map((a) => `/tin-tuc/${a.slug}`),
  ]);
  const posts = await getPublishedPosts();
  // 26/11/2026: trước đây mọi bài DB khai lastmod = giờ sinh sitemap (đổi mỗi
  // giờ) nên ~150 bài luôn "vừa sửa" — Google bỏ qua lastmod không đáng tin, và
  // 2 bài mới không được ưu tiên cào. Nay lấy ngày sửa thật của bài.
  const blogEntries = posts
    .filter((p) => p.slug && !existingTinTuc.has(`/tin-tuc/${p.slug}`))
    .map((p) => ({
      url: `${BASE_URL}/tin-tuc/${p.slug}`,
      lastModified: p.updated_at || p.created_at || lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    }));

  // Sim năm sinh — chỉ những năm có tồn kho thật ≥ ngưỡng (dùng CHUNG helper với
  // route sim-nam-sinh/[year] generateStaticParams, nên sitemap và trang khớp nhau).
  const years = await getInStockBirthYears();
  const namSinhEntries = years.map((year) => ({
    url: `${BASE_URL}/sim-nam-sinh/${year}`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  // Không khai /sim/* để tiết kiệm crawl budget, theo quyết định A Khoa ngày
  // 20/11/2026. Các trang vẫn có thể được index qua liên kết nội bộ.

  return [
    ...staticEntries,
    ...dauSoAllEntries,
    ...fileArticleEntries,
    ...blogEntries,
    ...namSinhEntries,
    ...hopTuoiEntries,
    ...giaEntries,
  ];
}
