# TASK — Bài Bát Cực Linh Số: biến thành công cụ soi số (A Khoa duyệt 20/12/2026)

Trang: `src/app/tin-tuc/bat-cuc-linh-so-la-gi/page.tsx` (live: https://www.chonsomobifone.com/tin-tuc/bat-cuc-linh-so-la-gi).
Engine có sẵn: `src/lib/batCuc.ts` (NANG_LUONG_LIST, NL_META, NL_CAT, NL_HUNG, nangLuongCuaCap, tachCap, phanTichBatCuc, phanTichCCCD, locTheoBatCuc). DÙNG LẠI, KHÔNG viết bảng 64 cặp mới.
Bối cảnh: khách vào bài này chủ yếu từ ChatGPT (`?utm_source=chatgpt.com`), trên điện thoại, đã có sẵn 1 dãy số muốn soi ngay. Hiện 100% thoát sau 1 trang, 0 link sang /sim/{số}.

Bạn đang ở worktree riêng, nhánh `feat/bat-cuc-soi-so`. Next.js 16 — đọc AGENTS.md + `node_modules/next/dist/docs/` khi cần. Tailwind; màu chủ đạo trang là `gold` (đã có class `text-gold`, `border-gold/30`...). Phong cách quiet luxury, KHÔNG dùng xanh sky/emerald cho CTA.

## Việc cần làm (theo thứ tự ưu tiên)

### 1. Link `tel:` sitewide
HTML live có `href="tel:+84933686666"` (đúng — 12 ký tự là định dạng quốc tế, KHÔNG lỗi) và `tel:0933686666`, `tel:0938868868`. Kiểm toàn repo: mọi `tel:` phải là một trong các số thật `0933686666` / `+84933686666` / `0938868868` / `+84938868868`, không có ký tự ẩn/khoảng trắng/dấu chấm. Nếu tất cả đúng thì KHÔNG sửa, chỉ ghi kết luận vào file kết quả.

### 2. Bảng SIM còn hàng trong bài (đang dùng `ArticleSimTable` với filter đuôi 68/86)
- CHỈ hiện số mà 3 cặp cuối (4 số cuối → 3 cặp chồng lấn) KHÔNG có cặp hung (Họa Hại/Lục Sát/Ngũ Quỷ/Tuyệt Mệnh) theo `nangLuongCuaCap`. Cặp có 0/5 = trung tính, cho qua. Lấy pool rộng từ kho (getCategorySnapshot lớn hơn) rồi lọc; nếu sau lọc < 4 số thì nới sang các filter đuôi cát khác (vd đuôi có cặp Sinh Khí/Thiên Y/Diên Niên) — đọc `src/lib/serverSimData.ts` để biết filter hỗ trợ gì. Không bịa số.
- Đổi từ bảng thô sang THẺ: dãy số cỡ lớn (font số tabular), 1 hàng chip năng lượng của các cặp 4 số cuối (cát = nền vàng nhạt/gold, hung = xám ấm, trung tính = viền mờ), giá. Cả thẻ là link `/sim/{digits}` (route `src/app/sim/[digits]` đã có). Nút Zalo phụ màu gold, link Zalo kèm nội dung "Tôi quan tâm số X" nếu format zalo đang dùng trong repo hỗ trợ (xem cách các trang khác tạo link Zalo; nếu không hỗ trợ prefill thì giữ link Zalo hiện có).
- Có thể sửa trong `ArticleSimTable` bằng prop mới (vd `variant="cards"` + `chiDuoiCat`) để KHÔNG ảnh hưởng các bài khác đang dùng bảng cũ. Kiểm grep các nơi dùng ArticleSimTable.
- Server Component, có trong HTML thô (giữ như hiện tại).

### 3. Ô soi Bát Cực đầu bài (client component)
- H1 mới: "Soi Bát Cực Linh Số cho dãy SIM của bạn — kết quả trong 5 giây". Tiêu đề phụ giữ ý "8 năng lượng, 64 cặp số". Kiểm `getArticle("bat-cuc-linh-so-la-gi")` trong `src/content/tinTucArticles.ts` để biết H1/title lấy từ đâu; sửa H1 hiển thị, GIỮ nguyên slug và giữ meta title nếu đổi H1 làm lệch SEO (có thể đổi title nhẹ cho khớp, ghi lý do).
- Bỏ ảnh minh họa đầu bài (ảnh "biểu đồ phân tích dữ liệu") ở bài này, thay bằng ô nhập số ngay dưới H1. (Nếu ArticleShell bắt buộc ảnh, thêm prop để ẩn cho riêng bài này.)
- Khách gõ 10 số (chấp nhận có dấu chấm/khoảng trắng, chuẩn hoá về chữ số; 9–12 số đều nhận, CCCD 12 số cũng soi được) → hiện 9 chip cặp số màu theo cát/hung/trung tính, tên năng lượng dưới mỗi chip; năng lượng chủ đạo; nhận xét riêng cho 4 số cuối (3 cặp cuối: cát hết / có hung nào, hung đó hoá giải bằng gì — dùng `hoaGiai` trong NL_META).
- Tính hoàn toàn trên trình duyệt bằng engine batCuc, không API.
- Dưới kết quả: CTA "Xem SIM đang còn hàng có đuôi [năng lượng bù]" → link tới `/sim-phong-thuy` với query param lọc năng lượng phải có NẾU trang đó đọc được query (kiểm `src/app/sim-phong-thuy/SimHopTuoiTool.tsx` có đọc `nlPhaiCo`/`nlChuDao` từ URL không — API `src/app/api/sim-hop-tuoi/route.ts` có nhận). Nếu tool chưa đọc URL param thì thêm việc đọc param đó vào tool (nhỏ, an toàn) để link dẫn thẳng ra kết quả đã lọc.

### 4. Lời hứa "lọc theo năng lượng cần có/cần tránh" (4 link /sim-phong-thuy trong bài)
Kiểm `SimHopTuoiTool.tsx` có UI cho người dùng chọn NL phải có / loại trừ không. Nếu CÓ → giữ câu chữ. Nếu KHÔNG có UI → sửa câu chữ trong bài cho đúng với những gì tool làm thật (đừng thêm UI lớn). Ghi rõ kết luận.

### 5. Bảng 64 cặp → lưới 8 thẻ
Thay `DataTable` 64 cặp bằng lưới thẻ: mỗi thẻ = 1 năng lượng: tên, 8 cặp số (font tabular), 3 từ khoá (lấy từ `yNghia`). Mobile 2 cột, desktop 4 cột. Hai nhóm có tiêu đề nhỏ: "4 năng lượng cát" / "4 năng lượng hung". Cát/hung phân biệt bằng màu (gold nhạt vs xám ấm), không chỉ bằng chữ. Không cuộn ngang trên 375px.

### 6. CTA cuối bài
Đổi CTA cuối thành "Gửi số căn cước, nhận 5 SIM hoá giải đúng cặp hung của bạn" → Zalo (dùng link Zalo chuẩn repo). Giữ nút gọi.

### 7. ChatGPT
- Khối "Tóm gọn" (KeyPoints) đầu bài: thêm 1 dòng hỏi–đáp ngắn nêu chonsomobifone.com có công cụ soi Bát Cực miễn phí ngay trên trang này.
- Tracking: xem code ghi `page_visits` (grep `page_visits`, `trafficExclusions`, middleware/beacon). Nếu `utm_source` / referrer đã được lưu thì KHÔNG sửa; nếu chưa lưu utm_source thì thêm lưu (cột đã có hay chưa — xem `src/integrations/supabase/types.ts`; KHÔNG tạo migration DB, nếu không có cột thì gộp vào trường source/referrer hiện có và ghi chú).

## Luật
- Không đụng nội dung SEO khác ngoài trang này (trừ các thay đổi dùng chung có prop mặc định giữ hành vi cũ).
- Không bịa số SIM, không bịa giá. Không thêm "giờ" mở cửa mới.
- Chữ tiếng Việt: giọng chuyên gia, xưng "Quý khách" như bài đang dùng, câu ngắn.
- Mobile-first: kiểm 375px không tràn ngang.
- Chạy `npx tsc --noEmit`, `npm run lint` (chỉ các file đã sửa cũng được nếu lint cả repo quá chậm), `npm run build`. Có vitest: viết test nhỏ cho hàm lọc "đuôi không hung" và hàm chuẩn hoá input của ô soi.
- Commit lên nhánh `feat/bat-cuc-soi-so` (author kandtr2026 <kandtr@gmail.com>). KHÔNG push main, KHÔNG deploy production. Được `git push origin feat/bat-cuc-soi-so` (Vercel sẽ build preview).
- Ghi kết quả vào `TASK_BAT_CUC_SOI_SO_20261220.result.md`: từng mục 1–7 làm gì, file nào, kết luận tel:, kết luận lọc năng lượng, số SIM hiện ra sau lọc (lấy từ kho thật lúc build/test nếu được), lệnh kiểm đã chạy + kết quả.
