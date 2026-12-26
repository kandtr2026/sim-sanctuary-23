# FIX RESULT — Trang chi tiết SIM `/sim/[digits]` (task 26/12/2026)

Nhánh `feat/sim-page-revamp-20261226`. Không ghi DB, không đổi URL/giá/thuật toán chấm điểm
(`phongThuy.ts`, `batCuc.ts` không đổi), không đổi sitemap / `isIndexableSim` / `getIndexableSimDigits` /
robots của số còn hàng. Không push main.

## Đã sửa

### A. Số đã bán: hết trang 404 chết
- `page.tsx`: `findSimByDigits` trả null + digits hợp lệ (`/^0\d{9}$/`) → render `SimSoldView` (HTTP 200).
  Digits không hợp lệ → vẫn `notFound()` (đã thử `/sim/12345`, `/sim/0903723839x` → 404).
- Metadata số đã bán: `robots: noindex, follow`, canonical `/sim/<digits>`,
  title `Sim <số> đã có chủ | CHONSOMOBIFONE.COM`.
- `SimSoldView.tsx`: H1 `<số> vừa có chủ nhân.`, câu phụ `Bên em giữ sẵn vài số cùng nét cho Quý khách.`,
  6 thẻ số còn hàng (`SIMCardNew`), nút Zalo `Tìm số giống <số>` (chép `Em muốn tìm số giống <số>`),
  dòng link `/sim-dau-so/<3 số>` + `/sim-gia/<dải>` (theo giá cũ).
- Hàm thuần mới `src/lib/simLienQuan.ts#pickSimilarSims` (có vitest): trùng 4 số cuối → 3 số cuối →
  cùng đầu 4 số + giá ±30% (không biết giá thì bỏ giá) → cùng tag chính → (lấp) cùng đầu 3 số.
- Giá cũ: `findLastKnownSimPrice` (serverSimData) — GET 1 hàng, chỉ ĐỌC, không lọc status.
- `revalidate = 300` giữ nguyên.

### B. Khối mở đầu ("hồ sơ số")
- Breadcrumb hiển thị ẩn ở < 640px (`hidden sm:block`); JSON-LD BreadcrumbList giữ nguyên.
- Menu dính chỉ trên `/sim/*` thấp lại: 65px → 45px (Navigation, nhánh `compact`). Trang khác giữ 65px.
- H1: class `.sim-number-h1` — Be Vietnam Pro, 34px mobile (48px ≥ md), weight 600, letter-spacing 0.5px, `#F3EBDD`.
- Dòng nhỏ `<nhà mạng> · <tag chính> · Hành <hành>` (bỏ trường thiếu).
- Giá dòng riêng, viền vàng mảnh; câu `Nhận SIM, kiểm tra rồi mới thanh toán (COD).`
- Bỏ emoji 💰🏆 (icon mục tiêu trong PhongThuyStory không render nữa; dữ liệu `phongThuy.ts` không đổi).

### C*. Phong thủy
- Khối chấm điểm GIỮ NGUYÊN (điểm, cặp hung, quẻ, hợp tuổi…).
- "Gợi ý số hợp phong thủy hơn" → tiêu đề `Số cùng nét, cùng tầm giá`, chuyển xuống CUỐI trang
  (sau Cam kết, ngay trước footer). Logic chọn số giữ nguyên.

### D. CTA gắn với số
- Nút chính `Giữ số <số> qua Zalo` (`HoldSimButton`): chép `Em muốn giữ số <số> – <giá>`
  (clipboard API, fallback execCommand — helper chung `src/lib/copyText.ts`), toast sonner
  `Đã chép, dán vào Zalo` 2.5s, mở `https://zalo.me/0933686666` (thẻ `<a>` thật, không preventDefault).
- Thanh đáy mobile riêng (`SimStickyBar`): `<số> · <giá>` + `Giữ số` + nút gọi nhỏ; cao 60px + safe-area;
  ẩn khi CTA đầu trang còn trên màn hình. Thanh chung `StickyCtaBottomBar` không render trên `/sim/*`.
