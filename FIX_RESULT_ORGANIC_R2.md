# FIX RESULT — Chonso vòng 2 (27/12/2026): xoay số giữa bài + đếm riêng bấm thẻ + rút title/meta trang chủ

Nhánh `feat/organic-funnel-r2-20261227` từ origin/main `eb09703`. Chỉ push nhánh này — không push/merge main.
Không chạy migration lên DB thật. Không thêm /sim/* vào sitemap. Không đổi khối chấm điểm /sim/*.
Không thêm chữ mới cho khách ngoài câu trong task (admin "Bấm thẻ số giữa bài" / "Chưa có dữ liệu" là chữ trong task;
nhãn admin nhỏ "7 ngày / 28 ngày / Top 10 bài / Top 10 số" chỉ trong /admin).

## 1. Khối "Chọn số đẹp MobiFone" giữa bài — mỗi bài một bộ số, đổi mỗi giờ
- `src/lib/rotatingSims.ts` (thuần):
  - `pickRotatingSims(pool, seed, n, keyOf?)` — Fisher–Yates có seed (FNV-1a → mulberry32), dừng khi đủ n,
    deterministic, không trùng phần tử, `keyOf` chống trùng khoá (dùng đuôi 3 số), không đổi pool.
  - `articleMidSeed(slug)` = `slug:Math.floor(Date.now()/3_600_000)`.
  - `priceCapForArticle(slug)`: khoá sim / làm lại sim / chuyển mạng / eSIM → 5.000.000đ (xét trước);
    data / 4G / 5G / gói cước / nạp tiền / hủy gói → 2.000.000đ; còn lại không trần.
  - `buildArticleMidPool(all, cap)`: giá > 0 → trần giá (pool < 40 thì bỏ trần) → `diemTongHop(...).diem ≥ 7`
    nếu sau lọc vẫn ≥ 40 số.
- `src/components/blog/ArticleMidSims.tsx`: lấy `getServerSims()` (đã cache), pool cache theo (mảng kho, trần) bằng
  WeakMap, chọn 4 số. Không đọc header/cookie → trang giữ ISR (revalidate 300 / 3600), không chuyển dynamic.
  Giao diện khối (ArticleMidSimsClient) không đổi.
- Ghi chú: `/tin-tuc/[slug]` vốn đã là `ƒ` trong bảng build (không có generateStaticParams, giống main) — ISR theo
  `revalidate = 300` khi có request, không đổi.

## 2. Đếm riêng lượt bấm thẻ số
- Migration `supabase/migrations/20261227100000_sim_card_clicks.sql` — CHỈ TẠO FILE, CHƯA CHẠY (SQL nguyên văn ở cuối).
  Ngoài bảng/RLS/index theo task, thêm view `sim_card_clicks_khach` (cùng luật `is_internal_visit` như
  `conversion_clicks_khach`) để admin lọc nội bộ/bot theo IP. Admin vẫn chạy nếu view chưa có (lùi về bảng gốc).
- `POST /api/track/sim-card` (`src/app/api/track/sim-card/route.ts`): theo mẫu /api/track/click — IP (x-forwarded-for)
  + user-agent do server đọc, validate bằng `buildSimCardClickRow` (số `0\d{9}`, block ∈ {article_mid}, page_path bắt
  đầu "/"), ghi bằng service role, mọi lỗi (kể cả bảng chưa có) → 204, không bao giờ 500.
- Client (`ArticleMidSimsClient.tsx`): bấm thẻ → giữ GA `select_item` + `fetch('/api/track/sim-card', keepalive)` body
  `{sim_number, block:'article_mid', page_path, source, device}`; bỏ qua nếu `isNoiBoDevice()`; throttle 3s/số
  (`shouldSendSimCardClick`). source = nguồn lần vào đầu (như useConversionTracker), device theo mốc 768/1024.
- Admin: `GET /api/admin/sim-card-clicks` (requireAdmin; mặc định khách thật, `?all=1` gồm nội bộ/bot; bảng chưa có →
  `{missing:true}`) + `src/components/admin/SimCardClicksSection.tsx` đặt ngay sau `ConversionsSection` ở tab Traffic,
  dùng chung công tắc "khách thật". Hiện tổng 7/28 ngày, top 10 bài, top 10 số; bảng chưa có/0 lượt → "Chưa có dữ liệu".
  `ConversionsSection` và bảng `conversion_clicks` không đổi.

## 3. Title/meta trang chủ (`src/app/page.tsx`)
| | Trước | Sau |
|---|---|---|
| Title | Chọn số MobiFone online – SIM số đẹp giao 30 phút \| Cửa hàng Q7 (63) | Chọn số MobiFone - SIM số đẹp, giao 30 phút \| Cửa hàng Q7 (**57**) |
| Meta | Đại lý chọn số MobiFone online: … T2–T7: 8:00–17:00 (CN nghỉ). (204) | Đại lý chọn số MobiFone: hơn 49.000 SIM số đẹp, gồm tứ quý, tam hoa, thần tài, năm sinh; giá niêm yết công khai. Cửa hàng Quận 7, giao 30 phút toàn quốc. (**153**) |
| og:description | Kho SIM Mobifone hơn 49.000 số: … 30 phút giao toàn quốc. | (không đổi) |
| Canonical | https://www.chonsomobifone.com/ | (không đổi) |
| H1 | SIM Mobifone số đẹp — 30 phút giao toàn quốc | (không đổi) |
Comment ghi ngày 27/12 + lý do. og:title dùng chung hằng TITLE nên đổi theo (như trước).

## Kiểm tra
- `npx tsc --noEmit`: OK.
- `npx eslint .`: **101 problems (8 errors, 93 warnings) — y hệt main** (file mới: 0 lỗi/cảnh báo).
- `npx vitest run`: **59 file / 704 test pass** (main 55 / 665; thêm `rotatingSims` 22, `simCardClick` 10,
  `simCardClicksSection` 3, `trackSimCardRoute` 4).
- `npm run build`: OK.
- Local: `vercel link --yes --project sim-sanctuary-23 --token $VERCEL_TOKEN` (đúng project, KHÔNG tạo project mới) +
  `vercel env pull` production; bỏ `SUPABASE_SERVICE_ROLE_KEY` khỏi `.env.local` (server không ghi được DB);
  `git checkout .gitignore`. `next start -p 3099`. Playwright 390×844, chặn mọi request không phải GET + `/api/track/*` +
  GA/FB (abort; 50 request bị chặn). Xong: tắt server, xoá `.env.local` + `.vercel/`.

### 10 bài — 4 số mỗi khối (khung giờ lúc đo)
| Trang | Status | Trần | 4 số (giá) | Trùng đuôi 3 | Vượt trần | Tràn ngang | pageerror |
|---|---|---|---|---|---|---|---|
| /tin-tuc/cach-kiem-tra-dung-luong-data-mobifone | 200 | 2tr | 0938866446 (2.000.000) · 0938620622 (1.700.000) · 0938773228 (2.000.000) · 0938724078 (2.000.000) | không | không | không | 0 |
| /tin-tuc/cach-nap-tien-mobifone-nhanh | 200 | 2tr | 0934130602 (1.500.000) · 0902888671 (2.000.000) · 0901878766 (2.000.000) · 0931081446 (900.000) | không | không | không | 0 |
| /tin-tuc/cach-dang-ky-4g-5g-mobifone-tiet-kiem | 200 | 2tr | 0938099398 (2.000.000) · 0931139318 (2.000.000) · 0901114268 (2.000.000) · 0931331446 (1.700.000) | không | không | không | 0 |
| /tin-tuc/cach-huy-goi-cuoc-mobifone | 200 | 2tr | 0902518268 (2.000.000) · 0935217776 (2.000.000) · 0932628788 (2.000.000) · 0909311493 (1.700.000) | không | không | không | 0 |
| /tin-tuc/sim-mobifone-bi-khoa-1-chieu-2-chieu-la-gi | 200 | 5tr | 0932663778 (3.000.000) · 0789878688 (4.400.000) · 0909027886 (2.000.000) · 0903966878 (2.200.000) | không | không | không | 0 |
| /tin-tuc/cach-dang-ky-4g-mobifone-9199 | 200 | 2tr | 0931310828 (2.000.000) · 0938431186 (1.700.000) · 0939572767 (2.000.000) · 0901878727 (1.700.000) | không | không | không | 0 |
| /lam-lai-sim-mobifone | 200 | 5tr | 0931498669 (990.000) · 0938631339 (3.000.000) · 0931137279 (2.000.000) · 0931133934 (4.400.000) | không | không | không | 0 |
| /tin-tuc/chuyen-mang-giu-so-dieu-kien-cac-buoc | 200 | 5tr | 0933140702 (1.500.000) · 0767679868 (2.000.000) · 0931344234 (1.700.000) · 0931164486 (1.700.000) | không | không | không | 0 |
| /tin-tuc/esim-du-lich-hay-chuyen-vung-mobifone | 200 | 5tr | 0934191466 (2.000.000) · 0939554478 (1.700.000) · 0777779682 (4.400.000) · 0938868587 (2.000.000) | không | không | không | 0 |
| /tin-tuc/goi-cuoc-mobifone | 200 | 2tr | 0934030991 (1.500.000) · 0938119194 (900.000) · 0769997768 (2.000.000) · 0931303788 (2.000.000) | không | không | không | 0 |

- **10/10 bài có bộ số khác nhau** (40/40 số khác nhau; yêu cầu ≥ 7/10). Trước: cả 10 bài cùng 0767876686,
  0934141283, 0767688268, 0767676728.
- 40/40 số trả **200** tại `/sim/<số>`. Điểm phong thủy hiện trên thẻ: thấp nhất 7.0, cao nhất 8.6.
- HTML thô (curl) có khối + 4 link `/sim/<số>`.
- Nhiều số đúng 2.000.000đ ở bài data: trần là "≤ 2.000.000đ" và nhiều số phong thủy ≥ 7 nằm đúng mức giá này.

### Bấm thẻ → POST /api/track/sim-card (bắt bằng route rồi abort, không ghi thật)
- Bấm thẻ 2 ở cach-nap-tien → điều hướng tới /sim/0902888671, request:
  `POST application/json {"sim_number":"0902888671","block":"article_mid","page_path":"/tin-tuc/cach-nap-tien-mobifone-nhanh","source":"direct","device":"mobile"}`.
- Throttle (goi-cuoc-mobifone, chặn điều hướng): bấm 2 lần liền cùng số → 1 request; bấm số khác → thêm 1;
  bật máy nội bộ (`csm_noi_bo=1`) rồi bấm số thứ 4 → 0 request.
- `curl POST /api/track/sim-card` vào server local (không có service key, bảng chưa có) → 204.
  Vitest route: bảng chưa có (PGRST205) → 204; client ném lỗi → 204; ghi đúng bảng `sim_card_clicks`.

### Trang chủ (local, sau sửa)
- title: `Chọn số MobiFone - SIM số đẹp, giao 30 phút | Cửa hàng Q7` — **57 ký tự**.
- meta description: `Đại lý chọn số MobiFone: hơn 49.000 SIM số đẹp, gồm tứ quý, tam hoa, thần tài, năm sinh; giá niêm yết công khai. Cửa hàng Quận 7, giao 30 phút toàn quốc.` — **153 ký tự**.
- og:description, canonical, H1 không đổi (xem bảng mục 3).

### Admin
- Local không đăng nhập admin được (/admin/dashboard?tab=traffic → chuyển về /admin, 200, 0 pageerror).
- Test component bằng vitest (`simCardClicksSection.test.tsx`): `missing:true` (bảng chưa tồn tại) → "Chưa có dữ liệu",
  không lỗi; có số liệu → tổng + top bài + top số, gọi `/api/admin/sim-card-clicks?all=1` kèm Bearer token; API lỗi →
  hiện lỗi, không sập. `GET /api/admin/sim-card-clicks` không token → 401.

## SQL migration để Mon chạy (nguyên văn `supabase/migrations/20261227100000_sim_card_clicks.sql`)
```sql
-- Đếm RIÊNG lượt bấm thẻ số ở khối "Chọn số đẹp MobiFone" giữa bài (task
-- 27/12/2026 vòng 2 mục 2). Tách khỏi conversion_clicks: bảng đó chỉ dành cho
-- cú bấm liên hệ Zalo / Gọi / Messenger (số "Chuyển đổi" trong admin) — lượt mở
-- trang số không phải chuyển đổi liên hệ.
--
-- Server ghi qua POST /api/track/sim-card (service role, IP + user-agent do server
-- đặt). Anon được insert (giống conversion_clicks), chỉ admin đọc. Append-only:
-- không có policy UPDATE/DELETE. Idempotent — chạy lại nhiều lần an toàn.

create table if not exists public.sim_card_clicks (
  id bigint primary key generated always as identity,
  sim_number text not null,
  block text not null,       -- 'article_mid'
  page_path text not null,
  source text,
  device text,
  ip text,
  user_agent text,
  clicked_at timestamptz default now()
);

alter table public.sim_card_clicks enable row level security;

drop policy if exists "sim_card_clicks: anon insert" on public.sim_card_clicks;
create policy "sim_card_clicks: anon insert"
  on public.sim_card_clicks for insert
  with check (true);

drop policy if exists "sim_card_clicks: admin read" on public.sim_card_clicks;
create policy "sim_card_clicks: admin read"
  on public.sim_card_clicks for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.is_admin = true
    )
  );

create index if not exists sim_card_clicks_clicked_at_desc_idx
  on public.sim_card_clicks (clicked_at desc);

-- "Khách thật" (bỏ nội bộ + bot) — cùng luật is_internal_visit với
-- conversion_clicks_khach (migration 20260926100000). security_invoker = on →
-- RLS bảng gốc vẫn áp (chỉ admin / service role đọc).
create or replace view public.sim_card_clicks_khach
with (security_invoker = on) as
select c.*
from public.sim_card_clicks c
where not public.is_internal_visit(c.ip, c.user_agent, c.clicked_at);

revoke all on table public.sim_card_clicks_khach from anon, authenticated;
grant select on table public.sim_card_clicks_khach to authenticated, service_role;

notify pgrst, 'reload schema';
```

## Commit
- Code + migration + file này: `0e24c54f010a686f153839a6cb5ca51ffbcaff92` trên `feat/organic-funnel-r2-20261227` (đã merge origin/main `eb09703` trước push — không có commit mới trên main). Không push/merge main.
