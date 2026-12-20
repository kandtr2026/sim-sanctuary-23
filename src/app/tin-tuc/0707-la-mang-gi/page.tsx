import type { Metadata } from "next";
import { PrefixArticle, prefixDescription, prefixTitle } from "@/app/tin-tuc/_components/PrefixArticle";
import { articleOgImages } from "@/lib/articleSeo";

const config = {
  prefix: "0707",
  oldPrefix: "01207",
  network: "MobiFone" as const,
  meaningNote: "Dải 0707 dễ nhớ vì có cặp 07 lặp lại ở đầu số, phù hợp với khách thích cấu trúc gọn, hiện đại và giá thường mềm hơn các đầu 090/093 cổ điển.",
};
const PATH = "/tin-tuc/0707-la-mang-gi";
const _og = articleOgImages("0707-la-mang-gi");

export const metadata: Metadata = {
  title: { absolute: prefixTitle(config) },
  description: prefixDescription(config),
  alternates: { canonical: `https://www.chonsomobifone.com${PATH}` },
  openGraph: { type: "article", title: prefixTitle(config), description: prefixDescription(config), url: `https://www.chonsomobifone.com${PATH}`, images: _og.openGraph },
  twitter: _og.twitter,
};

// Khối "Sim MobiFone gợi ý" (ArticleStockSims, render trong PrefixArticle) đọc kho thật → ISR mỗi giờ (như gia-sim-so-dep-mobifone).
export const revalidate = 3600;

export default function Page() {
  return <PrefixArticle config={config} />;
}
