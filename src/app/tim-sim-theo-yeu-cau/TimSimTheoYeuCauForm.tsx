"use client";

import { FormEvent, useState } from "react";
import { GADS_CONV_SEND_TO } from "@/lib/gadsTracking";

const zaloHref = "https://zalo.me/0933686666";

export default function TimSimTheoYeuCauForm() {
  const [prefix, setPrefix] = useState("");
  const [pattern, setPattern] = useState("");
  const [budget, setBudget] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (![prefix, pattern, note].some((value) => value.trim())) {
      setError("Anh/chị hãy nhập ít nhất đầu số, dạng số hoặc ghi chú cần tìm.");
      return;
    }
    setError("");
    const params = new URLSearchParams(window.location.search);
    const payload = {
      lead_type: "sim_request",
      prefix: prefix.trim(), pattern: pattern.trim(), budget, note: note.trim(),
      path: window.location.pathname,
      utm_source: params.get("utm_source"), utm_campaign: params.get("utm_campaign"),
    };
    window.gtag?.("event", "generate_lead", payload);
    if (GADS_CONV_SEND_TO) window.gtag?.("event", "conversion", { send_to: GADS_CONV_SEND_TO, lead_type: "sim_request" });
    void fetch("/api/track/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), keepalive: true }).catch(() => {});
    window.open(zaloHref, "_blank", "noopener,noreferrer");
  }

  return <form onSubmit={submit} className="rounded-2xl border border-gold/30 bg-white p-5 shadow-sm md:p-7">
    <h2 className="text-xl font-bold text-primary">Gửi yêu cầu tìm SIM</h2>
    <p className="mt-2 text-sm leading-6 text-body">Mô tả số cần tìm, Chọn Số MobiFone sẽ kiểm tra kho và tư vấn phương án phù hợp qua Zalo.</p>
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium text-foreground">Đầu số mong muốn<input aria-label="Đầu số mong muốn" value={prefix} onChange={(e) => setPrefix(e.target.value)} placeholder="Ví dụ: 090, 093, 07x" className="mt-1.5 w-full rounded-lg border border-border px-3 py-3 text-base" /></label>
      <label className="text-sm font-medium text-foreground">Dạng số / đuôi số<input aria-label="Dạng số / đuôi số" value={pattern} onChange={(e) => setPattern(e.target.value)} placeholder="Ví dụ: 6868, năm sinh, tam hoa" className="mt-1.5 w-full rounded-lg border border-border px-3 py-3 text-base" /></label>
      <label className="text-sm font-medium text-foreground">Ngân sách<select aria-label="Ngân sách" value={budget} onChange={(e) => setBudget(e.target.value)} className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-3 text-base"><option value="">Chưa xác định</option><option>Dưới 1 triệu</option><option>1 - 2 triệu</option><option>2 - 5 triệu</option><option>5 - 10 triệu</option><option>Trên 10 triệu</option></select></label>
      <label className="text-sm font-medium text-foreground">Ghi chú thêm<textarea aria-label="Ghi chú thêm" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nhu cầu dùng cá nhân, kinh doanh, ngày sinh..." className="mt-1.5 min-h-24 w-full rounded-lg border border-border px-3 py-3 text-base" /></label>
    </div>
    {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    <button type="submit" className="mt-5 w-full rounded-xl bg-primary px-5 py-3.5 font-bold text-white hover:bg-primary/90">Gửi yêu cầu qua Zalo</button>
    <p className="mt-3 text-center text-xs leading-5 text-body">Tư vấn miễn phí. Chỉ thu phí khi khách đồng ý phương án và hoàn thành giao dịch.</p>
  </form>;
}
