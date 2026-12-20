import CategoryFeaturedSims from "@/components/CategoryFeaturedSims";
import { getCategorySnapshotMix, type SnapshotFilter } from "@/lib/serverSimData";

/**
 * Khối "Sim MobiFone gợi ý" đặt CUỐI các bài tin tức chưa có bảng sim — bài đông
 * khách nhưng gần như 0 lượt bấm liên hệ vì đọc xong không thấy số nào để chọn.
 *
 * Số THẬT từ kho qua `getCategorySnapshotMix` (chỉ sim còn hàng, giá > 0, phổ giá
 * rẻ → trung → cao). Không tự chọn/chấm số ở đây. Kho rỗng/lỗi → CategoryFeaturedSims
 * tự ẩn, bài vẫn đọc bình thường.
 *
 * Câu chữ: bản Terra viết, A Khoa duyệt 19/12/2026.
 */

/** Tiêu chí phong thủy có sẵn trong repo (nhóm "Phong thủy" của AdvancedFilterSidebar). */
const PHONG_THUY_FILTER: SnapshotFilter = { tags: ["Lộc phát", "Thần tài"] };

export default async function ArticleStockSims({
  filter,
  phongThuy = false,
  limit = 6,
}: {
  /** Bỏ trống (và không bật phongThuy) → mix chung toàn kho. */
  filter?: SnapshotFilter;
  /** Bài chủ đề phong thủy → lọc theo nhóm tag phong thủy sẵn có. */
  phongThuy?: boolean;
  limit?: number;
}) {
  const sims = await getCategorySnapshotMix(
    filter ?? (phongThuy ? PHONG_THUY_FILTER : {}),
    limit,
  );
  if (sims.length === 0) return null;

  return (
    // not-prose: giữ style riêng của khối khi nằm trong `.article-prose`.
    <div className="not-prose my-8">
      <CategoryFeaturedSims
        title="Sim MobiFone gợi ý"
        description="Giao sim trong 30 phút tại nội thành TP.HCM, kiểm tra đúng số và thông tin chính chủ rồi mới trả tiền."
        sims={sims}
        withJsonLd={false}
      />
    </div>
  );
}
