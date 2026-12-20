"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { NL_META, phanTichBatCuc, type NangLuong } from "@/lib/batCuc";
import {
  chuanHoaSoSoi,
  linkSimCoNangLuong,
  loaiCuaCap,
  nangLuongBu,
  nhanXetDuoi,
  type KetQuaChuanHoa,
} from "@/lib/batCucSoi";
import { CHIP_LOAI_CLASS } from "@/components/blog/batCucStyles";

/** Đủ 10 (SIM) hoặc 12 (căn cước) số thì soi luôn khi gõ/dán — khỏi bấm nút. */
const DU_SO_TU_SOI = new Set([10, 12]);

const capVidu = (nl: NangLuong) => NL_META[nl].pairs.slice(0, 4).join(", ");

/**
 * Ô soi Bát Cực đầu bài /tin-tuc/bat-cuc-linh-so-la-gi. Tính hoàn toàn trên
 * trình duyệt bằng engine `batCuc.ts` — không gọi API, không gửi số đi đâu.
 * SSR ra sẵn ô nhập (có trong HTML thô); kết quả chỉ hiện sau khi khách nhập.
 */
export default function BatCucSoiSo() {
  const inputId = useId();
  const [value, setValue] = useState("");
  const [ketQua, setKetQua] = useState<KetQuaChuanHoa | null>(null);

  const soi = (raw: string) => setKetQua(chuanHoaSoSoi(raw));

  const onChange = (raw: string) => {
    setValue(raw);
    const r = chuanHoaSoSoi(raw);
    if (!r.loi && DU_SO_TU_SOI.has(r.digits.length)) setKetQua(r);
    else if (ketQua) setKetQua(null);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    soi(value);
  };

  return (
    <section
      aria-label="Soi Bát Cực Linh Số"
      className="rounded-xl border border-gold/40 bg-card p-4 shadow-card md:p-5"
    >
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor={inputId} className="block text-sm font-semibold text-foreground">
          Nhập số SIM hoặc số căn cước
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id={inputId}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="go"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Vd 0933.686.666"
            aria-describedby={`${inputId}-hint`}
            className="min-w-0 flex-1 rounded-lg border border-gold/40 bg-background px-3 py-2.5 text-lg font-semibold tabular-nums tracking-wide text-foreground placeholder:text-muted-foreground/50 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold/50"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-gold px-4 py-2.5 text-sm font-bold text-header-bg transition-colors hover:bg-gold-light"
          >
            <Search className="h-4 w-4" aria-hidden />
            Soi số
          </button>
        </div>
        <p id={`${inputId}-hint`} className="mt-1.5 text-xs text-muted-foreground">
          9–12 chữ số, có dấu chấm hay khoảng trắng đều được. Tính ngay trên máy của Quý khách,
          không gửi số đi đâu.
        </p>
      </form>

      {ketQua?.loi ? (
        <p role="alert" className="mt-3 text-sm text-gold">
          {ketQua.loi}
        </p>
      ) : null}

      {ketQua && !ketQua.loi ? <KetQuaSoi digits={ketQua.digits} loai={ketQua.loai} /> : null}
    </section>
  );
}

