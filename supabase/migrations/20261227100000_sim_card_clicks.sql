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
