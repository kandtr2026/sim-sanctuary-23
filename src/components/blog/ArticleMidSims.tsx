import { getServerSims } from "@/lib/serverSimData";
import type { NormalizedSIM } from "@/lib/simUtils";
import {
  articleMidSeed,
  buildArticleMidPool,
  pickRotatingSims,
  priceCapForArticle,
  tail3,
} from "@/lib/rotatingSims";
import ArticleMidSimsClient from "@/components/blog/ArticleMidSimsClient";

/**
 * Khối GỌN "Chọn số đẹp MobiFone" chèn GIỮA bài hướng dẫn (task 27/12/2026 mục 1):
 * GSC 28 ngày cho thấy các bài hướng dẫn (kiểm tra data, nạp tiền, hủy gói…) có
 * click nhưng không có đường nào sang trang bán — khách đọc xong phần cần rồi rời
 * ngay giữa bài.
 *
 * Vòng 2 (27/12): trước đây lấy `getCategorySnapshotMix({}, 4)` (sắp xếp cố định)
 * nên 10 bài cùng hiện 4 số giống hệt. Nay mỗi bài một bộ, đổi theo giờ:
 *  - pool = kho đã cache của `getServerSims()` (còn hàng), giá > 0, trần giá theo
 *    chủ đề bài (data/gói cước ≤ 2 triệu; khoá sim/làm lại/chuyển mạng/eSIM ≤ 5
 *    triệu; pool < 40 thì bỏ trần), ưu tiên phong thủy ≥ 7 điểm nếu vẫn ≥ 40 số;
 *  - `pickRotatingSims(pool, slug + khung giờ, 4)` — trộn có seed, 4 số không trùng
 *    đuôi 3 số. Trang vẫn ISR (không đọc header/cookie) nên số chỉ đổi khi dựng lại.
 * Kho rỗng/lỗi → không render.
 *
 * Mỗi thẻ đúng 1 link `/sim/<số>` (SIMCardNew `hideZalo`), không phát JSON-LD
 * (cùng lý do ArticleSimTable: schema sản phẩm nằm ở trang bán).
 */

// Pool theo (mảng kho, trần giá): kho đổi tham chiếu khi cache 300s làm mới →
// WeakMap tự bỏ bản cũ; trong 1 lượt build 10 bài chỉ chấm phong thủy ≤ 3 lần.
const poolCache = new WeakMap<readonly NormalizedSIM[], Map<string, NormalizedSIM[]>>();
const poolFor = (all: readonly NormalizedSIM[], cap: number | null): NormalizedSIM[] => {
  let byCap = poolCache.get(all);
  if (!byCap) {
    byCap = new Map();
    poolCache.set(all, byCap);
  }
  const key = String(cap);
  let pool = byCap.get(key);
  if (!pool) {
    pool = buildArticleMidPool(all, cap);
    byCap.set(key, pool);
  }
  return pool;
};

export default async function ArticleMidSims({
  source,
  className,
}: {
  /** Slug bài — ghi vào tracking khi khách bấm thẻ; cũng là seed chọn số. */
  source: string;
  /** Khoảng cách ngoài (mặc định "my-8"). */
  className?: string;
}) {
  const all = await getServerSims();
  if (all.length === 0) return null;
  const pool = poolFor(all, priceCapForArticle(source));
  const sims = pickRotatingSims(pool, articleMidSeed(source), 4, tail3);
  if (sims.length === 0) return null;
  return <ArticleMidSimsClient source={source} sims={sims} className={className} />;
}
