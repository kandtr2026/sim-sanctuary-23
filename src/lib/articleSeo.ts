import type { Metadata } from "next";
import { BASE_URL } from "@/lib/seo";
import { getArticle, type TinTucArticle } from "@/content/tinTucArticles";

const DEFAULT_OG = { url: `${BASE_URL}/share-banner.png?v=999`, width: 1200, height: 630 };

/** OG image object cho một bài từ sổ đăng ký (cover có → dùng, không → ảnh OG mặc định site). */
function ogImageFor(article: TinTucArticle) {
  return article.cover
    ? { url: `${BASE_URL}${article.cover.src}`, width: article.cover.width, height: article.cover.height }
    : DEFAULT_OG;
}

/**
 * Metadata cho một trang bài /tin-tuc viết cứng trong repo.
 *
 * Mỗi page.tsx chỉ cần `export const metadata = articleMetadata("slug")`, nhờ
 * vậy title/description/canonical/OG luôn khớp với sổ đăng ký bài
 * (`src/content/tinTucArticles.ts`) và với thẻ Article JSON-LD do
 * `ArticleShell` phát ra — không còn chuyện sửa tiêu đề ở một chỗ mà quên chỗ
 * còn lại.
 */
export function articleMetadata(slugOrArticle: string | TinTucArticle): Metadata {
  const article =
    typeof slugOrArticle === "string" ? getArticle(slugOrArticle) : slugOrArticle;
  const url = `${BASE_URL}/tin-tuc/${article.slug}`;
  const ogImage = ogImageFor(article);

  return {
    title: { absolute: article.title },
    description: article.description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.description,
      url,
      images: [ogImage],
      publishedTime: article.datePublished,
      modifiedTime: article.dateModified,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.description,
      images: [ogImage.url],
    },
  };
}

/**
 * OG + twitter images cho bài legacy (giữ metadata riêng, chỉ cần thêm ảnh).
 * Dùng: `openGraph: { ...existing, images: articleOgImages(slug).openGraph },
 *        twitter: articleOgImages(slug).twitter`
 */
export function articleOgImages(slug: string) {
  const article = getArticle(slug);
  const img = ogImageFor(article);
  return {
    openGraph: [img],
    twitter: { card: "summary_large_image" as const, images: [img.url] },
  };
}
