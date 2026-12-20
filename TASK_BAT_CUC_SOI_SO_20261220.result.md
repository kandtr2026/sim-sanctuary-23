# Kết quả — Bài Bát Cực Linh Số → công cụ soi số (20/12/2026)

Nhánh `feat/bat-cuc-soi-so`. KHÔNG push main, KHÔNG deploy production.

## 1. Link `tel:` sitewide — KHÔNG SỬA
Đã kiểm toàn bộ `src/`: mọi `tel:` (kể cả dạng `tel:${CONST}`) đều trỏ về một trong 4 số hợp lệ:
- Chuỗi trực tiếp: `tel:+84933686666` (10 chỗ), `tel:0933686666` (10), `tel:0938868868` (4), `tel:+84938868868` (2), cùng `phoneHref="tel:+84933686666"` (3).
- Dạng hằng số: `CALL_NUMBER = "0933686666"` (sim/[digits], tra-cuu-sim, EmptyStateHelper), `HOTLINE = '0933686666'` (QuickContactPopup), `HOTLINE = "0933.686.666"` và `STORE_HOTLINE = "0938.868.868"` → đều qua `.replace(/\./g, "")` nên ra số sạch.
- Đã quét ký tự không phải ASCII và ký tự ẩn (U+200B–200F, U+2060, U+FEFF, NBSP) trong các chuỗi `tel:`: không có. Không có khoảng trắng hay dấu chấm trong href cuối cùng.
- HTML build của bài chỉ có `tel:+84933686666`, `tel:0933686666`, `tel:0938868868`.
Kết luận: đúng hết. `tel:+84933686666` là định dạng quốc tế hợp lệ.

## 2. Bảng SIM còn hàng → THẺ, chỉ đuôi không hung
File: `src/components/blog/ArticleSimTable.tsx`, `src/lib/batCucSoi.ts`, `src/components/blog/batCucStyles.ts`.
- Thêm các prop mới: `variant="cards"`, `chiDuoiCat`, `duPhongSuffixes`. Mặc định vẫn là `variant="table"` và `chiDuoiCat=false`, nên 4 bài khác đang dùng `ArticleSimTable` không đổi (đã grep: 5 chỗ dùng, chỉ bài này bật prop mới).
- Cách lọc: `duoiKhongHung()` lấy 3 cặp chồng lấn của 4 số cuối, loại số có cặp Họa Hại/Lục Sát/Ngũ Quỷ/Tuyệt Mệnh theo `nangLuongCuaCap`. Cặp có 0/5 là trung tính, được cho qua. Pool lấy rộng `limit*40` = 320 số rẻ nhất có đuôi 68/86, lọc xong rút 8 số cách đều theo giá.
- Nếu sau lọc còn dưới 4 số thì nới sang đuôi cát dự phòng: 24 cặp Sinh Khí/Thiên Y/Diên Niên, lấy thẳng từ `NL_META`. Dùng bộ lọc `suffixes` có sẵn của `SnapshotFilter`. Khi phải nới, thẻ có ghi chú. Không tự tạo số.
- Thẻ: số cỡ lớn `tabular-nums`, giá, 3 chip năng lượng của đuôi. Chip cát dùng nền vàng nhạt, chip hung dùng xám ấm (stone), chip trung tính chỉ có viền mờ. Cả thẻ là link `/sim/{digits}` (link phủ toàn thẻ, không lồng `<a>`). Nút "Chat Zalo" viền gold có `data-sim-number`.
- Zalo: repo đã ghi rõ zalo.me KHÔNG nhận nội dung soạn sẵn. Link có `?text` ra lỗi "page doesn't exist" (xem `useConversionTracker.ts`, `sim/[digits]/page.tsx`). Vì vậy tôi giữ link sạch `https://zalo.me/0933686666`, không thêm câu "Tôi quan tâm số X".
- Vẫn là Server Component. Có trong HTML thô (đã kiểm file `.next/.../bat-cuc-linh-so-la-gi.html`).
- **Số hiện ra theo kho thật lúc build/test 20/12/2026**: kho có 8.076 số đuôi 68/86, trong đó 3.918 số có đuôi không hung. Trên pool 320 số rẻ nhất, 165 số qua lọc, hiển thị 8 số (không phải nới):
  | Số | Giá | 3 cặp đuôi |
  |---|---|---|
  | 0902.95.1586 | 990.000 đ | 15 trung tính · 58 trung tính · 86 Thiên Y |
  | 0901.10.07.86 | 1.500.000 đ | 07 trung tính · 78 Diên Niên · 86 Thiên Y |
  | 0906.327.568 | 1.500.000 đ | 75 · 56 trung tính · 68 Thiên Y |
  | 0768.977.868 | 1.500.000 đ | 78 Diên Niên · 86 · 68 Thiên Y |
  | 0768.925.686 | 1.500.000 đ | 56 trung tính · 68 · 86 Thiên Y |
  | 0765.797.768 | 1.500.000 đ | 77 Phục Vị · 76 Sinh Khí · 68 Thiên Y |
  | 0902.416.568 | 1.700.000 đ | 65 · 56 trung tính · 68 Thiên Y |
  | 0909.94.8086 | 1.700.000 đ | 80 · 08 trung tính · 86 Thiên Y |
  (Trang ISR 1 giờ nên danh sách sẽ đổi theo kho.)