- Tracking: dùng đúng listener `useConversionTracker` (gtag `generate_lead` + `/api/track/click`).
  Thêm fallback `sim_number` = số trên đường dẫn `/sim/<số>` cho nút không có `data-sim-number`
  (header, footer, nút nổi). Không tạo bảng mới.
- Thẻ gợi ý: prop mới `SIMCardNew hideZalo` → mỗi thẻ chỉ còn 1 link `/sim/<số>`. Trang khác không đổi.

### E. Nhịp trang
- `ExpandableSimGrid`: mỗi nhóm gợi ý hiện 4 thẻ + nút `Xem thêm` (mở tại chỗ; thẻ ẩn vẫn có trong HTML).

### SEO
- Còn hàng: Product + Offer (VND, InStock, url) — đã có, giữ.
- Đã bán: Product + Offer `SoldOut` với giá cũ (không biết giá → bỏ Offer).
- Còn hàng: 1 dòng link chữ `Sim đầu 077 · Sim giá 1–3 triệu · SIM mệnh Kim` trong khối "Ý nghĩa".

## Kiểm tra
- `npx tsc --noEmit`: OK.
- `npx eslint .`: 101 problems (8 errors, 93 warnings) — Y HỆT baseline origin/main; 8 lỗi đều ở
  `supabase/functions/mcp/index.ts` (không đụng). Các file sửa: 0 lỗi, 3 cảnh báo có sẵn từ trước.
- `npx vitest run`: **54 file / 656 test pass** (trước 52 / 643; thêm `simLienQuan.test.ts`, `conversionSimNumber.test.ts`).
- `npm run build`: OK (300 trang `/sim/*` prerender như cũ).
- Local: `vercel link` + `vercel env pull` (production), `git checkout .gitignore`, build, `next start -p 3099`.
  Build/start chạy với `SUPABASE_SERVICE_ROLE_KEY=` rỗng để đường dựng lại snapshot (ghi Blob) không thể chạy.
  Playwright chặn mọi request không phải GET + mọi `collect`/`page_visits`/`/api/track/*` (fulfill 204; 83 request bị chặn).
  Xong đã xoá `.env.local` + `.vercel/`, tắt server.

## Số đo Playwright (trước = www.chonsomobifone.com, sau = local)

### `/sim/0778789997` (còn hàng)
| Mục | Trước | Sau |
|---|---|---|
| Status / robots | 200 / noindex, follow | 200 / noindex, follow (không đổi) |
| Canonical | /sim/0778789997 | /sim/0778789997 |
| H1 font | ui-monospace…, 30px, 800, gold | "Be Vietnam Pro", 34px, 600, 0.5px, rgb(243,235,221) |
| H1 desktop | monospace 48px | Be Vietnam Pro 48px |
| Breadcrumb mobile | hiện | ẩn (desktop vẫn hiện) |
| Menu dính mobile | 65px | 45px |
| Chiều cao trang mobile | 7.600px | 6.494px (desktop 4.475 → 4.152) |
| Emoji | 💰 🏆 | 0 |
| Khối chấm điểm | có, 6.6/10 | có, 6.6/10, cao 2.048px như cũ |
| "Số cùng nét…" | y=4.007, Cam kết y=3.190 | y=4.576 > Cam kết y=3.137 (cuối trang) |
| Nút chính | "Nhắn Zalo giữ số này", clipboard rỗng | "Giữ số 0778.789.997 qua Zalo", clipboard = `Em muốn giữ số 0778.789.997 – 2.000.000đ`, toast "Đã chép, dán vào Zalo" (sau 3s đã tắt), href https://zalo.me/0933686666 |
| Thanh đáy mobile | 89px, "Đăng ký thông tin chính chủ · Giao 30 phút Gọi tư vấn… Chat Zalo…" | 60px, "0778.789.997 · 2.000.000đ" + Giữ số + gọi |
| Số link Zalo trên trang | 21 (mobile) / 20 (desktop) | 5 / 5 |
| Link trên mỗi thẻ gợi ý | 2 (số + Chat Zalo) | 1 |
| Thẻ hiện ban đầu | 16 | 8 (4 + 4), "Xem thêm" mở thêm 4/nhóm |
| JSON-LD Product | parse OK, price 2000000, InStock | parse OK, price 2000000, InStock |
| Tràn ngang / pageerror | không / 0 | không / 0 |

