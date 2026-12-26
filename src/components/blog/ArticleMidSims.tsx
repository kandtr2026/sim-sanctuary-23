import { getCategorySnapshotMix } from "@/lib/serverSimData";
import ArticleMidSimsClient from "@/components/blog/ArticleMidSimsClient";

/**
 * Khối GỌN "Chọn số đẹp MobiFone" chèn GIỮA bài hướng dẫn (task 27/12/2026 mục 1):
 * GSC 28 ngày cho thấy các bài hướng dẫn (kiểm tra data, nạp tiền, hủy gói…) có
 * click nhưng không có đường nào sang trang bán — khách đọc xong phần cần rồi rời
 * ngay giữa bài.
 *
 * 4 số THẬT từ kho qua `getCategorySnapshotMix` (còn hàng, giá > 0, phổ giá rẻ →
 * cao). `SnapshotFilter` chưa có lọc theo giá nên mọi bài đều dùng mix chung
 * (filter rỗng) — đúng phương án dự phòng của task. Kho rỗng/lỗi → không render.
 *
 * Mỗi thẻ đúng 1 link `/sim/<số>` (SIMCardNew `hideZalo`), không phát JSON-LD
 * (cùng lý do ArticleSimTable: schema sản phẩm nằm ở trang bán).
 */
export default async function ArticleMidSims({
  source,
  className,
}: {
  /** Slug bài — ghi vào tracking khi khách bấm thẻ. */
  source: string;
  /** Khoảng cách ngoài (mặc định "my-8"). */
  className?: string;
}) {
  const sims = await getCategorySnapshotMix({}, 4);
  if (sims.length === 0) return null;
  return <ArticleMidSimsClient source={source} sims={sims.slice(0, 4)} className={className} />;
}
