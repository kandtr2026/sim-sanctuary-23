# TODO — chonsomobifone.com

> File điều hành cho dự án `chonsomobifone.com`. Agent nào vào sau đọc file này trước.
> Cập nhật: **30/08/2026**. Source: repo này (`sim-sanctuary-23`, nhánh `main`).
> Deploy: **push git → Vercel tự deploy** (xác nhận từ chủ dự án). KHÔNG dùng `npx vercel --prod`.
> Edge function: `npx supabase functions deploy <tên>` (deploy riêng, không đi cùng Vercel).

---

## 1. Kiểm trạng thái trong 30 giây

```bash
curl -s "https://www.chonsomobifone.com/api/admin/seo-status"
```

Trả về 3 cờ. Trạng thái lúc viết file:

| Cờ | Giá trị | Nghĩa |
|---|---|---|
| `cronSecret` | `true` | Biến đã đặt (KHÔNG suy ra job chạy được — xem mục 6) |
| `syncState` | `true` | **Chỉ nghĩa là BẢNG `sims_sync_state` tồn tại.** RLS chặn anon đọc hàng nên endpoint này KHÔNG phân biệt được "chưa có vân tay" với "đã có vân tay" — đừng dùng cờ này để kết luận job đã chạy |
| `gscConnected` | **`false`** | **Chưa nối Search Console — việc P0 duy nhất còn lại** |

Console cho chủ shop: **`/admin/seo`** — 21 việc, 6 nhóm, mỗi việc ghi *vì sao*, *cách làm*,
*hậu quả nếu bỏ*, *ai làm được*. Ba cờ trên tự chuyển xanh, không cần sửa code.

---

## 2. VIỆC CHỜ CHỦ DỰ ÁN (chỉ chủ shop làm được)

### 2.1. Nối Google Search Console — P0

Chặn toàn bộ việc đo lường SEO. 116 từ khoá đã sẵn sàng nhưng chưa có cột thứ hạng nào.

Cần đúng **2 giá trị** từ Google Cloud service account: `client_email` và `private_key`.
Không cần `GSC_SIM_SITE_URL` — script tự gọi `sites.list` để tìm property.

**Các bước:**
1. Google Cloud Console → tạo service account → tạo key JSON.
2. Search Console → property `chonsomobifone.com` → Cài đặt → Người dùng và quyền → thêm
   `client_email`, quyền "Bị hạn chế" là đủ.
3. Đặt 2 biến (chọn 1 trong 2 cách):

```bash
cd "E:/Claude A Khoa Processing/sim-sanctuary-23" && npx vercel env add GSC_SIM_CLIENT_EMAIL production
```

```bash
cd "E:/Claude A Khoa Processing/sim-sanctuary-23" && npx vercel env add GSC_SIM_PRIVATE_KEY production
```

Và thêm vào `.env.local` (đã bị `.gitignore` chặn) để chạy được `npm run seo:rank` từ máy:

```
GSC_SIM_CLIENT_EMAIL=xxx@xxx.iam.gserviceaccount.com
GSC_SIM_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"
```

Giữ nguyên `\n` dạng chữ như trong file JSON — script tự đổi thành dòng mới khi ký.

**CẢNH BÁO cho agent:** private key dán vào chat là key coi như đã lộ (nằm trong transcript).
Nếu chủ shop đã dán, phải xoá key đó trên Google Cloud và tạo key mới.

Xong thì chạy:

```bash
cd "E:/Claude A Khoa Processing/sim-sanctuary-23" && node scripts/seo/rank-check.mjs --ngay 90
```

**ĐÍNH CHÍNH (30/08):** tôi từng khẳng định "property đã xác minh sẵn nên Google đã tích luỹ số
liệu, rút ra là có lịch sử ngay". SAI. Property là dạng **Domain** (`sc-domain:`), xác minh bằng DNS
vào 30/08 — 2 thẻ `google-site-verification` trên site thuộc property khác. Google chỉ tích luỹ dữ
liệu TỪ LÚC property được tạo, không truy hồi quá khứ. Đã kiểm 3 cách (16 tháng không chia chiều /
theo từng ngày / `dataState=all`): **0 dòng ở cả ba**. Cần chờ 2–3 ngày mới có dữ liệu, 1–2 tuần mới
đủ dày để đọc thứ hạng.

### 2.2. Khoá 2 Google Sheet — P0 an ninh

Cột giá vốn vẫn đọc được **không cần đăng nhập**:

```bash
curl -s "https://docs.google.com/spreadsheets/d/1QRO-BroqUQWccWjOkRT7iICdTbQu3Y_NC1NWCeG0M0Y/gviz/tq?tqx=out:csv&gid=139400129&tq=select%20H%20limit%203"
```

Trả về `GIÁ THU VỀ`: 31.200.000 / 12.800.000 / 640.000. Sheet 229k cũng vậy (cột F `Giá Thu`).

**CẠM BẪY — đọc trước khi đổi:** đổi sheet sang "Bị hạn chế" là `sheet-proxy` mất quyền đọc và
**lưới SIM trắng ngay**. Phải làm ĐỦ hai bước cùng lúc:
1. Chủ shop: chia sẻ sheet cho email service account (dùng chung service account với việc 2.1).
2. Dev: cho `sheet-proxy` đọc bằng service account đó thay vì đọc ẩn danh.

Đã bịt được phần trong tầm code: `sheet-proxy` giờ chỉ cho **2 spreadsheet ID của dự án** đi qua
(commit `145fe92`) — trước đó ai cũng dùng được proxy của shop để tải bất kỳ Google Sheet nào.
Việc này **không** che cột giá vốn.

---

## 3. VIỆC KỸ THUẬT CÒN LẠI (dev làm được, chưa làm)

| # | Việc | Chỗ | Vì sao đáng làm |
|---|---|---|---|
| 3.1 | Đếm facet bằng SQL thay vì crawl 49k hàng | `src/app/api/sims/route.ts` (`includeFacets=1`) | Đo thật 30/08: lần lạnh 4,8s, lần cache 0,29s (con số ~46s báo trước đó là một lần gọi lúc đang build song song, không đại diện) |
| 3.2 | Dọn dòng có trong DB mà không còn trong sheet | `supabase/functions/sync-sims` | Chưa bao giờ được dọn; cần chủ shop quyết vì là xoá dữ liệu |
| 3.3 | Chuẩn hoá văn phong 158 bài blog trong Supabase | bảng `blog_posts` | Sửa qua `/admin/posts` hoặc SQL — không sửa được trong repo |
| 3.4 | Quẻ 55 `hexagrams.ts` ghi "có có thành công" | `src/lib/hexagrams.ts:69` | Không rõ ý gốc, cần chủ shop đối chiếu bản tra cứu |
| 3.5 | `admin/SalesChart` fetch SIM_SOLD đầy đủ | `src/components/admin/SalesChart.tsx` | Ở `/admin` nên giá vốn là dữ liệu hợp lệ; chỉ là chưa qua proxy |

---

## 4. CẠM BẪY — đọc trước khi sửa bất cứ gì

Đây là phần giá trị nhất của file. Mỗi dòng là một lỗi đã thật sự xảy ra.

**`wc -m` trong shell máy này đếm BYTE với UTF-8 tiếng Việt**, nên mọi dấu thanh bị tính 2–3 lần.
Tôi đã cắt ngắn nhiều title vì tưởng chúng 61–80 ký tự trong khi thật ra 45–54. Đo độ dài chữ Việt
bằng Python/Node, đừng dùng `wc -m`.

**Đừng đọc `process.env.NEXT_PUBLIC_SUPABASE_*`** — hai biến đó KHÔNG tồn tại trên Vercel, repo để
giá trị mặc định trong `src/integrations/supabase/config.ts`. Đọc env trực tiếp là hàm luôn thoát sớm
(đúng lỗi đã làm `/api/admin/seo-status` luôn báo sai).