- Link "xem thêm" đổi từ `/sim-loc-phat` sang `/sim-phong-thuy?nlPhaiCo=ThiênY`.

## 3. Ô soi Bát Cực đầu bài (client)
File: `src/components/blog/BatCucSoiSo.tsx` (mới), `src/components/blog/ArticleShell.tsx`, `src/content/tinTucArticles.ts`, trang bài.
- H1 mới: "Soi Bát Cực Linh Số cho dãy SIM của bạn — kết quả trong 5 giây". H1 lấy từ `article.h1` trong `tinTucArticles.ts`. **Meta title giữ nguyên** ("Bát Cực Linh Số: 8 Năng Lượng & 64 Cặp Số Trong Dãy SIM") vì title đang mang cụm khoá "bát cực linh số" và "64 cặp số". H1 mới vẫn mở bằng "Bát Cực Linh Số". Slug giữ nguyên. Tiêu đề phụ: "8 năng lượng, 64 cặp số — nhập dãy số, xem ngay cặp nào cát, cặp nào hung." `dateModified` → 20/12/2026. Lưu ý: JSON-LD Article `headline` dùng `h1`, nên cũng đổi theo.
- ArticleShell có thêm các prop tuỳ chọn `subtitle`, `hero`, `hideCover`, `cta`. Không truyền thì hành vi như cũ. Bài này ẩn ảnh bìa "biểu đồ phân tích dữ liệu" trong thân trang. Ảnh vẫn dùng cho OG, JSON-LD và danh sách /tin-tuc. Ô soi nằm ngay dưới H1 (trên 375px, ô nhập ở khoảng y≈517px, nằm trong màn đầu).
- Chuẩn hoá đầu vào (`chuanHoaSoSoi`): bỏ dấu chấm, khoảng trắng, gạch, ngoặc; `+84`/`84…` đổi về 0; nhận 9–12 số. 12 số được hiểu là CCCD. Có chữ cái thì báo lỗi. Gõ hoặc dán đủ 10 hay 12 số thì tự soi, còn lại bấm "Soi số".
- Kết quả gồm: N chip cặp số (SIM 10 số ra 9 chip) màu cát/hung/trung tính, tên năng lượng ghi dưới mỗi chip, 3 cặp đuôi có viền sáng. Kèm năng lượng chủ đạo và mô tả, nhận xét 4 số cuối (cát hết / không hung / có hung nào và hoá giải bằng gì, lấy từ `NL_META.hoaGiai`). Với CCCD thì có nhận xét riêng: liệt kê các hung và năng lượng hoá giải tương ứng.
- Tính hoàn toàn trên trình duyệt bằng `phanTichBatCuc`, `nangLuongCuaCap`, `NL_META`. Không gọi API.
- CTA "Xem SIM đang còn hàng có [năng lượng bù] →" dẫn tới `/sim-phong-thuy?nlPhaiCo=<id>`. Cách chọn năng lượng bù (`nangLuongBu`): đuôi có hung thì lấy hoá giải của hung nặng nhất ở đuôi; nếu không, dãy có hung thì lấy hoá giải của hung nhiều nhất; không có hung thì giữ năng lượng chủ đạo cát; dãy toàn trung tính thì lấy Thiên Y. CCCD bỏ qua bước xét đuôi. SIM 10 số có thêm link "Chấm điểm đầy đủ theo ngày sinh" (`/sim-phong-thuy?so=…`, tool đã đọc sẵn param này).
- **Tool /sim-phong-thuy trước đây CHƯA đọc `nlPhaiCo`/`nlChuDao` từ URL** (API thì có nhận). Đã thêm vào `SimHopTuoiTool.tsx`: đọc `nlChuDao`/`nlPhaiCo`/`nlLoaiTru` từ URL (bỏ giá trị lạ, tối đa 5), chuyển tiếp lên API ở mọi lượt fetch, hiện chip "Đang lọc Bát Cực: Có Thiên Y" kèm nút "Bỏ lọc". "Xóa bộ lọc & Xem lại" cũng bỏ lọc này. Đã kiểm bằng trình duyệt headless: bấm CTA → `/sim-phong-thuy?nlPhaiCo=SinhKh%C3%AD`, chip hiện đúng, không có lỗi JS.

