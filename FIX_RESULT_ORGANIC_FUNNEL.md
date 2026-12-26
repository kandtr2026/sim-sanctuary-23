# FIX RESULT — Dẫn khách từ bài hướng dẫn sang trang bán (task 27/12/2026)

Nhánh `feat/organic-sim-funnel-20261227` (tách từ origin/main `aadc88b`, đã có trang /sim/ mới).
Không push/merge main, không ghi DB, không đổi sitemap (không thêm /sim/*), không đụng khối chấm điểm /sim/*.
Không thêm chữ mới cho khách ngoài câu của task / câu đã có trong repo. Không emoji.

## Lệch so với mô tả task (cần biết)
- **`ArticleStockSims` KHÔNG có trên main.** Nó chỉ nằm ở nhánh `feat/camket-dich-vu` (commit 6045147, 20/12),
  nhánh này chưa merge main (TODO 21–22/12 cũng ghi "CHƯA merge — không đụng"). Live hiện cũng không có khối cuối bài.
  → Không có gì để "giữ cuối bài" trên nhánh này; mình KHÔNG tự kéo nhánh camket vào. Khi camket merge, khối cuối bài
  và khối giữa bài sẽ cùng tồn tại (khác tiêu đề, khác số lượng: 6 vs 4) — có thể cần soát lại chuyện 2 khối gần nhau.
- **"Bấm thẻ ghi tracking như cơ chế hiện có":** cơ chế hiện có (`useConversionTracker` → gtag `generate_lead` +
  `/api/track/click` → bảng `conversion_clicks`) chỉ nhận cú bấm liên hệ zalo/call/messenger (`CONVERSION_TYPES`).
  Repo chưa có tracking cho cú bấm thẻ dẫn sang /sim/. Ghi vào `conversion_clicks` sẽ làm sai số "Chuyển đổi" trong
  admin, và thêm type mới là đổi dữ liệu DB → không làm. Thay vào đó: gtag event `select_item`
  (`item_list_id` = slug bài, `sim_number`, `position: "article-mid"`) qua đúng `window.gtag` mà tracker hiện có dùng;
  máy nội bộ không bắn. Lượt vào trang /sim/ vẫn được `page_visits` ghi như cũ (referrer nội bộ). Nếu Anh muốn
  có số đếm trong admin thì cần quyết thêm type / bảng — ngoài phạm vi task.
- **Lọc giá ≤ 1 triệu:** `SnapshotFilter` không có trường giá → theo task dùng mix chung cho mọi bài.
- **Bài DB vs bài viết cứng:** 9/10 trang trong bảng là bài DB (`/tin-tuc/[slug]`); chỉ `/lam-lai-sim-mobifone` là
  file cứng. Không trang nào trong bảng có `ArticleSimTable` → cả 10 đều có khối.

## 1. Khối "Chọn số đẹp MobiFone" giữa bài
- `src/lib/articleSplit.ts#splitAfterSecondH2(html)` — hàm thuần: cắt sau `</h2>` thứ 2 ở CẤP NGOÀI CÙNG; < 2 h2 → sau
  `</p>` thứ 3; không có điểm cắt / cắt rơi đúng cuối bài → `null` (render nguyên bài). Chỉ đếm thẻ độ sâu 0 nên không
  bao giờ cắt ngang `<blockquote>/<div>/<table>`; bỏ qua thẻ rỗng, thẻ tự đóng, comment.
  Kèm `simDigitsFromHref`. Test: `src/test/articleSplit.test.ts` (9 test).
- `src/components/blog/ArticleMidSims.tsx` (server): `getCategorySnapshotMix({}, 4)`; kho rỗng → không render.
- `src/components/blog/ArticleMidSimsClient.tsx` (client): tiêu đề "Chọn số đẹp MobiFone", link "Xem kho số" → `/`,
  4 thẻ `SIMCardNew hideZalo` (mỗi thẻ đúng 1 link `/sim/<số>`, 0 nút Zalo), `not-prose`, không JSON-LD,
  tracking `select_item` như trên.
- `src/app/tin-tuc/[slug]/page.tsx`: tách `content_html` server-side thành 2 `div.article-prose`, chèn khối giữa.
- `src/app/lam-lai-sim-mobifone/page.tsx`: h2 thứ 2 nằm trong lưới 3 bước (01/02/03) → đặt khối ngay sau lưới đó.

## 2. Trang chủ "chọn số mobifone"
- Kiểm: title `Chọn số MobiFone online – SIM số đẹp giao 30 phút | Cửa hàng Q7` ĐÃ có cụm "Chọn số MobiFone"
  (từ commit 79b8043, 03/12) → theo luật task KHÔNG đổi title/meta.
  (Ghi chú: title 63 ký tự, meta 204 ký tự — đều vượt ngưỡng 60/155 nhưng có từ trước; task chỉ bảo sửa khi thiếu cụm,
  nên mình để nguyên. Anh muốn rút gọn thì báo.)
- Thêm link chữ `Chọn số MobiFone theo đầu số` → `/sim-dau-so` (route index 200, có trong sitemap) ngay dưới hàng ô tìm
  + sắp xếp (`SimBrowser` thêm prop `belowSearch`, chỉ trang chủ dùng). Link là `<a>` thật trong HTML thô.

## 3. `/sim-tam-hoa`
- Title (động) `Sim Tam Hoa MobiFone Giá Từ 990 nghìn — 2.321 Số Có Sẵn` — đúng dạng "Sim tam hoa MobiFone …", giữ.
- H1 `Sim Tam Hoa Mobifone — 222, 555, 888, 999` — có "Sim tam hoa", giữ.
- Meta giữ nguyên (154 ký tự).
- Đoạn mở đầu dưới H1: cũ "Kho đang còn 2.321 số tam hoa, …" KHÔNG có cụm "sim tam hoa" → thay bằng đúng câu meta
  description đang có của trang (dùng chung 1 hàm `liveIntro`): "2.321 sim tam hoa MobiFone đuôi 000 đến 999, giá từ
  990 nghìn, niêm yết cạnh từng số. Đăng ký chính chủ, nhận SIM kiểm tra rồi mới trả tiền, giao tận nơi." — 32 chữ,
  có "sim tam hoa", nói số thật đang bán (số lượng + giá từ kho). Kho rỗng → giữ câu cũ "Kho tam hoa đang cập nhật…".
  → Không cần chữ mới, không cần Terra.
- FAQ giữ nguyên (6 câu, JSON-LD không đổi).
- Link nội bộ: 3 bài không có câu nào nói về tam hoa phù hợp để gắn link (y-nghia chỉ có "Tam hoa" trong ngoặc liệt kê) →
  thêm 1 dòng "Xem thêm: <link>" cuối mục liên quan:
  - `/tin-tuc/y-nghia-sim-so-dep`: cuối mục "1. Thế nào là một Sim số đẹp?" (mục nhắc cấu trúc lặp Tam hoa) — anchor `sim tam hoa`.
  - `/tin-tuc/gia-sim-so-dep-mobifone`: cuối mục "Chọn theo ngân sách" (dòng "1 – 5 triệu: tam hoa đuôi…") — anchor `số tam hoa MobiFone`.
  - `/tin-tuc/mua-sim-so-dep-o-dau-uy-tin`: cuối mục "CHONSOMOBIFONE.COM đối chiếu…" (đoạn nói về kho SIM) — anchor `kho sim tam hoa`.

## Kiểm tra
- `npx tsc --noEmit`: OK.
- `npx eslint .`: 101 problems (8 errors, 93 warnings) — Y HỆT baseline (8 lỗi ở `supabase/functions/mcp/index.ts`).
- `npx vitest run`: **55 file / 665 test pass** (trước 54 / 656; thêm `articleSplit.test.ts`).
- `npm run build`: OK.
- Local: `vercel link --project sim-sanctuary-23` + `vercel env pull` (production) bằng `--token $VERCEL_TOKEN`,
  `git checkout .gitignore`; build + `next start -p 3099` với `SUPABASE_SERVICE_ROLE_KEY=` rỗng.
  Playwright chặn mọi request không phải GET + `collect`/`page_visits`/`/api/track/*` (fulfill 204; 71 request bị chặn).
  Xong đã tắt server, xoá `.env.local` + `.vercel/`.
- **Sự cố phụ:** lần `vercel link --yes` đầu (không có `--project`) tự TẠO project rỗng `organic-funnel`
  (kandtr2026s-projects, 0 deployment, 0 env, không nối Git). CLI đòi người duyệt mới cho xoá → **chưa xoá**.
  Anh xoá giúp: `vercel project rm organic-funnel --confirm-name organic-funnel` (hoặc trên dashboard).

## Số đo Playwright 390×844 (local, sau)
Trước (live): 10 trang đều 200, **không trang nào có khối giữa bài** (0 link sang /sim/ trong thân bài).

| Trang | Status | Khối | y khối (cao 296px) | Cao trang | Sau h2 | Thẻ | Link /sim/ 200 | Zalo trong khối | Tràn ngang | pageerror |
|---|---|---|---|---|---|---|---|---|---|---|
| /tin-tuc/cach-kiem-tra-dung-luong-data-mobifone | 200 | có | 1.639 | 5.631 | #2 "Kiểm tra dung lượng 4g mobifone qua số điện thoại…" | 4 | 4/4 | 0 | không | 0 |
| /tin-tuc/cach-nap-tien-mobifone-nhanh | 200 | có | 1.392 | 7.520 | #2 "Nạp online qua My MobiFone hoặc mobifone.vn" | 4 | 4/4 | 0 | không | 0 |
| /tin-tuc/cach-dang-ky-4g-5g-mobifone-tiet-kiem | 200 | có | 1.799 | 6.882 | #2 "Gói 4G Mobifone theo tháng…" | 4 | 4/4 | 0 | không | 0 |
| /tin-tuc/cach-huy-goi-cuoc-mobifone | 200 | có | 2.185 | 6.743 | #2 "Hủy data Mobifone…" | 4 | 4/4 | 0 | không | 0 |
| /tin-tuc/sim-mobifone-bi-khoa-1-chieu-2-chieu-la-gi | 200 | có | 1.575 | 6.354 | #2 "Khóa 2 chiều – Khi nào gặp phải" | 4 | 4/4 | 0 | không | 0 |
| /tin-tuc/cach-dang-ky-4g-mobifone-9199 | 200 | có | 1.560 | 8.835 | #2 "Đăng ký trên ứng dụng My MobiFone" | 4 | 4/4 | 0 | không | 0 |
| /lam-lai-sim-mobifone (file cứng) | 200 | có | 2.182 | 5.866 | sau lưới 3 bước (h2 thứ 2–4 nằm trong lưới) | 4 | 4/4 | 0 | không | 0 |
| /tin-tuc/chuyen-mang-giu-so-dieu-kien-cac-buoc | 200 | có | 1.676 | 8.125 | #2 "Lưu ý về cam kết không chuyển mạng" | 4 | 4/4 | 0 | không | 0 |
| /tin-tuc/esim-du-lich-hay-chuyen-vung-mobifone | 200 | có | 1.517 | 8.126 | #2 "Các gói chuyển vùng MobiFone phổ biến" | 4 | 4/4 | 0 | không | 0 |
| /tin-tuc/goi-cuoc-mobifone | 200 | có | 1.837 | 10.551 | #2 "Gói 5G: tốc độ cao, data lớn mỗi ngày" | 4 | 4/4 | 0 | không | 0 |

- Số trong khối (mix chung, giống nhau mọi bài): /sim/0767876686 (1.700.000đ), /sim/0934141283 (1.200.000đ),
  /sim/0767688268 (4.400.000đ), /sim/0767676728 (5.500.000đ) — đều 200, còn giá.
- HTML thô (curl, không JS) có đủ khối: link `/`, 4 link `/sim/<số>`.
- Bấm thẻ thứ 2 trên cach-nap-tien → gtag `select_item` {item_list_id: "cach-nap-tien-mobifone-nhanh",
  sim_number: "0934141283", position: "article-mid", price 1200000}; bấm thẻ 1 → điều hướng tới /sim/0767876686.

### Trang chủ `/`
| Mục | Trước | Sau |
|---|---|---|
| Title | Chọn số MobiFone online – SIM số đẹp giao 30 phút \| Cửa hàng Q7 | (không đổi) |
| Meta | Đại lý chọn số MobiFone online: kho hơn 49.000 SIM số đẹp … (CN nghỉ). | (không đổi) |
| H1 | SIM Mobifone số đẹp — 30 phút giao toàn quốc | (không đổi) |
| Link "Chọn số MobiFone theo đầu số" | không có | có, y=481 (màn đầu 844), → /sim-dau-so |
| Thẻ SIM đầu tiên | y=578 | y=606 (+28px) |
| Tràn ngang / pageerror | không / 0 | không / 0 |

### `/sim-tam-hoa`
| Mục | Trước | Sau |
|---|---|---|
| Title | Sim Tam Hoa MobiFone Giá Từ 990 nghìn — 2.321 Số Có Sẵn | (không đổi) |
| Meta | 2.321 sim tam hoa MobiFone đuôi 000 đến 999, giá từ 990 nghìn, … giao tận nơi. | (không đổi) |
| H1 | Sim Tam Hoa Mobifone — 222, 555, 888, 999 | (không đổi) |
| Đoạn mở đầu | Kho đang còn 2.321 số tam hoa, giá từ 990 nghìn. Giá hiện sẵn cạnh từng số, đăng ký thông tin chính chủ. | 2.321 sim tam hoa MobiFone đuôi 000 đến 999, giá từ 990 nghìn, niêm yết cạnh từng số. Đăng ký chính chủ, nhận SIM kiểm tra rồi mới trả tiền, giao tận nơi. (32 chữ) |
| FAQ | 6 | 6 (không đổi) |
| Tràn ngang / pageerror | không / 0 | không / 0 |

### 3 bài link tới `/sim-tam-hoa`
| Bài | Trước | Sau |
|---|---|---|
| /tin-tuc/y-nghia-sim-so-dep | 0 link | "Xem thêm: sim tam hoa" |
| /tin-tuc/gia-sim-so-dep-mobifone | 0 link | "Xem thêm: số tam hoa MobiFone" |
| /tin-tuc/mua-sim-so-dep-o-dau-uy-tin | 0 link | "Xem thêm: kho sim tam hoa" |
Cả 3: 200, không tràn ngang, 0 pageerror.

## Ảnh
`/tmp/of/mid_block_m.png` (khối giữa bài, mobile), `/tmp/of/home_fold_m.png` (màn đầu trang chủ).

## Commit
- Code + file này: `f7cb68a81b9bf5da96a8430b0ac9c15c4f9da17f` trên `feat/organic-sim-funnel-20261227`
  (đã merge origin/main `aadc88b` trước khi push — không có commit mới trên main). Không push/merge main.