**Sổ migration lệch KHÔNG suy ra được là bảng thiếu.** `20260828120000` không có trong sổ remote
nhưng bảng `tiktok_tokens` vẫn tồn tại. Kiểm bằng PostgREST, đừng suy từ `supabase migration list`.

**KHÔNG chạy `supabase db push`.** Nó sẽ chạy 4 migration, trong đó `20260828120000_tiktok_tokens`
có `create policy` mà không `drop policy if exists` → lỗi giữa đường, và nó đứng TRƯỚC migration
mình cần. Chạy migration bằng cách dán SQL vào SQL Editor trên dashboard.

**Trong `or=(...)` PostgREST đòi cú pháp DẤU CHẤM** (`col.op.value`). Dạng `=` trả 400 PGRST100 rồi
rơi âm thầm về lọc in-memory quét 49k hàng — kết quả vẫn đúng nên không ai thấy, chỉ đắt.

**Radix `AccordionContent` chỉ đưa nội dung vào DOM khi mở** → FAQPage schema khai câu trả lời không
tồn tại (rủi ro manual action). Dùng `src/components/FaqAccordion.tsx` (`<details>`) cho mọi FAQ mới.

**`sims.status` có BỐN giá trị** (`available | sold | reserved | ẩn`). Lọc bằng `status=eq.available`
(hằng `SELLABLE_STATUS`), đừng dùng `neq.sold`.

**`repo này KHÔNG auto-deploy`** và **có agent khác đẩy commit song song** (blog-bot). Luôn
`git fetch` + `git rebase origin/main` trước khi push; đừng force.

**Sửa một lỗi thì GREP xem còn bao nhiêu chỗ khác cùng dạng.** Lỗi "đọc env Supabase không tồn
tại" tôi sửa ở `/api/admin/seo-status`, không grep, và 20 phút sau nó làm sập nhịp cron đầu tiên ở
`/api/cron/sync-sims`. Grep lần hai còn ra `src/lib/shopee/admin.ts`. Ba chỗ, một lỗi.

**`syncState: true` KHÔNG chứng minh job sync đã chạy** — nó chỉ nói bảng tồn tại. Phép thử đúng là
facet VIP (xem mục 6).

**Commit message ghi "còn lại: X" là trạng thái LÚC VIẾT.** Grep code trước khi đưa một việc vào
danh sách nợ — tôi đã báo sai 3 lần vì đọc lại commit message của chính mình.

---

## 5. ĐÃ XONG (28–30/08/2026)

`tsc` sạch · **142 test** pass · build **288 trang tĩnh**.

### Xoá trang định giá (30/08)

Chủ dự án chốt `/dinh-gia-sim` sai định hướng, không có nhu cầu dùng. Đã xoá cả cụm: 2 file trang,
`src/lib/simValuation.ts`, `src/lib/simInventorySheet.ts`, 1 file test. Kèm dọn 4 chỗ điều hướng
(trang chủ, Footer, trang 404, sitemap), 7 link trong 5 bài blog (thay bằng link tới trang còn tồn
tại chứ không xoá trắng câu), 2 từ khoá trong `keywords.json` (118 → 116).
**301 `/dinh-gia-sim` → `/sim-gia`** trong `next.config.ts` vì URL đó đã nộp trong sitemap cho Google
và từng ở Footer — để 404 là mất link ngoài.

### Nối Search Console (30/08)

Đường ống đã thông đủ 4 mắt xích: xác minh DNS → bật Search Console API trong project Google Cloud →
cấp quyền cho service account → đặt 2 biến `GSC_SIM_*`. `sites.list` trả
`sc-domain:chonsomobifone.com [siteRestrictedUser]`. Sitemap đã nộp: Google đọc sau 1 giây, 0 lỗi,
287 URL submitted / 0 indexed (mới nộp). **Chưa có dữ liệu thứ hạng — xem đính chính ở mục 2.1.**

### Văn phong
- `9381de4` 54 file sang giọng "Quý khách" (xưng hô sai 224 → 10, cụm AI-typical 13 → 0). Blog-bot có
  cửa chặn không cho đăng bài gọi khách là "bạn".