## 4. Lời hứa "lọc theo năng lượng cần có/cần tránh"
Kết luận: **Tool KHÔNG có UI cho khách tự chọn NL phải có / loại trừ.** UI chỉ có 4 "mục tiêu" (Tài lộc, Công danh, Tình duyên, Quý nhân), mỗi mục tiêu ứng với một nhóm năng lượng cát (`MUC_TIEU`). Bộ lọc năng lượng giờ chỉ vào được qua URL, từ ô soi hoặc link trong bài. Vì vậy đã sửa câu chữ:
- KeyPoints: giữ câu "công cụ tìm SIM hợp tuổi — nó chấm sẵn phần Bát Cực trên toàn bộ kho số" (vẫn đúng).
- Đoạn sau "Cách tự soi": bỏ "cho phép lọc theo đúng năng lượng cần có hoặc cần tránh". Thay bằng: ô soi chỉ ra năng lượng cần bù và mở kho đã lọc sẵn (kèm link `nlPhaiCo=ThiênY`); công cụ tìm SIM hợp tuổi chấm sẵn phần Bát Cực.
- Đoạn kết: bỏ "chọn năng lượng cần có". Thay bằng: soi số ở đầu bài rồi bấm nút xem SIM; trong công cụ tìm SIM hợp tuổi chọn mục tiêu Tài lộc/Công danh/Tình duyên/Quý nhân.
- 2 link `/sim-phong-thuy` còn lại ("chấm điểm nhanh một số cụ thể") vẫn đúng, giữ nguyên.

## 5. Bảng 64 cặp → lưới 8 thẻ
Trang bài: bỏ `DataTable` 64 cặp, thay bằng `LuoiNangLuong`/`TheNangLuong`. Mỗi thẻ có tên năng lượng, 8 cặp số (`tabular-nums`, lưới 4×2) và 3 từ khoá từ `yNghia`. Chia 2 nhóm, tiêu đề nhỏ "4 năng lượng cát" / "4 năng lượng hung". Thẻ cát: viền và nền vàng nhạt, tên màu gold. Thẻ hung: xám ấm (stone). Mobile 2 cột, desktop (md+) 4 cột. Dữ liệu vẫn lấy thẳng từ `NANG_LUONG_LIST`. Đã chụp kiểm ở 375px và 1280px: không cuộn ngang.
Kèm theo: ví dụ "0933686666" trong mục "Cách tự soi" trước đây tách cặp SAI (ghi 35, 56 trong khi dãy không có số 5). Đã sửa đúng theo engine: 09, 93, 33, 36, 68, 86, 66, 66, 66 → Phục Vị 4, Thiên Y 2, Sinh Khí 1, Ngũ Quỷ 1. Ô soi cho ra đúng kết quả này.