function KetQuaSoi({ digits, loai }: { digits: string; loai: KetQuaChuanHoa["loai"] }) {
  const r = phanTichBatCuc(digits);
  const duoi = nhanXetDuoi(digits);
  const laCccd = loai === "cccd";
  const bu = nangLuongBu(digits, { uuTienDuoi: !laCccd, ketQua: r });
  const viTriDuoi = r.pairs.length - duoi.caps.length;
  const soCapDoc = r.pairs.filter((p) => p.nl).length;
  const chuDao = r.chuDao ? NL_META[r.chuDao] : null;
  const hungTrongDay = (["TuyệtMệnh", "NgũQuỷ", "LụcSát", "HọaHại"] as NangLuong[]).filter(
    (nl) => r.counts[nl] > 0,
  );

  return (
    <div className="mt-4 border-t border-border/60 pt-4" aria-live="polite">
      <p className="text-xs text-muted-foreground">
        {laCccd ? "Số căn cước" : "Dãy số"}{" "}
        <span className="font-semibold tabular-nums text-foreground">{digits}</span> → {r.pairs.length} cặp
        chồng lấn
      </p>

      <ol className="mt-2.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6 lg:grid-cols-9">
        {r.pairs.map((p, i) => {
          const l = loaiCuaCap(p.cap);
          const oDuoi = i >= viTriDuoi;
          return (
            <li
              key={i}
              className={`flex flex-col items-center rounded-md border px-1 py-1.5 leading-tight ${CHIP_LOAI_CLASS[l]} ${
                oDuoi ? "ring-1 ring-foreground/40 ring-offset-1 ring-offset-card" : ""
              }`}
            >
              <span className="text-base font-bold tabular-nums">{p.cap}</span>
              <span className="text-[11px]">{p.nl ? NL_META[p.nl].label : "Trung tính"}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        <span>
          <span aria-hidden className="mr-1 inline-block h-2 w-2 rounded-sm bg-gold/60" />
          Cát
        </span>
        <span>
          <span aria-hidden className="mr-1 inline-block h-2 w-2 rounded-sm bg-stone-500/60" />
          Hung
        </span>
        <span>
          <span aria-hidden className="mr-1 inline-block h-2 w-2 rounded-sm border border-border" />
          Trung tính (chứa 0 hoặc 5)
        </span>
        <span>Viền sáng = cặp ở 4 số cuối</span>
      </p>

      <div className="mt-4 space-y-3 text-sm leading-relaxed text-body">
        <p>
          <strong className="text-foreground">Năng lượng chủ đạo: </strong>
          {chuDao ? (
            <>
              <span className={chuDao.loai === "cát" ? "font-semibold text-gold" : "font-semibold text-stone-300"}>
                {chuDao.label}
              </span>{" "}
              ({chuDao.loai}, {r.counts[chuDao.id]}/{soCapDoc} cặp đọc được). {chuDao.moTa}
            </>
          ) : (
            <>không có. Dãy gần như toàn cặp chứa 0 hoặc 5, nên kết quả Bát Cực rất nhạt.</>
          )}
        </p>

        {laCccd ? (
          <p>
            <strong className="text-foreground">Căn cước: </strong>
            {hungTrongDay.length === 0 ? (
              <>không có cặp hung. SIM mới chỉ cần giữ năng lượng cát Quý khách mong muốn.</>
            ) : (
              <>
                có {hungTrongDay.map((nl) => `${NL_META[nl].label} (${r.counts[nl]} cặp)`).join(", ")}. Số căn cước
                không đổi được, nên SIM nên mang năng lượng hoá giải:{" "}
                {hungTrongDay
                  .map((nl) => `${NL_META[NL_META[nl].hoaGiai as NangLuong].label} cho ${NL_META[nl].label}`)
                  .join(", ")}
                .
              </>
            )}
          </p>
        ) : (
          <p>
            <strong className="text-foreground">4 số cuối {digits.slice(-4)}: </strong>
            {duoi.hung.length > 0 ? (
              <>
                có cặp hung{" "}
                {duoi.caps
                  .filter((c) => c.loai === "hung")
                  .map((c) => `${c.cap} (${NL_META[c.nl as NangLuong].label})`)
                  .join(", ")}
                . Đây là phần người khác đọc và nhớ nhiều nhất.{" "}
                {duoi.hung.map((nl) => {
                  const hg = NL_META[nl].hoaGiai as NangLuong;
                  return (
                    <span key={nl}>
                      {NL_META[nl].label} được hoá giải bằng {NL_META[hg].label} ({capVidu(hg)}…).{" "}
                    </span>
                  );
                })}
              </>
            ) : duoi.soCat === duoi.caps.length ? (
              <>
                cả {duoi.caps.length} cặp đều cát (
                {duoi.caps.map((c) => `${c.cap} ${NL_META[c.nl as NangLuong].label}`).join(", ")}). Phần đuôi
                đang rất thuận.
              </>
            ) : (
              <>
                không có cặp hung: {duoi.soCat} cặp cát, {duoi.soTrung} cặp trung tính. Đuôi không gây
                bất lợi theo Bát Cực.
              </>
            )}
          </p>
        )}
      </div>

      <div className="mt-4 rounded-lg border border-gold/30 bg-gold/[0.06] p-3">
        <p className="text-xs text-muted-foreground">
          {bu.hung
            ? `Năng lượng nên bù: ${NL_META[bu.nl].label} — cát hoá giải ${NL_META[bu.hung].label}.`
            : `Năng lượng nên giữ: ${NL_META[bu.nl].label}.`}{" "}
          Kho lọc sẵn số có ít nhất một cặp {NL_META[bu.nl].label} ({capVidu(bu.nl)}…).
        </p>
        <Link
          href={linkSimCoNangLuong(bu.nl)}
          className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-gold px-4 py-2.5 text-center text-sm font-bold text-header-bg transition-colors hover:bg-gold-light sm:w-auto"
        >
          Xem SIM đang còn hàng có {NL_META[bu.nl].label} →
        </Link>
        {loai === "sim" ? (
          <Link
            href={`/sim-phong-thuy?so=${digits}`}
            className="mt-2 block text-xs font-medium text-gold hover:underline sm:ml-3 sm:mt-0 sm:inline"
          >
            Chấm điểm đầy đủ theo ngày sinh →
          </Link>
        ) : null}
      </div>

      <p className="mt-2.5 text-[11px] text-muted-foreground">
        Kết quả theo quan niệm dân gian về Bát Cực Linh Số, dùng để tham khảo khi chọn số.
      </p>
    </div>
  );
}
