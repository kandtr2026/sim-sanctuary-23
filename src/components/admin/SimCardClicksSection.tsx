"use client";

import { useEffect, useState } from "react";
import { LayoutGrid, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SimCardClickStats } from "@/lib/simCardClick";

type Data = SimCardClickStats & { missing?: boolean; truncated?: boolean };

const so = (n: number) => n.toLocaleString("vi-VN");

/** "/tin-tuc/cach-nap-tien" → "cach-nap-tien" cho gọn; trang khác giữ nguyên. */
const tenBai = (p: string) => (p.startsWith("/tin-tuc/") ? p.slice("/tin-tuc/".length) : p);

/**
 * "Bấm thẻ số giữa bài" (task 27/12/2026 vòng 2 mục 2) — nằm cạnh
 * ConversionsSection nhưng đọc bảng RIÊNG `sim_card_clicks` qua
 * /api/admin/sim-card-clicks, nên không đụng số liệu Chuyển đổi. Bảng chưa có
 * (migration chưa chạy) hoặc chưa có lượt nào → "Chưa có dữ liệu".
 */
export function SimCardClicksSection({
  token,
  khachThat = true,
  reloadSignal = 0,
}: {
  token?: string;
  khachThat?: boolean;
  reloadSignal?: number;
}) {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!token) return;
    let bo = false;
    setLoading(true);
    setError(null);
    fetch(`/api/admin/sim-card-clicks${khachThat ? "" : "?all=1"}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error || `HTTP ${res.status}`);
        }
        return (await res.json()) as Data;
      })
      .then((d) => { if (!bo) setData(d); })
      .catch((e: unknown) => { if (!bo) setError(e instanceof Error ? e.message : "Lỗi tải dữ liệu"); })
      .finally(() => { if (!bo) setLoading(false); });
    return () => { bo = true; };
  }, [token, khachThat, reloadKey, reloadSignal]);

  const empty = !data || data.missing || data.total28d === 0;

  return (
    <section data-testid="sim-card-clicks-section">
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-4">
        <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
          <LayoutGrid className="h-4 w-4 text-primary" />
          Bấm thẻ số giữa bài
          <span
            className={cn(
              "rounded px-1.5 py-0.5 text-[10px] font-semibold",
              khachThat ? "bg-emerald-500/15 text-emerald-400" : "bg-muted text-muted-foreground",
            )}
          >
            {khachThat ? "Chỉ khách thật" : "Gồm nội bộ/bot"}
          </span>
        </h2>
        <button
          onClick={() => setReloadKey((k) => k + 1)}
          className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Làm mới
        </button>
      </div>

      {loading && token ? (
        <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground shadow-card">
          Đang tải…
        </div>
      ) : error ? (
        <div className="rounded-xl border border-border bg-card p-4 text-sm text-destructive shadow-card">{error}</div>
      ) : empty ? (
        <div className="rounded-xl border border-border bg-card px-6 py-8 text-center text-sm text-muted-foreground shadow-card">
          Chưa có dữ liệu
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <div className="mb-4 flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5">
              7 ngày <span className="font-bold text-foreground">{so(data!.total7d)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5">
              28 ngày <span className="font-bold text-foreground">{so(data!.total28d)}</span>
            </span>
            {data!.truncated ? <span className="text-muted-foreground">(đã cắt bớt)</span> : null}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h3 className="mb-2 text-xs font-semibold text-muted-foreground">Top 10 bài (28 ngày)</h3>
              <ol className="space-y-1 text-sm">
                {data!.topPages.map((p) => (
                  <li key={p.page_path} className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate text-foreground" title={p.page_path}>{tenBai(p.page_path)}</span>
                    <span className="font-semibold tabular-nums text-foreground">{so(p.count)}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-semibold text-muted-foreground">Top 10 số (28 ngày)</h3>
              <ol className="space-y-1 text-sm">
                {data!.topSims.map((s) => (
                  <li key={s.sim_number} className="flex items-center justify-between gap-3">
                    <a href={`/sim/${s.sim_number}`} target="_blank" rel="noreferrer" className="font-mono text-primary hover:underline">
                      {s.sim_number}
                    </a>
                    <span className="font-semibold tabular-nums text-foreground">{so(s.count)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