Tracking (bắt body, không ghi gì): Giữ số đầu trang → `zalo, sim_number=0778789997, position=card`;
Gọi → `call, 0778789997`; Zalo ở header → `zalo, 0778789997, header`; thanh đáy → `zalo, 0778789997, sticky-bar`
(cả gtag `generate_lead` và `/api/track/click`).

### `/sim/0903723839`, `/sim/0777770686` (đã bán)
| Mục | Trước | Sau |
|---|---|---|
| Status | **404** | **200** |
| Title | Không tìm thấy trang (404) | Sim 0903.723.839 đã có chủ / Sim 0777.770.686 đã có chủ |
| Robots | noindex, follow | noindex, follow |
| Canonical | / (trang chủ) | /sim/0903723839, /sim/0777770686 |
| H1 | "Rất tiếc, không tìm thấy trang này" | "0903.723.839 vừa có chủ nhân." (Be Vietnam Pro 34px 600 #F3EBDD) |
| Thẻ số còn hàng | 0 | 6 |
| Nút "Tìm số giống" | không | có, href https://zalo.me/0933686666; thanh đáy 60px |
| JSON-LD | không | Product + Offer SoldOut (giá cũ 3.000.000đ / 6.000.000đ) |
| Link danh mục | — | /sim-dau-so/090 · /sim-gia/3-5-trieu (0903…); /sim-dau-so/077 · /sim-gia/5-10-trieu (0777…) |

Thẻ gợi ý (đều đã kiểm 200 + còn giá trên local):
- 0903723839 (giá cũ 3tr): /sim/0902743839, /sim/0902613839, /sim/0934753839, /sim/0903643839, /sim/0901463839, /sim/0934083839 (trùng 4 số cuối 3839).
- 0777770686 (giá cũ 6tr): /sim/0777780686, /sim/0777790686, /sim/0938360686, /sim/0938560686, /sim/0932770686, /sim/0777750686 (trùng 4 số cuối 0686).

### Trang khác
- `/` 200, không pageerror, menu 65px, thanh đáy chung 89px như cũ.
- `/sim-gia/5-10-trieu` 200, không pageerror, không tràn ngang.

## Chưa đạt / cần anh Khoa quyết
- **Chiều cao mobile số còn hàng: 6.494px, chưa tới mục tiêu ~4.800px.** Khối chấm điểm phong thủy
  (luật 1: không thu gọn) đã cao 2.048px, footer chung 1.387px, header+trustbar+menu 224px — chỉ riêng
  ba phần không được đụng này đã ~3.660px. Phần còn sửa được đã gọn lại (gợi ý 16 → 8 thẻ, hero 392 → 327px).
  Muốn xuống ~4.800 thì phải thu gọn khối chấm điểm (ví dụ gập "Các năng lượng"/"Đọc theo cặp số") hoặc
  footer — trái luật 1 / ngoài phạm vi task, nên không làm.
- Không thêm chữ cho khách ngoài các câu của task. Riêng dòng link danh mục dùng nhãn đang có trên site
  ("Sim đầu 077", "Sim giá 1–3 triệu", "SIM mệnh Kim").

## Ảnh
`/tmp/sim_m_fold.png`, `/tmp/sim_m_full.png`, `/tmp/sim_sold_m.png`, `/tmp/sim_d_fold.png`
(ảnh "trước": `/tmp/simaudit/before_*.png`).