- `c56a540` kịch bản Zalo + nội dung social sang "Anh/Chị"; sửa 2 chỗ lệch dữ kiện (hứa "kích hoạt
  thử", và bài quảng cáo tứ quý 8888 khi kho chỉ còn 4 số).

### Giá & đơn hàng
- `7bdee82` + `bef70b6` SIM đã bán / đã ẩn thôi đặt mua được (302 số ẩn bị loại khỏi kho).
- `c2969be` ticker trang chủ thôi in **giá vốn** làm giá bán (0779.619.**22: 1.500.000 → 2.000.000đ).
  Payload 14,1 MB → 2,8 KB.
- `e71561a` `/dinh-gia-sim` thôi tải 5,6 MB Sheet1 thô, hết dòng rác, thôi báo giá 2.257 SIM đã bán.
- `7f4d782` xoá hàm bịa giá bằng `Math.random()`; sửa `or=()`; thêm TTL cache.
- `3bdfe94` bảng tứ quý thôi làm tròn lên; badge "Giảm 1 triệu" cho khoản giảm 500k; SIM trắng giá
  thôi hiện form đặt hàng.
- `d42589a` nhãn gói cước theo từng SIM (chỉ 5% kho là TK179 nhưng mọi thẻ từng in TK179).
- `fb4e5ef` nối lại khối khuyến mãi — `originalPrice` đi theo chính SIM, chỉ có giá trị khi thật sự
  cao hơn giá bán.
- `5fab54a` `sync-sims` so vân tay nội dung thay vì số dòng; siết parse giá; ghi `tags`/`beauty_score`.

### SEO
- `1edb36d` **96 trang programmatic mới**: `/sim-hop-tuoi/[nam]` 61 trang, `/sim-hop-menh/[hanh]` 5,
  đầu số 4 chữ số 26 + 66 combo, 7 trang dạng số, 4 trang dải giá. Sitemap 119 → 288 URL.
- `35185a2` hub năm sinh vào sitemap; breadcrumb thôi trùng URL; 38 trang năm sinh có Product schema.
- `09f4acf` tách ý định: `/sim-phong-thuy` giữ "hợp tuổi", `/sim-nam-sinh` chỉ nhắm "số chứa đúng năm
  sinh"; hết hàng thì dẫn khách sang công cụ phong thủy (điền sẵn ngày sinh qua `?nam=&ngay=&thang=`).
- `858d336` FAQ schema: 26 trang thôi khai câu trả lời không có trong DOM.
- `2b64a10` + `b091009` công cụ đo thứ hạng (`npm run seo:rank`) + danh sách từ khoá.
- `145fe92` `sheet-proxy` siết theo spreadsheet ID.
- `23b55f6` TTL cho cache kho 229k; sửa check migration luôn báo sai.

---

## 6. Cron `sync-sims` — trạng thái và cách kiểm

Lịch: **`17 1,13 * * *` (UTC)** = 08:17 và 20:17 giờ VN.

**Nhịp đầu tiên (01:17 UTC 30/08) ĐÃ CHẠY VÀ THẤT BẠI**, đã sửa. Log Vercel ghi
`GET /api/cron/sync-sims → 500` (không phải 401, tức secret khớp): route đọc
`process.env.SUPABASE_URL` — biến không tồn tại trên Vercel → thoát ngay với "Thiếu biến môi
trường". Sửa ở commit `cdd6fbf` (đọc từ `@/integrations/supabase/config`).

**Chạy tay end-to-end sau khi sửa: thành công.**

```json
{"synced":true,"reason":"no_previous_fingerprint","rows":51639,"sold":2269,
 "invalidPrice":1,"fingerprintSaved":true,"dbRows":51639}
```

60 giây, ghi đủ 51.639 dòng. Kết quả:

| | Trước sync | Sau sync |
|---|---|---|
| Kho (`total`) | 49.093 | **49.070** |
| Facet VIP | 0 | **2.257** |

`invalidPrice: 1` là dòng `GIÁ BÁN = " 10 "` bị chặn đúng thiết kế.

**PHÉP THỬ ĐÁNG TIN để biết job có chạy hay không — facet VIP, KHÔNG phải `syncState`:**

```bash
curl -s "https://www.chonsomobifone.com/api/sims?includeFacets=1&limit=1"
```

VIP > 0 nghĩa là job đã ghi được `beauty_score` / `is_vip`. Nếu nghi job hỏng, đọc log:

```bash
cd "E:/Claude A Khoa Processing/sim-sanctuary-23" && npx vercel logs --json 2>&1 | rg 'cron|sync-sims'
```

`401` = secret lệch · `500` = route thoát vì thiếu biến/lỗi nội bộ · `502` = gọi được route nhưng
edge function `sync-sims` hỏng · không có dòng nào = cron chưa từng được gọi
(kiểm `npx vercel crons ls`).

**Nhịp tự động kế tiếp: 13:17 UTC hôm nay.** Lần đó phải trả `reason` khác
`no_previous_fingerprint` vì đã có vân tay để so — nếu vẫn `no_previous_fingerprint` thì việc lưu vân
tay đang hỏng.

**Hệ quả mong đợi, không phải lỗi:** thứ tự lưới ở nhóm cùng giá đã khác đi, vì sort mặc định là
`effective_price.asc,beauty_score.desc` mà tie-break trước giờ toàn 0.

---

## 7. HỢP ĐỒNG DỮ LIỆU — A6: AppSheet → webhook /api/orders

> Chủ shop cấu hình automation trên AppSheet: khi thêm/sửa dòng trong sổ chốt đơn,
> POST về endpoint này. Chuyên viên điền `Mã campaign` vào cột tương ứng (nhìn từ
> tin nhắn Zalo "[Mã: …]"), AppSheet gửi kèm.

**Endpoint:** `POST https://www.chonsomobifone.com/api/orders`

**Headers:**
```
x-orders-secret: <ORDERS_WEBHOOK_SECRET>
Content-Type: application/json
```

**Body (JSON):**
| Field | Type | Required | Mô tả |
|---|---|---|---|
| `external_id` | string | no | ID dòng AppSheet — dùng để dedup, nếu gửi lại cùng ID chỉ upsert 1 dòng |
| `phone` | string | **yes** | SĐT khách hàng |
| `price` | number | **yes** | Doanh thu (VND, số nguyên dương) |
| `sim` | string | no | Số SIM đã bán |
| `campaign_code` | string | no | Mã campaign từ tin nhắn Zalo "[Mã: …]" — chuẩn hoá lowercase |
| `sold_at` | string (ISO) | no | Ngày bán (nếu bỏ trống dùng `created_at` của webhook) |

**Ví dụ:**
```json
{"external_id":"row_abc123","phone":"0903123456","price":3500000,"sim":"0933686666","campaign_code":"gg-search-tuquy","sold_at":"2026-08-31T10:00:00Z"}
```

**Response:** `200 {"ok":true,"id":123}` — lỗi trả 400/401/500 kèm `{"error":"…"}`.

**Chuẩn bị:** chủ shop set `ORDERS_WEBHOOK_SECRET` trên Vercel (production) trước khi
bật automation. Secret hiện tại (tạo 31/08/2026 để nghiệm thu) do agent quản lý —
khi chủ shop muốn tự quản, xoá và tạo lại bằng `npx vercel env add ORDERS_WEBHOOK_SECRET production`.

- 29/11/2026 autopilot: KC120/PT90/MXH120 (blog_posts DB) đổi meta_title dạng 'X là gói gì? giá, data, cú pháp' + đoạn 'Trả lời nhanh' đầu bài (fact mobifone.vn 29/11). Baseline GSC 7d 21–27/11: KC120 58 imp pos 8.3, PT90 36 imp pos 8.8, MXH120 25 imp pos 7.4, 0 click. Backup /root/backups/chonso_bp_goi-*_20261129.json. Re-check ~06/12.
- 30/11/2026 autopilot: /tin-tuc/goi-data-han-thai-singapore-mobifone (blog_posts DB) đổi meta_title 'Gói data roaming MobiFone đi Hàn, Thái, Singapore từ 200k' + meta_description có giá/mã + đoạn 'Trả lời nhanh' đầu bài (fact mobifone.vn 30/11: GK 200k/20GB/10 ngày, GTH 200k/10GB/15 ngày, GS 250k/15GB/15 ngày). Baseline GSC 40d: 25 imp pos 6.4, 0 click. Indexing API OK. Backup /root/backups/chonso_bp_goi-data-han-thai-singapore-mobifone_20261130.json. Re-check ~07/12. LỆCH GIỜ MỞ CỬA: 23 bài blog ghi '0938.868.868 Thứ 2 – Thứ 7, 8h–17h, Chủ nhật nghỉ', còn web/schema ghi 8:00–21:00 hằng ngày → chờ Khoa xác nhận giờ đúng.
- 01/12/2026 autopilot: gắn LocalServiceLinks (4 link cụm Q7) cuối mọi bài /tin-tuc/[slug] DB. Lý do: URL Inspection 01/12 — /diem-giao-dich-mobifone-quan-7 'Discovered - not indexed', /doi-esim-mobifone-quan-7 + /lam-lai-sim-mobifone-quan-7 'URL is unknown', dù Indexing API 28/11 OK; bài KC120/PT90/MXH120 đã index (GSC 7d 23–29/11: 388 imp, 3 click). Re-check index ~08/12.
- 02/12/2026 autopilot: /sim-theo-menh/[hanh] thêm khối 'Mệnh X sinh năm nào?' (12–13 chip năm cùng nạp âm → /sim-hop-tuoi/[năm]) + FAQ thứ 8. Commit e1c08d8, live 5/5 OK, Indexing API 5 URL OK. Baseline GSC 7d 24–30/11: hoa 24 imp pos 8.1 2 click, moc 12 imp pos 9.8, kim 10 imp pos 10.6, tho 2 imp; site 420 imp/4 click (tuần trước 128/7). Re-check ~09/12: impression /sim-hop-tuoi/*.
- 03/12/2026 autopilot: title trang chủ → 'Chọn số MobiFone online – SIM số đẹp giao 30 phút | Cửa hàng Q7' + meta 'Đại lý chọn số MobiFone online…'; nút 'Chọn số MobiFone online →' trên 3 trang chính sách. Baseline GSC 28d: cụm chonso.mobifone/chonso mobifone/chonso mobi/chon so mobi 136 imp, 3 click; /dieu-khoan-su-dung 86 imp 1 click. Site 7d 25/11–01/12: 428 imp/4 click (tuần trước 160/7). Re-check ~10/12.
- 04/12/2026 autopilot: hết 2 thẻ H1 trên 12 trang danh mục (CategorySimGrid thêm headingLevel, trang có hero H1 truyền h2). Commit 3297c39, live 10/10 trang còn 1 H1, Indexing API 6 URL. Baseline GSC 28d: /sim-tam-hoa 'sim tam hoa' 16 imp pos 19.6 0 click; site 7d 26/11–02/12: 428 imp/8 click (tuần trước 201/6). Re-check ~11/12.
- 05/12/2026 autopilot: sitemap — landing tĩnh có lastmod thật (field `updated`) thay vì cùng 2026-08-23 (Q7 sửa 02+04/12 vẫn khai 23/08). URL Inspection 05/12: /diem-giao-dich-mobifone-quan-7 vẫn 'Discovered - not indexed' (chưa từng cào); /doi-esim-…-quan-7 + /lam-lai-sim-…-quan-7 ĐÃ index (cào 04/12). PHÁT HIỆN: /sim-tam-hoa (34 imp→0) và /sim-lap-kep (31→0) mất index từ 13/11 — 'Crawled - currently not indexed' dù trang 200, canonical đúng, ~1.500–1.900 chữ; /sim-than-tai + /sim-phong-thuy còn index nhưng 0 imp. Site 7d 27/11–03/12: 404 imp/10 click (tuần trước 256/6). Re-check ~12/12. Khi sửa nội dung landing tĩnh nhớ cập nhật `updated` trong sitemap.ts.
- 07/12/2026 autopilot: re-check bài /tin-tuc/goi-data-han-thai-singapore-mobifone sau sửa 30/11: 5 ngày 26–30/11 9 hiển thị/0 click, 01–05/12 11/0; Inspection PASS, crawl cuối 20/11 trước khi sửa nên chưa đánh giá tác động; kiểm lại ~14/12. Sitemap live 432 URL, 0 URL /sim/*. GSC toàn site 29/11–05/12 508 imp/15 click so với 322/2 tuần trước. Không sửa code hôm nay.
- 06/12/2026 autopilot: /tin-tuc/goi-cuoc-mobifone (blog_posts DB) đổi meta_title 'Gói cước MobiFone 2026: 5G120 và 5G150' + meta_description có giá/cú pháp + đoạn 'Trả lời nhanh' so 5G120/5G150 đầu bài (Terra viết, fact mobifone.vn 06/12). Lý do: bài vừa được Google cào lại 04/12, cụm '5g150/5g120' 33 imp pos ~9, 0 click. Baseline GSC 04–05/12: 50 imp, 1 click. Indexing API OK (+ ping lại /diem-giao-dich-mobifone-quan-7 — 06/12 'URL is unknown to Google'). Backup /root/backups/chonso_bp_goi-cuoc-mobifone_20261206.json. RE-CHECK KC120/PT90/MXH120: vẫn index (cào 23–24/11), 7d 28/11–04/12 KC120 78 imp/PT90 42/MXH120 28, 0 click; imp KC120 tụt từ 02/12 (19→1/ngày) → theo dõi tiếp. Site 7d 28/11–04/12: 427 imp/14 click (tuần trước 284/2). Re-check ~13/12.
- 08/12/2026 autopilot: sitemap bỏ 30 trang đầu số 4 chữ số + 67 combo /sim-dau-so/<đầu>/<loại> (GSC 90d 0 imp cả 97 URL; Inspection mẫu 0938, 0909/tam-hoa, 093/than-tai, 090/loc-phat, 090/tam-hoa đều 'Crawled - currently not indexed'), giữ 8 trang đầu số 3 chữ số (090/093 PASS). Trang vẫn 200 + link nội bộ. Commit 49e5b9a, sitemap live 432→335 URL, 0 /sim/*; resubmit sitemap + Indexing API 4 URL. RE-CHECK Q7 (hẹn 08/12): /diem-giao-dich-mobifone-quan-7 vẫn 'Discovered - not indexed' (chưa từng cào); /sim-tam-hoa 'Crawled - not indexed' (cào lại 04/12), /sim-lap-kep vẫn (cào cuối 12/11); /doi-esim-…-quan-7 + /lam-lai-sim-mobifone PASS. GSC 7d 30/11–06/12: 689 imp/17 click (tuần trước 388/3). LƯU Ý: 07/12 có 114 click/247 imp gần hết desktop nước ngoài (GBR/RUS/BGD/USA) vào 5 bài /tin-tuc hướng dẫn — CTR ~95% bất thường, nghi bot/click giả, KHÔNG tính là tăng trưởng; VN 01–07/12: 721 imp/16 click (tuần trước 410/4). Re-check ~15/12: index /diem-giao-dich-mobifone-quan-7, /sim-tam-hoa, /sim-lap-kep + click nước ngoài.
- 09/12/2026 autopilot: /tin-tuc/cach-huy-goi-cuoc-mobifone (blog_posts DB) đổi meta_title 'Cách hủy gói cước MobiFone: Cú pháp HUY, KGH' + meta_description + đoạn 'Trả lời nhanh' (KT ALL / HUY <MÃ GÓI> / KGH <MÃ GÓI> gửi 9199, Terra viết, fact mobifone.vn 09/12); bỏ dòng sai '*090#' và câu 'hoàn lại tiền'. Lý do: 28d 10/11–08/12 bài 23 imp VN pos 17.7, ~15 query hủy gói/gia hạn pos 4–11, bài cũ không có cú pháp. Backup /root/backups/chonso_bp_cach-huy-goi-cuoc-mobifone_20261209.json. PHÁT HIỆN: cụm /sim-hop-tuoi/* 0 imp từ 01/10 (tháng 9 ~180 imp) dù 1958/1977/1983/2005 vẫn PASS; hub /sim-hop-tuoi + /1997 'Crawled - not indexed' (cào cuối 30/08); /sim-nam-sinh/1958 'Discovered - not indexed'. GSC VN 7d 01–07/12: 818 imp/19 click (tuần trước 410/4). Re-check ~16/12.
- 10/12/2026 autopilot: /tin-tuc/cach-kiem-tra-tai-khoan-mobifone (blog_posts DB) đổi meta_title 'Kiểm tra tài khoản MobiFone: Cách làm nhanh' + meta_description + đoạn 'Trả lời nhanh' (My MobiFone / KT ALL gửi 9199 / tổng đài 1556, Terra viết, fact mobifone.vn 10/12); bỏ mã sai '*090#' và tổng đài sai '1900 1900' → 1556 / 0908144144. Lý do: 28d 12/11–09/12 VN 26 imp pos 27.2, 1 click; 'kiem tra tai khoan mobi' 15 imp pos 28. Backup /root/backups/chonso_bp_cach-kiem-tra-tai-khoan-mobifone_20261210.json. Indexing API OK. CÒN '*090#' trong 2 bài: cach-kiem-tra-dung-luong-data-mobifone, cach-tra-cuu-thue-bao-mobifone-chinh-chu → sửa ngày tới. RE-CHECK title trang chủ (03/12): cụm brand VN 7d 03–09/12 109 imp/5 click = tuần trước 108/5 (chưa đổi); trang chủ PASS (cào 06/12). GSC VN 7d 02–08/12: 966 imp/21 click (tuần trước 416/4). Re-check ~17/12.
- 11/12/2026 autopilot: /tin-tuc/cach-kiem-tra-dung-luong-data-mobifone (blog_posts DB) đổi meta_title 'Kiểm tra dung lượng data MobiFone với KT ALL' + meta_description + đoạn 'Trả lời nhanh' (KT ALL gửi 9199 / My MobiFone / 1556, Terra viết, fact mobifone.vn 11/12); bỏ mã sai '*090#', câu sai 'CHONSOMOBIFONE gửi SMS cảnh báo' và menu app bịa. Lý do: 28d 12/11–10/12 VN ~14 imp (cụm 'cách kiểm tra thông tin gói cước mobifone' pos 19.5, 'cách kiểm tra dịch vụ mobi' pos 28), 0 click. Backup /root/backups/chonso_bp_cach-kiem-tra-dung-luong-data-mobifone_20261211.json. Indexing API OK. RE-CHECK /sim-tam-hoa (hẹn 11/12): vẫn 'Crawled - not indexed' (cào cuối 04/12), 28d 1 imp; /sim-lap-kep vẫn (cào cuối 12/11); /diem-giao-dich-mobifone-quan-7 'URL is unknown'. Còn '*090#' trong cach-tra-cuu-thue-bao-mobifone-chinh-chu → sửa ngày tới. GSC VN 7d 03–09/12: 1.088 imp/18 click (tuần trước 409/7), pos 10.6. Re-check ~18/12.
- 12/12/2026 autopilot: /tin-tuc/cach-tra-cuu-thue-bao-mobifone-chinh-chu (blog_posts DB) viết lại toàn bài + meta_title 'TTTB 1414: Kiểm tra sim MobiFone chính chủ' + meta_description + H1 + đoạn 'Trả lời nhanh' (TTTB gửi 1414, VNeID 'Xác nhận tích hợp thông tin', trả trước My MobiFone / trả sau ra cửa hàng, 4 trường TT 08/2026, tổng đài 1556, link Q7 + /mua-sim-gia-re; Terra viết, fact mobifone.vn 12/12, trùng nguồn 1.5%); bỏ fact bịa 'Mobifone Smart', 'THONGTIN gửi 090', '*090#' → hết '*090#' trên các bài đã rà. Lý do: bài PASS index (cào 04/12) nhưng 28d 0 imp vì nội dung sai/không chứa cú pháp người tìm. Backup /root/backups/chonso_bp_cach-tra-cuu-thue-bao-mobifone-chinh-chu_20261212.json. Indexing API OK. RE-CHECK (hẹn 12/12): /sim-tam-hoa vẫn 'Crawled - not indexed' (cào cuối 04/12), /sim-lap-kep vẫn (cào cuối 12/11). GSC VN 7d 04–10/12: 1.213 imp/24 click pos 10.4 (tuần trước 383/9). Re-check bài ~19/12.
- 14/12/2026 autopilot: /lam-lai-sim-mobifone đổi title 'Làm lại SIM MobiFone ở đâu gần nhất?' + meta (địa chỉ 43A Đường số 9 Tân Hưng Q7, giờ T2–T7 8–17h) + khối mới 'Làm lại SIM MobiFone ở đâu?' (địa chỉ/giờ/CCCD, nút Gọi + Zalo 0938.868.868, link bản đồ Q7, người ở xa → mobifone.vn 'vị trí cửa hàng' / 1556) + 3 FAQ (ở đâu gần nhất / mất bao lâu / bị khóa mở lại) — Terra viết, không ghi thời gian xử lý cụ thể. sitemap updated 14/12. Commit ed2632a, live OK (title, khối, 6 FAQ JSON-LD), Indexing API 2 URL (+/diem-giao-dich-mobifone-quan-7 vẫn 'Discovered - not indexed'). Lý do: trang PASS (cào 04/12), có imp từ 05/12; 30d VN 18 imp/0 click, query 'địa điểm làm lại sim mobifone gần nhất' pos 10.7, 'làm lại sim mobi' 14.4, 'làm lại sim mobifone' 15.2 — trang cũ không nói làm ở đâu. RE-CHECK: /sim-tam-hoa vẫn 'Crawled - not indexed' (cào 04/12). LƯU Ý click nước ngoài desktop CTR ~100% vẫn tiếp diễn (cach-nap-tien, cach-dang-ky-4g, lam-lai-sim) — không tính. GSC VN 7d 06–12/12: 1.207 imp/22 click pos 10.4 (tuần trước 482/11). Re-check ~21/12.
- 15/12/2026 autopilot: /tin-tuc/cach-nap-tien-mobifone-nhanh (blog_posts DB) viết lại toàn bài + H1 'Cách nạp tiền MobiFone: Cú pháp *100* và nạp online' + meta_title 'Nạp tiền MobiFone: Cú pháp và cách nạp online' + meta_description + 'Trả lời nhanh' (*100*mã thẻ# / gọi 900, My MobiFone, mobifone.vn, Topup ngân hàng, MobiEZ 5.000đ / 500.000đ, thẻ cào 10.000đ / 500.000đ, QUYENNAPTHE gửi 901, bảng tóm tắt, link Q7 + kiểm tra tài khoản + /mua-sim-gia-re; Terra viết, fact FAQ mobifone.vn 15/12, trùng nguồn 1.4%, nội bộ 2.3%). Lý do: 28d VN 19 imp pos 40.2, 0 click ('cách nạp tiền điện thoại mobifone' pos 34, 'nạp tiền điện thoại mobifone' 55, 'mã nạp tiền mobifone' 23) — bài cũ không có cú pháp nạp nào. Backup /root/backups/chonso_bp_cach-nap-tien-mobifone-nhanh_20261215.json. Live OK, Indexing API 2 URL. RE-CHECK (hẹn 15/12): /diem-giao-dich-mobifone-quan-7 'URL is unknown to Google' (dù 200, canonical đúng, có trong sitemap, link từ trang chủ + 6 trang); /sim-tam-hoa 'Crawled - not indexed' (cào 04/12), /sim-lap-kep (cào 12/11), /sim-hop-tuoi (cào 30/08) vẫn chưa index; /lam-lai-sim-mobifone PASS, 7d 16 imp pos 13.8. Click nước ngoài desktop vẫn bất thường (7d ALL 1.414 imp/362 click vs VN 1.002/22) — không tính. GSC VN 7d 07–13/12: 1.002 imp/22 click pos 9.9 (tuần trước 647/13). Sitemap live 343 URL. Re-check bài ~22/12.
- 16/12/2026 autopilot: KHÔNG sửa code — PHÁT HIỆN rớt impression VN diện rộng từ 12/12: theo ngày 05–11/12 ~134–244 imp/ngày → 12/12 69, 13/12 39, 14/12 32, 15/12 20 (số tạm tính). Theo trang 05–11/12 (7d) → 12–15/12 (4d): /tin-tuc/goi-cuoc-mobifone 160→2 (cụm 5G150/5G120 pos ~8 biến mất từ 12/12), cach-huy-goi 26→1, cach-kiem-tra-tai-khoan 26→0, cach-dang-ky-4g-9199 24→0 (bài này KHÔNG sửa gần đây), / 69→25; /chinh-sach-giao-hang giữ 24→25 (brand). /goi-kc120 về 0 từ 03/12 dù PASS. Kiểm kỹ thuật: 200, canonical đúng, không noindex/x-robots, robots.txt OK, sitemap live 344 URL 0 /sim/*, Inspection PASS (goi-cuoc cào 04/12, cach-huy 04/12, trang chủ 11/12) → không phải lỗi web; nghi biến động thuật toán / ảnh hưởng click nước ngoài bất thường (ALL 13/12 124 imp/73 click). GSC VN 7d 08–14/12: 813 imp/16 click pos 9.6 (tuần trước 818/19). RE-CHECK (hẹn 16/12): /sim-hop-tuoi vẫn 'Crawled - not indexed' (cào 30/08), /diem-giao-dich-mobifone-quan-7 vẫn 'URL is unknown'. Re-check ~19/12: nếu imp chưa hồi → rà nội dung trùng giữa các bài /tin-tuc gói cước + chất lượng; không sửa vội.
- 17/12/2026 autopilot: /doi-esim-mobifone đổi title 'Đổi eSIM MobiFone ở đâu gần đây?' + meta (địa chỉ 43A Đường số 9 Tân Hưng Q7, giờ T2–T7 8–17h) + khối mới 'Làm eSIM MobiFone gần đây ở Quận 7' (Gọi/Zalo 0938.868.868, link bản đồ Q7, ở xa → mobifone.vn 'Tìm kiếm cửa hàng' / 1556) + khối 'Cách chuyển eSIM MobiFone sang máy khác' (giữ eSIM cũ khi chưa có QR mới, CCCD, Wi-Fi, QR dùng 1 lần) + 3 FAQ (ở đâu gần đây / chuyển máy / cần mang gì) — Terra viết, không ghi phí/thời gian. sitemap updated 17/12. Commit 603ef30, live OK (title, 2 khối, 6 FAQ JSON-LD), Indexing API 2 URL (+/diem-giao-dich-mobifone-quan-7 vẫn 'URL is unknown'). Lý do: trang PASS (cào 04/12) nhưng 30d chỉ 8 imp, 0 click: 'làm esim mobifone gần đây' pos 10, 'đổi esim mobifone' pos 27, 'chuyển esim từ máy này sang máy khác' pos 47 — trang cũ không có địa chỉ/bước chuyển máy (cùng khuôn /lam-lai-sim-mobifone 14/12, nay 12 imp/7d). GSC VN 7d 09–15/12: 662 imp/13 click pos 10.1 (tuần trước 966/21); theo ngày 13–16/12 31–53 imp/ngày, chưa hồi. Re-check /doi-esim-mobifone ~28/12; toàn site ~19/12 như hẹn.
- 18/12/2026 autopilot: KHÔNG sửa code — rà nguyên nhân rớt imp từ 12/12 (hẹn 19/12, làm sớm). Kỹ thuật vẫn sạch: /tin-tuc/goi-cuoc-mobifone 200, canonical đúng, không noindex, Googlebot UA thấy đủ nội dung + 'Trả lời nhanh', Inspection PASS (cào 04/12); cach-dang-ky-4g-9199, so-sanh-5g120-5g150, sim-5g-mobifone-goi-nao-re, cach-huy-goi cũng PASS; www/non-www/slash 308 đúng; sitemap 346 URL, 0 /sim/*. goi-cuoc theo ngày: 04–11/12 14–30 imp/ngày pos ~8–11 → 12/12 2 → 13–17/12 0 (mất cả cụm 5G150/5G120) dù không sửa gì sau 06/12. PHÁT HIỆN: GitHub Action blog-bot (.github/workflows/blog-bot.yml, DeepSeek, BOT_AUTO_PUBLISH mặc định true) vẫn TỰ ĐĂNG ~1 bài/ngày, chủ yếu phong thủy/'sim đẹp doanh nghiệp' chung chung (12/2: 16 bài; vd sim-duoi-79-cach-chon, sim-dep-cho-cong-ty-tang-y-tin 'Discovered - not indexed'); 135/155 bài DB 0 imp 90 ngày (sitemap 155/176 /tin-tuc 0 imp) — nghi Google hạ chất lượng toàn site. ĐỀ XUẤT chờ Anh duyệt: chuyển blog-bot sang nháp (published=false) hoặc tắt schedule; sau đó rút bài 0 imp >60 ngày khỏi sitemap (giữ URL 200). RE-CHECK /tin-tuc/cach-kiem-tra-dung-luong-data-mobifone (sửa 11/12): 7d 10–16/12 VN 8 imp/5 click pos 8.9 (trang ra click nhiều nhất tuần) ✅. /sim-tam-hoa (cào 04/12), /sim-lap-kep (12/11), /sim-hop-tuoi (30/08) vẫn 'Crawled - not indexed'; /diem-giao-dich-mobifone-quan-7 'Discovered - not indexed' (trước là 'unknown'). GSC VN 7d 10–16/12: 545 imp/17 click pos 9.2 (tuần trước 1.088/18); 17/12 8 imp (tạm tính). Re-check ~22/12.
- 19/12/2026 autopilot: KHÔNG sửa code — imp VN vẫn rơi, chưa hồi: theo ngày 04–11/12 134–244 imp/ngày → 12–16/12 32–69 → 17/12 22, 18/12 22 (tạm tính). GSC VN 7d 11–17/12: 403 imp/9 click pos 9.3 (tuần trước 1.213/24). /tin-tuc/goi-cuoc-mobifone 7d 16 imp (trước ~160), cụm 5G150 pos ~8 còn nhưng ít imp. Inspection: goi-cuoc, cach-dang-ky-4g-9199, cach-tra-cuu-thue-bao PASS (cào 04/12), trang chủ PASS (cào 16/12) → vẫn không phải lỗi kỹ thuật. RE-CHECK bài TTTB (sửa 12/12, hẹn 19/12): 28d VN 0 imp — chưa có tín hiệu (Google chưa cào lại từ 04/12). blog-bot vẫn tự đăng: 12/12, 13/12, 15/12, 16/12, 17/12 (vd sim-dep-cho-mat-tang-khach-hang 'Discovered - not indexed'). /diem-giao-dich-mobifone-quan-7 vẫn 'Discovered - not indexed'. Chờ Anh duyệt đề xuất 18/12 (blog-bot → nháp/tắt schedule; rút bài 0 imp >60 ngày khỏi sitemap). Không sửa thêm trang để khỏi nhiễu chẩn đoán. Re-check ~22/12.
- 20/12/2026 autopilot: KHÔNG sửa code — imp VN chưa hồi: 12–18/12 22–69 imp/ngày, 19/12 11 (tạm tính). GSC VN 7d 12–18/12: 314 imp/10 click pos 10.0 (7d trước 05–11/12: 1.278/23). Click còn lại chủ yếu brand (chonso.mobifone 53 imp) + /tin-tuc/cach-kiem-tra-dung-luong-data-mobifone 3 click ✅. Inspection: trang chủ PASS (cào 16/12), /tin-tuc/goi-cuoc-mobifone PASS (cào 04/12, Google chưa cào lại), /diem-giao-dich-mobifone-quan-7 vẫn 'Discovered - not indexed'. Sitemap live 347 URL, 0 /sim/*. blog-bot VẪN tự đăng (17/12 sim-dep-cho-mat-tang-khach-hang, 19/12 sim-dep-cho-doanh-nghiep-tang-dau). Vẫn chờ Anh duyệt đề xuất 18/12 (blog-bot → nháp/tắt schedule; rút bài 0 imp >60 ngày khỏi sitemap). Re-check ~22/12.
- 21/12/2026 autopilot: KHÔNG sửa code — imp VN chưa hồi: 19/12 21, 20/12 14 imp (tạm tính). GSC VN 7d 13–19/12: 266 imp/10 click pos 9.9 (7d 06–12/12: 1.207/22). Trang có imp 7d chỉ còn 9 (04–11/12: 23); mất hẳn goi-cuoc (179→0), cach-dang-ky-4g-9199, cach-kiem-tra-tai-khoan, cach-huy-goi (26→0), lam-lai-sim (16→0). Inspection: goi-cuoc / lam-lai-sim / doi-esim vẫn PASS nhưng Google chưa cào lại từ 04/12; /diem-giao-dich-mobifone-quan-7 vẫn 'Discovered - not indexed'. Blog-bot đã DISABLED 19/12 (run cuối 19/12). Việc làm: Indexing API URL_UPDATED 8 URL rớt imp + resubmit sitemap (347 URL, 0 /sim/*). Nhánh feat/camket-dich-vu (khối Cam kết home + sim gợi ý cuối 18 bài, 20/12) CHƯA merge main — không đụng. Re-check 23/12: imp theo ngày + lastCrawlTime goi-cuoc.
- 22/12/2026 autopilot: KHÔNG sửa code — imp VN chưa hồi: 17–21/12 21–45 imp/ngày (19/12 21, 20/12 25, 21/12 21, tạm tính). GSC VN 7d 13–19/12: 266 imp/10 click pos 9.9 (7d 06–12/12: 1.207/22). 14d VN chỉ 20 trang có imp; click còn: cach-kiem-tra-dung-luong-data 5 ✅, trang chủ 3, brand. Inspection: trang chủ PASS (Google cào lại 21/12 sau ping 21/12), goi-cuoc / cach-nap-tien / cach-huy-goi PASS nhưng vẫn cào cuối 04/12; /diem-giao-dich-mobifone-quan-7 quay về 'URL is unknown to Google'. Sitemap live 347 URL, 0 /sim/*. Blog-bot vẫn DISABLED. Nhánh feat/camket-dich-vu vẫn chưa merge — không đụng. Re-check 23/12 như hẹn: lastCrawlTime goi-cuoc + imp theo ngày; nếu đến 28/12 chưa hồi → trình Anh phương án rút bài 0 imp >60 ngày khỏi sitemap.
- 23/12/2026 autopilot: KHÔNG sửa code — re-check đến hạn. ✅ /diem-giao-dich-mobifone-quan-7 lần đầu PASS 'Submitted and indexed' (Google cào 22/12; trước đó 'URL is unknown'/'Discovered'). /tin-tuc/goi-cuoc-mobifone vẫn PASS nhưng cào cuối 04/12 (Google chưa cào lại dù ping 21/12); trang chủ cào 21/12. Imp VN theo ngày chưa hồi: 17–22/12 21–45 imp/ngày (22/12 21, tạm tính). GSC VN 7d 15–21/12: 251 imp/6 click pos 9.9 (7d 08–14/12: 813/16). 7d chỉ còn 6 trang có imp, KHÔNG còn trang /tin-tuc nào; còn lại toàn brand (chonso.mobifone 44, chonso mobifone 16, chonso mobile 12…). Sitemap live 347 URL, 0 /sim/*. Nhánh feat/camket-dich-vu vẫn chưa merge — không đụng. Re-check 28/12: nếu /tin-tuc vẫn 0 imp → trình Anh phương án rút bài 0 imp >60 ngày khỏi sitemap; theo dõi imp /diem-giao-dich-mobifone-quan-7.
- 24/12/2026 autopilot: KHÔNG sửa code — imp VN chưa hồi: 16–22/12 21–54 imp/ngày (23/12 27, tạm tính). GSC VN 7d 16–22/12: 240 imp/6 click pos 8.4 (7d 09–15/12: 662/13). 7d chỉ 7 trang có imp, 0 trang /tin-tuc; trang chủ 72, /chinh-sach-giao-hang 40 (brand + 'mobifone him lam' pos 11.4). /diem-giao-dich-mobifone-quan-7 sau index 22/12 đã có 4 imp 7d (pos 11; 'đại lý mobifone quận 7' pos 13) ✅ bắt đầu. Inspection: goi-cuoc PASS cào cuối 04/12 (chưa cào lại), goi-kc120 PASS cào 24/11, /sim-tam-hoa vẫn 'Crawled - not indexed' (04/12). Indexing API URL_UPDATED 3 URL (goi-cuoc, goi-kc120, diem-giao-dich-q7). Sitemap live 347 URL, 0 /sim/*. Nhánh feat/camket-dich-vu (28 file: home + 18 bài /tin-tuc + TrustBar) vẫn chưa merge — không đụng. Re-check 28/12 như hẹn: nếu /tin-tuc vẫn 0 imp → trình Anh phương án rút bài 0 imp >60 ngày khỏi sitemap.
- 25/12/2026 autopilot: KHÔNG sửa code — imp VN chưa hồi: 17–24/12 21–78 imp/ngày (23/12 78 là ngày cao nhất từ 12/12; 24/12 29, tạm tính). GSC VN 7d 17–23/12: 264 imp/3 click pos 10.5 (7d 10–16/12: 545/17). ✅ /diem-giao-dich-mobifone-quan-7 (index 22/12) 14d 37 imp pos 10.9, riêng 23/12 15 imp + 24/12 7 imp — cụm 'mobifone quận 7' 5 imp pos 11.6, 'địa chỉ mobifone quận 7' 4 pos 10.8, 'cửa hàng mobi quận 7' / 'mobifone him lam quận 7' / 'mobifone q7' pos 8–11, 'mobifone quận 7 nguyễn thị thập' pos 20, 'mobifone huỳnh tấn phát' pos 30 → chưa sửa để không nhiễu tín hiệu ngay sau index. /doi-esim-mobifone được cào lại 23/12 (PASS), 14d 28 imp pos 25 ('làm esim mobifone gần đây' pos 8). /tin-tuc/goi-cuoc-mobifone PASS nhưng vẫn cào cuối 04/12; /sim-tam-hoa vẫn 'Crawled - not indexed' (04/12). 7d 0 trang /tin-tuc có imp trừ 089-la-mang-gi 1. Sitemap live 347 URL, 0 /sim/*. Nhánh feat/camket-dich-vu vẫn chưa merge — không đụng. Re-check 28/12: nếu /tin-tuc vẫn 0 imp → trình Anh phương án rút bài 0 imp >60 ngày khỏi sitemap; nếu Q7 giữ pos ~11 → thêm cụm Nguyễn Thị Thập/Huỳnh Tấn Phát vào trang Q7 (Terra viết).
- 26/12/2026 autopilot: KHÔNG sửa code — imp VN chưa hồi: 17–25/12 21–78 imp/ngày (25/12 37, tạm tính). GSC VN 7d 17–23/12: 264 imp/3 click pos 10.5 (7d 10–16/12: 545/17). /diem-giao-dich-mobifone-quan-7 7d 15 imp pos 11.7; 14d cụm 'mobifone quận 7' 9 imp pos 11.9, 'địa chỉ mobifone quận 7' 5 pos 10.4, 'nguyễn thị thập' pos 20, 'huỳnh tấn phát' pos 30. /tin-tuc 14d: goi-cuoc 16 imp pos 7.7, cach-kiem-tra-dung-luong-data 6 imp/3 click ✅, còn lại ≤4 imp. Inspection: goi-cuoc / lam-lai-sim PASS nhưng cào cuối 04/12; diem-giao-dich-q7 PASS (cào 22/12); /sim-tam-hoa vẫn 'Crawled - not indexed' (04/12). Sitemap live 347 URL, 0 /sim/*. Nhánh feat/camket-dich-vu vẫn chưa merge — không đụng. Re-check 28/12 như hẹn.
- 27/12/2026 autopilot: KHÔNG sửa code (26–27/12 đã có 3 commit main: /sim/* theo audit aadc88b, khối 'Chọn số đẹp MobiFone' giữa 10 bài f7cb68a, xoay số + title/meta trang chủ 57/153 ký tự 0e24c54 — không đè). Việc làm: Indexing API URL_UPDATED 14 URL vừa đổi (trang chủ, /sim-tam-hoa, 12 bài /tin-tuc; tất cả 200, không noindex) để Google cào lại sớm (goi-cuoc vẫn cào cuối 04/12). Imp VN theo ngày nhích lên: 19–21/12 21–31 → 22/12 42, 23/12 78, 24/12 53, 25/12 65, 26/12 32 (tạm tính). GSC VN 7d 19–25/12: 315 imp/4 click pos 10.7 (7d 12–18/12: 314/10). /diem-giao-dich-mobifone-quan-7 7d 34 imp pos 11.6 (14d 'mobifone quận 7' 9 imp pos 11.9, 'địa chỉ mobifone quận 7' 6 pos 10.5, 'nguyễn thị thập' pos 20) — trang thứ 2 có imp sau trang chủ. /sim-tam-hoa vẫn 'Crawled - not indexed' (cào 04/12). Sitemap live 347 URL, 0 /sim/*. Nhánh feat/camket-dich-vu vẫn chưa merge — không đụng. Re-check 28/12 như hẹn (bài /tin-tuc imp + lastCrawlTime goi-cuoc, tác động title trang chủ mới); 03/01 đánh giá khối giữa bài.
- 29/12/2026 autopilot: /diem-giao-dich-mobifone-quan-7 thêm 2 FAQ (Nguyễn Thị Thập/Huỳnh Tấn Phát + Him Lam → 43A Đường số 9, nút Google Maps, giờ T2–T7 8–17h, Zalo 0938.868.868; Terra soát, không ghi khoảng cách/phí) — làm tiếp diff dở của phiên 28/12 trong worktree ap-2812; sitemap updated 29/12. Commit 912b430, live OK (9 Question JSON-LD), Indexing API URL_UPDATED + resubmit sitemap (347 URL, 0 /sim/*). Baseline 14d 15–28/12 trang Q7: 'mobifone quận 7' 11 imp pos 11.8, 'mobifone him lam' 6 pos 7.8, 'địa chỉ mobifone quận 7' 6 pos 10.5, 'nguyễn thị thập' 2 pos 20, 'huỳnh tấn phát' 1 pos 30; trang 7d 21–27/12 110 imp/0 click pos 10 (trang thứ 2 sau trang chủ). GSC VN 7d 21–27/12: 418 imp/6 click pos 10.6 (7d trước 264/7) ↑58% — đang hồi. Bài /tin-tuc hồi lại: cach-huy-goi 2→36, goi-pt90 10→31, goi-kc120 2→11; goi-cuoc vẫn cào cuối 04/12. Không còn cần phương án rút bài khỏi sitemap. Re-check 05/01: pos cụm Q7/Nguyễn Thị Thập/Him Lam + click; 03/01 đánh giá khối giữa bài.
- 30/12/2026 autopilot: /esim-mobifone đổi title 'eSIM MobiFone giá bao nhiêu? Cách đăng ký' + meta + 'Trả lời nhanh' có giá + 3 khối mới: bảng giá (đổi/thay eSIM 25.000đ; hòa mạng mới trả trước / trả sau 100.000đ gồm 25.000đ eSIM + 75.000đ hòa mạng), cách đăng ký (cửa hàng + Q7 43A Đường số 9, T2–T7 8–17h / app My MobiFone 4 bước), kiểm tra máy hỗ trợ eSIM; FAQ 4→6 (giá / làm ở đâu / data 4G-5G / lỡ xóa-mất máy) — Terra viết, fact mobifone.vn/esim xem 30/12. sitemap updated 30/12. Commit c7c9598, live OK (title, bảng giá, 6 Question JSON-LD), Indexing API 2 URL (+/doi-esim-mobifone). Lý do: trang PASS nhưng cào cuối 04/12, 7d 22–28/12 VN 5 imp pos 79 ('esim data mobifone' pos 54, 'mua esim mobifone' pos 79.5) — trang cũ né câu giá ('theo biểu phí hiện hành'), không có cách đăng ký. /doi-esim-mobifone 7d 11 imp pos 31.6 (tuần trước 4). GSC VN 7d 22–28/12: 443 imp/7 click pos 11.3 (7d trước 251/6) ↑76%; /diem-giao-dich-mobifone-quan-7 57 imp pos 10.9 (trang thứ 2). /sim-tam-hoa vẫn 'Crawled - not indexed' (04/12). Sitemap 347 URL, 0 /sim/*. Re-check /esim-mobifone ~08/01; 05/01 Q7 như hẹn.
- 31/12/2026 autopilot: KHÔNG sửa code — 30/12 vừa đổi /esim-mobifone (c7c9598), 29/12 trang Q7 (912b430); sửa tiếp cùng cụm sẽ nhiễu tín hiệu. GSC VN 7d 22–28/12: 443 imp/7 click pos 11.3 (7d 15–21/12: 251/6) ↑76%; theo ngày 27/12 85, 28/12 63, 29/12 69, 30/12 35 (tạm tính). /diem-giao-dich-mobifone-quan-7 7d 57 imp pos 10.9 (tuần trước 0) — 14d 'mobifone quận 7' 12 imp pos 11.9, 'mobifone q7' 6 pos 9.3, 'mobifone him lam' 6 pos 7.8, 'huỳnh tấn phát q7' 3 pos 10.3, 'nguyễn thị thập' 2 pos 20; 'đại lý mobifone quận 7' trang chủ pos 1. /doi-esim-mobifone 11 imp pos 31.6 ('làm esim mobifone gần đây' pos 12, 'làm esim mobifone' pos 50). Inspection: /esim-mobifone PASS nhưng cào cuối 04/12 (chưa cào lại sau ping 30/12); doi-esim PASS 23/12; Q7 PASS 22/12; goi-cuoc PASS cào 04/12; /sim-tam-hoa vẫn 'Crawled - not indexed' (04/12). Sitemap live 347 URL, 0 /sim/*. Nhánh feat/camket-dich-vu, feat/bat-cuc-soi-so, fix/flow-audit-20261214 chưa merge — không đụng. Re-check 05/01 Q7 (pos + click, tác động FAQ đường); 03/01 khối giữa bài; ~08/01 /esim-mobifone (lastCrawl + 'mua esim'/'esim data' pos).
- 01/01/2027 autopilot: KHÔNG sửa code — chưa có re-check đến hạn (03/01 khối giữa bài, 05/01 Q7, ~08/01 /esim-mobifone); cụm Q7/eSIM vừa sửa 29–30/12, sửa tiếp sẽ nhiễu. GSC VN 7d 22–28/12: 443 imp/7 click pos 11.3 (7d 15–21/12: 251/6) ↑76%; theo ngày 27/12 85, 28/12 63, 29/12 69, 30/12 63, 31/12 25 (tạm tính). /diem-giao-dich-mobifone-quan-7 7d 57 imp pos 10.9 ('mobifone q7' 6 pos 9.3, 'mobifone him lam' 6 pos 7.8, 'mobi quận 7' 4 pos 8.8). Inspection: trang chủ cào lại 29/12 ✅; Q7 PASS 22/12; /esim-mobifone + goi-cuoc vẫn cào cuối 04/12 dù đã ping → Indexing API URL_UPDATED lại 2 URL (200). Sitemap live 347 URL, 0 /sim/*. Re-check như hẹn 03/01, 05/01, ~08/01.
- 02/01/2027 autopilot: KHÔNG sửa code — re-check đến hạn 03/01 (khối giữa bài), 05/01 (Q7), ~08/01 (/esim-mobifone); không có trang rớt index. GSC VN 7d 25–31/12: 443 imp/8 click pos 10.9 (7d 18–24/12: 295/4) ↑50%; theo ngày 27/12 85, 28/12 63, 29/12 69, 30/12 63, 31/12 41, 01/01 38 (lễ, tạm tính). 14d: trang chủ 111 imp/2 click pos 18.1, /diem-giao-dich-mobifone-quan-7 77 imp pos 10.8 ('mobifone him lam' 6 pos 7.8, 'mobi quận 7' 5 pos 9, 'mobifone gần đây quận 7' 4 pos 9.8), /doi-esim-mobifone 14 imp ('làm esim mobifone gần đây' 4 pos 12), /esim-mobifone 7 imp pos 68. Inspection: Q7 PASS cào 22/12, /doi-esim PASS cào 23/12; /esim-mobifone + goi-cuoc PASS nhưng vẫn cào cuối 04/12 (đã ping 27/12 + 01/01, không ping thêm). Sitemap live 347 URL, 0 /sim/*. Internal link /esim-mobifone có từ trang chủ, Q7, /doi-esim. Cơ hội kế: nếu 08/01 /esim-mobifone vẫn chưa được cào → thêm link từ bài /tin-tuc có imp.