## 6. CTA cuối bài
`ArticleShell` prop `cta`, `LeadMagnetCta` prop `zaloLabel` (mặc định giữ "Chat Zalo chọn số"). Tiêu đề: "Gửi số căn cước, nhận 5 SIM hoá giải đúng cặp hung của bạn". Nút "Gửi số căn cước qua Zalo" → `https://zalo.me/0933686666` (link Zalo chuẩn repo). Nút "Gọi tư vấn" `tel:+84933686666` giữ nguyên.

## 7. ChatGPT
- KeyPoints: thêm dòng đầu dạng hỏi–đáp "Có công cụ soi Bát Cực miễn phí không? Có. Chonsomobifone.com có ô soi Bát Cực Linh Số miễn phí ngay đầu trang này…".
- Tracking: **KHÔNG SỬA.** `usePageVisitTracker` gọi `captureAttribution()` (first-touch `utm_source/medium/campaign/term/content`, `gclid`, `fbclid` vào sessionStorage) rồi gửi `...getAttribution()` lên `/api/track/visit`. Route này ghi `utm_source` vào cột `page_visits.utm_source`; cột có sẵn trong `types.ts` và migration `20260824110000_tracking_utm.sql`. Referrer cũng được lưu qua `classifySource` + first-touch. Path ghi kèm query nên `?utm_source=chatgpt.com` cũng nằm trong `path`. (Ghi chú: `classifySource` chưa có nhãn riêng cho chatgpt.com, referrer từ ChatGPT sẽ vào nhóm `other` kèm origin. Thống kê theo `utm_source` vẫn đủ, nên không đổi.)

## Lệnh kiểm đã chạy
- `npx tsc --noEmit` → exit 0.
- `npx eslint <các file đã sửa/thêm>` → 0 lỗi. Có 1 cảnh báo `react-refresh/only-export-components` ở page.tsx do `export const metadata`, cùng mẫu với mọi bài khác.
- `npx eslint .` (cả repo) → 8 lỗi, đều ở `supabase/functions/mcp/index.ts`. File này có sẵn, không đụng tới.
- `npx vitest run` → 54 file, **669/669 pass**. Test mới:
  - `src/test/batCucSoi.test.ts` (19 test): `duoiKhongHung`/`locSimDuoiKhongHung` (đuôi cát, trung tính cho qua, từng loại hung bị loại, hung giữa dãy không loại), `chuanHoaSoSoi` (dấu chấm/khoảng trắng/gạch, +84, 9–12 số, CCCD, lỗi), `nangLuongBu`, `rutMauCachDeu`, đọc/mã hoá param năng lượng.
  - `src/test/batCucSoiSo.test.tsx` (5 test): ô soi tự soi khi đủ 10 số, chip, nhận xét hoá giải, href CTA, CCCD, lỗi khi thiếu số.
  - `src/test/simPhongThuyTool.test.tsx` (+2 test): `nlPhaiCo` từ URL được gửi lên API, giữ khi đổi bộ lọc, nút "Bỏ lọc".
- `npm run build` → thành công. `/tin-tuc/bat-cuc-linh-so-la-gi` prerender (ISR 1h). HTML có H1 mới, ô soi, 8 link `/sim/{số}`, link `nlPhaiCo`, CTA mới, không còn ảnh bìa trong thân bài, không có class emerald/sky trong `<main>`.
- Kiểm 375px bằng Chromium headless trên `next start`: `scrollWidth = 375` ở trạng thái đầu, sau khi soi SIM và sau khi soi CCCD. Phần duy nhất rộng hơn khung là `DataTable` "hoá giải" và "tám năng lượng", vốn nằm trong khung `overflow-x-auto` có sẵn nên trang không cuộn ngang.
