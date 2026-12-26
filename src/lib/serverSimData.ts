/**
 * Server-only SIM data fetcher for build-time snapshot (C6).
 *
 * Fetches the live CSV from the Supabase edge function, parses it, normalises
 * SIMs, and caches at the module level so multiple category pages within the
 * same build worker share a single fetch. If the fetch fails (no network, CORS,
 * timeout) the snapshot degrades gracefully to an empty list → the page renders
 * without the featured section, and the client island still works.
 *
 * The CSV parsing logic mirrors useSimData.ts (header normalisation, row
 * parsing, sold/available filtering, `parsePrice`), but is self-contained here
 * so importing it in a server component never pulls in client-side deps
 * (react-query, sonner, localStorage).
 */

import { normalizeSIM, parsePrice, formatSIMNumber, detectSimTags, detectNetwork, PRICE_RANGES } from "@/lib/simUtils";
import type { NormalizedSIM } from "@/lib/simUtils";
import { diemTongHop } from "@/lib/phongThuy";
import { buildProfile, scoreInventory, tinhCanChi, type NguHanh } from "@/lib/simHopTuoi";
import {
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  EDGE_FUNCTIONS_URL,
} from "@/integrations/supabase/config";
import { SIM_CACHE_TAG, SIM_CATALOGUE_REVALIDATE } from "@/lib/cacheTags";
import { readSnapshot, writeSnapshot } from "@/lib/simsSnapshot";

// Cấu hình cache Data Cache của Next cho crawl TOÀN KHO (count + các trang). Tag
// `SIM_CACHE_TAG` để `revalidateTag('sim')` sau mỗi lần `sync-sims` bust sạch,
// SIM đã bán không kịp hiện "còn"; `revalidate` là lưới an toàn theo thời gian.
// KHÔNG áp cho `querySimsFromDb` (truy vấn theo bộ lọc, cardinality cao) — chỗ đó
// đã có CDN cache qua header của /api/sims và không được để phình Data Cache.
const SIM_FETCH_CACHE = {
  revalidate: SIM_CATALOGUE_REVALIDATE,
  tags: [SIM_CACHE_TAG],
};

// ── Module-level cache (có hạn dùng) ────────────────────────────────────────
// Nhiều lần render trong CÙNG một build worker / ISR worker chia sẻ một lần
// fetch — nếu không, build 117 trang sẽ kéo kho SIM 117 lần.
//
// Nhưng cache phải HẾT HẠN. Bản cũ gán `cachedResult` một lần rồi trả mãi: route
// có `revalidate = 300` vẫn render lại đúng hạn, chỉ là render lại trên đúng
// mảng đã đóng băng, nên dữ liệu cũ bằng TUỔI CỦA TIẾN TRÌNH lambda (giá, SIM đã
// bán, facet, JSON-LD Offer) chứ không phải 5 phút như comment ngụ ý.
//
// TTL bám theo `SIM_CATALOGUE_REVALIDATE` (cửa sổ Data Cache của chính kho này)
// để ba tầng cache cùng một nhịp. Cùng khuôn với `simInventorySheet.ts`
// (cachedInventory + cacheTimestamp + CACHE_DURATION).
const CACHE_TTL_MS = SIM_CATALOGUE_REVALIDATE * 1000;
let cachedPromise: Promise<NormalizedSIM[]> | null = null;
let cachedResult: NormalizedSIM[] | null = null;
let cachedAt = 0;

// ── CSV header normalisation (mirrors useSimData.ts) ────────────────────────
const normalizeHeader = (header: string): string => {
  const cleaned = header.trim().toUpperCase().replace(/\s+/g, " ").trim();
  const underscored = header.trim().toUpperCase().replace(/\s+/g, "_").trim();

  if (["SIMID", "SIM ID", "SIM_ID"].includes(cleaned)) return "SIMID";
  if (
    [
      "THUÊ BAO CHUẨN", "THUE BAO CHUAN", "THUÊBAOCHUẨN", "THUEBAOCHUAN",
      "SỐ THUÊ BAO CHUẨN", "SO THUE BAO CHUAN",
    ].includes(cleaned)
  )
    return "RAW";
  if (
    [
      "SỐ THUÊ BAO", "SO THUE BAO", "SỐTHUÊBAO", "SOTHUEBAO",
      "SỐ ĐIỆN THOẠI", "SO DIEN THOAI",
    ].includes(cleaned)
  )
    return "DISPLAY";
  if (
    [
      "GIÁ BÁN", "GIA BAN", "GIÁBAN", "GIABAN", "GIÁ", "GIA",
      "PRICE", "ORIGINAL PRICE", "ORIGINAL_PRICE",
    ].includes(cleaned) ||
    underscored === "ORIGINAL_PRICE"
  )
    return "ORIGINAL_PRICE";
  if (
    [
      "FINAL PRICE", "FINALPRICE", "FINAL_PRICE", "GIÁ CUỐI", "GIA CUOI",
      "GIÁ KHUYẾN MÃI", "GIA KHUYEN MAI",
    ].includes(cleaned) ||
    underscored === "FINAL_PRICE"
  )
    return "FINAL_PRICE";

  if (
    ["TRẠNG THÁI", "TRANG_THAI", "TRANG THAI", "STATUS"].includes(cleaned) ||
    underscored === "TRANG_THAI"
  )
    return "TRANG_THAI";

  return cleaned;
};

// ── CSV parser (mirrors useSimData.ts) ──────────────────────────────────────
const parseCSV = (csvText: string): Record<string, string>[] => {
  const lines = csvText.split("\n").filter((l) => l.trim());
  if (lines.length < 2) return [];

  const headerLine = lines[0].replace(/^\uFEFF/, "");
  const rawHeaders = headerLine
    .split(",")
    .map((h) => h.trim().replace(/^"|"$/g, "").trim());
  const headers = rawHeaders.map(normalizeHeader);

  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values: string[] = [];
    let current = "";
    let inQuotes = false;
    for (const char of lines[i]) {
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        values.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    if (values.length >= 2) {
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => {
        row[h] = values[idx] || "";
      });
      rows.push(row);
    }
  }
  return rows;
};

// ── Fetch + parse + normalise ───────────────────────────────────────────────
// IMPORTANT (Next 16): do NOT pass an AbortController/AbortSignal to this fetch.
// Per node_modules/next/dist/docs/01-app/03-api-reference/04-functions/fetch.md
// ("## Memoization"), a `signal` opts the request OUT of Next's fetch
// memoization/cache. Combined with the (previous) lack of a `cache`/`revalidate`
// option, that made every category route render dynamically (ƒ / SSR) on each
// request and burn crawl budget. We now cache the CSV with `next.revalidate`
// (see caching-without-cache-components.md → "Time-based revalidation") so the
// route can be statically prerendered + ISR, and enforce the fail-fast timeout
// with Promise.race — which never touches the fetch, keeping it cacheable.
const FETCH_TIMEOUT_MS = 15_000;

const fetchCsv = async (): Promise<string> => {
  const url = `${EDGE_FUNCTIONS_URL}/fetch-sim-data`;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`fetch-sim-data: timeout after ${FETCH_TIMEOUT_MS}ms`)),
      FETCH_TIMEOUT_MS,
    );
  });

  try {
    const res = await Promise.race([
      fetch(url, {
        method: "GET",
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        },
        // Cache the CSV for 300s (matches /api/sims `revalidate = 300`) → the
        // consuming routes become statically prerendered + ISR instead of SSR.
        // Gắn tag `sim` để `revalidateTag` sau mỗi lần đồng bộ kho bust luôn cả
        // nhánh fallback CSV (không chỉ nhánh Supabase).
        next: SIM_FETCH_CACHE,
      }),
      timeout,
    ]);
    if (!res.ok) throw new Error(`fetch-sim-data: HTTP ${res.status}`);
    return await res.text();
  } finally {
    if (timer) clearTimeout(timer);
  }
};

const parseAndNormalize = (csvText: string): NormalizedSIM[] => {
  const rows = parseCSV(csvText);
  const sims: NormalizedSIM[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];

    // Filter sold / reserved / hidden
    const trangThai = (
      row["TRANG_THAI"] || ""
    ).trim().toLowerCase();
    if (
      trangThai === "sold" ||
      trangThai === "reserved" ||
      trangThai === "ẩn"
    )
      continue;

    const sheetSimId = row["SIMID"] || "";
    const rawNumber = row["RAW"] || row["DISPLAY"] || "";
    const displayNumber = row["DISPLAY"] || row["RAW"] || rawNumber;
    const originalPriceStr = row["ORIGINAL_PRICE"] || "0";
    const finalPriceStr = row["FINAL_PRICE"] || "";

    const rawDigits = rawNumber.replace(/\D/g, "");
    if (rawDigits.length < 9) continue;

    // `parsePrice` là hàm nghiêm ngặt dùng chung (simUtils): ô giá không phải số
    // nguyên có dấu ngăn nghìn → 0, KHÔNG "vét chữ số" thành một con số khác.
    const originalPrice = parsePrice(originalPriceStr);
    const finalPriceRaw = parsePrice(finalPriceStr);
    const finalPrice = finalPriceRaw > 0 ? finalPriceRaw : undefined;

    // Thiếu giá thì để 0 chảy xuống `formatPrice()` → "Liên hệ". Trước đây chỗ
    // này gọi `estimatePriceByTags()` — giá random theo tag, F5 ra số khác.
    const effectivePrice = finalPrice ?? originalPrice;
    const simId = sheetSimId.trim() || `sim-${i}`;
    const sim = normalizeSIM(rawNumber, displayNumber, effectivePrice, simId);
    // Cùng luật với nhánh DB: chỉ mang giá gốc sang khi thật sự cao hơn giá bán.
    if (originalPrice > 0 && effectivePrice > 0 && originalPrice > effectivePrice) {
      sim.originalPrice = originalPrice;
    }
    sims.push(sim);
  }

  return sims;
};

// ── Public API ──────────────────────────────────────────────────────────────

// ── Supabase source: đọc kho SIM từ bảng `sims` (đồng bộ bởi sync-sims) ──────
// Ưu tiên hơn CSV: không tải 5.5MB mỗi lần build/request. Chỉ đọc status khác
// 'sold'/'reserved'/'ẩn' (đã lọc sẵn ở sync). Cần 1 + N request phân trang.
const SUPABASE_REST = `${SUPABASE_URL}/rest/v1`;
// Kích thước trang MONG MUỐN. Trần thật do PostgREST quyết ("Max rows" trong
// Settings → API): project này đang đặt 200, nên `limit=1000` vẫn chỉ trả 200
// hàng — và trả `200 OK`, không lỗi gì. Vì vậy `fetchSimsFromDb` KHÔNG được coi
// hằng số này là kích thước trang thật; xem chú thích ở đó.
const SUPABASE_SIMS_PAGE = 1000;

// Không kéo cột `tags`: web tự suy tag từ số (xem simsDbRowToNormalized) — bớt
// egress cho mỗi lượt crawl kho, project đang sát quota.
const SIMS_SELECT = 'id,raw_digits,display_number,original_price,final_price,effective_price,network,beauty_score,is_vip';

/**
 * Điều kiện "được phép bán" khi đọc bảng `sims`.
 *
 * Trước đây cả ba chỗ đọc DB đều dùng `status=neq.sold`, nhưng `sync-sims` ghi
 * bốn giá trị: available | sold | reserved | ẩn (xem sync-sims/index.ts:189).
 * `neq.sold` vì thế vẫn cho SIM `reserved` và `ẩn` lên lưới, lên schema và đặt
 * mua được — 302 hàng `ẩn` là số shop đã cố ý ẩn. Nhánh CSV cũ
 * (`parseAndNormalize`) loại đủ cả ba, nên đây là chỗ nhánh DB đi lệch.
 *
 * Chốt theo hướng fail-closed: chỉ `available` mới bán. Thêm một giá trị status
 * mới trong tương lai sẽ bị loại theo mặc định thay vì âm thầm bán ra.
 */
const SELLABLE_STATUS = 'status=eq.available';

export interface SimsDbRow {
  id: string;
  raw_digits: string;
  display_number: string;
  original_price: number;
  final_price: number | null;
  effective_price: number;
  network: string | null;
  beauty_score: number;
  is_vip: boolean;
}

const simsDbRowToNormalized = (r: SimsDbRow): NormalizedSIM => {
  const rawDigits = r.raw_digits;
  // Tag LUÔN suy lại từ số bằng detector dùng chung, KHÔNG đọc cột `sims.tags`.
  // Tag là hàm thuần của số: cột DB chỉ là bản chụp của luật ở lần sync gần nhất
  // (từng rỗng toàn bảng, từng còn 'Ông địa' sau khi A Khoa bỏ 14/09). Tin cột đó
  // thì mỗi lần đổi luật web lại lệch DB tới lượt sync kế tiếp. Chi phí: vài ms
  // cho cả kho, và snapshot đã cache.
  const tags = detectSimTags(rawDigits);
  const price = r.effective_price || r.final_price || r.original_price || 0;
  // Chỉ mang `original_price` sang khi nó THẬT SỰ cao hơn giá bán — tức đang giảm
  // giá thật. Bằng nhau (hiện là 100% kho: 51.636 dòng có Final_Price = GIÁ BÁN)
  // thì để undefined, nhờ vậy thẻ SIM không bao giờ vẽ giá gạch ngang trùng giá
  // bán hay badge "Giảm 0đ".
  const originalPrice =
    r.original_price > 0 && price > 0 && r.original_price > price ? r.original_price : undefined;
  return {
    id: r.id,
    rawDigits,
    displayNumber: r.display_number || rawDigits,
    formattedNumber: formatSIMNumber(rawDigits),
    price,
    originalPrice,
    prefix3: rawDigits.slice(0, 3),
    prefix4: rawDigits.slice(0, 4),
    last2: rawDigits.slice(-2),
    last3: rawDigits.slice(-3),
    last4: rawDigits.slice(-4),
    last5: rawDigits.slice(-5),
    last6: rawDigits.slice(-6),
    digitCounts: rawDigits.split('').map(Number).reduce((acc, d) => { acc[d]++; return acc; }, [0,0,0,0,0,0,0,0,0,0]),
    sumDigits: rawDigits.split('').reduce((s, d) => s + Number(d), 0),
    tags,
    isVIP: r.is_vip,
    network: (r.network || detectNetwork(rawDigits)) as NormalizedSIM['network'],
    beautyScore: r.beauty_score,
  };
};

const fetchWithTimeout = (url: string, opts: RequestInit, ms: number): Promise<Response> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`fetch timeout after ${ms}ms`)), ms);
  });
  return Promise.race([fetch(url, opts), timeout]).finally(() => { if (timer) clearTimeout(timer); }) as Promise<Response>;
};

/**
 * URL một trang của bảng `sims`.
 *
 * `order=id.asc` là BẮT BUỘC, không phải để cho đẹp: PostgREST không đảm bảo thứ
 * tự khi thiếu `ORDER BY`, nên `limit/offset` trên một tập không sắp xếp có thể
 * trả trùng hàng ở trang này và bỏ sót hàng ở trang kia — càng dễ xảy ra khi các
 * trang chạy song song. `id` là khoá chính (text, duy nhất) nên đủ làm mốc.
 */
const simsPageUrl = (limit: number, offset: number): string =>
  `${SUPABASE_REST}/sims?select=${SIMS_SELECT}&${SELLABLE_STATUS}&order=id.asc&limit=${limit}&offset=${offset}`;

/**
 * Đọc toàn kho từ bảng `sims`, phân trang theo kích thước trang **thật sự nhận
 * được** chứ không phải kích thước mình xin.
 *
 * Bản cũ tin `SUPABASE_SIMS_PAGE = 1000` rồi nhảy `offset += 1000`. Nhưng project
 * Supabase này đặt "Max rows" = 200, nên mỗi request `limit=1000` chỉ trả về 200
 * hàng — với status `200 OK`, không một lỗi nào. Kết quả: lấy hàng 0–199, rồi
 * 1000–1199, rồi 2000–2199… tức **bỏ sót 800 hàng mỗi block**. Verify live
 * 09/09/2026: 49 trang × 200 = **9.800 trên tổng 48.964 SIM**. Hệ quả là cột đếm
 * theo giá/tag sai ~5 lần, `/sim/[digits]` trả 404 cho ~80% số đang bán, và
 * sitemap thiếu URL — suốt thời gian đó không có lấy một dòng log.
 *
 * Nay trang đầu kiêm luôn việc đếm (`Prefer: count=exact`), rồi kích thước trang
 * được suy ra từ SỐ HÀNG THỰC NHẬN. Cách này tự đúng dù trần là 200, 1000 hay
 * 5000 — nâng trần trên dashboard chỉ làm nó nhanh hơn, không phải sửa code.
 */
export const fetchSimsRowsFromDb = async (
  opts: { fresh?: boolean } = {},
): Promise<SimsDbRow[] | null> => {
  // `fresh`: đọc thẳng DB, không qua Data Cache — dùng khi DỰNG snapshot (cron
  // vừa đồng bộ xong, cần đúng dữ liệu hiện tại chứ không phải bản đã cache).
  const cacheOpt = opts.fresh ? ({ cache: 'no-store' } as const) : { next: SIM_FETCH_CACHE };
  try {
    const authHeaders = {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
    };

    // Trang đầu vừa lấy dữ liệu vừa lấy `count` — bản cũ tốn thêm một round-trip
    // `limit=0` chỉ để đếm.
    const firstRes = await fetchWithTimeout(
      simsPageUrl(SUPABASE_SIMS_PAGE, 0),
      { headers: { ...authHeaders, Prefer: 'count=exact' }, ...cacheOpt },
      FETCH_TIMEOUT_MS,
    );
    if (!firstRes.ok) return null;

    const cr = firstRes.headers.get('content-range') || '';
    const totalMatch = cr.match(/\/(\d+)$/);
    if (!totalMatch) return null;
    const total = Number(totalMatch[1]);
    if (!Number.isFinite(total) || total <= 0) return null;

    const firstRows = (await firstRes.json()) as SimsDbRow[];
    // Kích thước trang THẬT = số hàng server chịu trả, không phải số mình xin.
    const effectivePage = Math.min(firstRows.length, SUPABASE_SIMS_PAGE);
    if (effectivePage <= 0) return null;

    const pageCount = Math.ceil(total / effectivePage);
    const restCount = Math.max(0, pageCount - 1);

    // ── Các trang còn lại, chạy song song có giới hạn (12 luồng) ──
    // Tuần tự thì 245 request nối tiếp là vài chục giây; song song không giới hạn
    // thì bắn cả 245 request cùng lúc vào PostgREST.
    const rest: (SimsDbRow[] | null)[] = new Array(restCount).fill(null);
    let next = 1;
    const workers = Array.from({ length: Math.min(12, restCount) }, async () => {
      while (next < pageCount) {
        const pageIdx = next++;
        const res = await fetchWithTimeout(
          simsPageUrl(effectivePage, pageIdx * effectivePage),
          { headers: authHeaders, ...cacheOpt },
          FETCH_TIMEOUT_MS,
        );
        if (!res.ok) {
          rest[pageIdx - 1] = null;
          continue;
        }
        rest[pageIdx - 1] = (await res.json()) as SimsDbRow[];
      }
    });
    await Promise.all(workers);

    const sims: SimsDbRow[] = [...firstRows];
    for (const rows of rest) {
      if (!rows) return null;
      for (const r of rows) sims.push(r);
    }

    // Thiếu hàng thì PHẢI để lại dấu vết. Chính vì im lặng mà bug 9.800/48.964
    // sống được lâu: mọi response đều 200, mảng ngắn đi mà không ai hay.
    if (sims.length < total) {
      console.warn(
        `[serverSimData] chỉ nạp ${sims.length}/${total} SIM — kiểm tra trần max-rows của PostgREST`,
      );
    }

    return sims;
  } catch (e) {
    console.warn('[serverSimData] Supabase read failed, falling back to CSV:', e);
    return null;
  }
};

/**
 * Mốc HOÀN TẤT của lượt `sync-sims` gần nhất có ghi dữ liệu (`sims_sync_state.
 * synced_at` — job chỉ ghi SAU khi upsert + gỡ + đánh dấu sold xong).
 *
 * VÌ SAO: snapshot chỉ được dựng lại ở cron 6 giờ/lần, nhưng sync còn chạy ngoài
 * cron (nạp bảng số tháng mới: `scripts/bang-so/import.mjs --sync`). 16/10/2026
 * sau lượt nạp, trang chủ vẫn báo "Còn 52.268 SIM" trong khi kho đã 73.892 — vì
 * snapshot cũ còn trong hạn 18 giờ. So với mốc hoàn tất (không so `updated_at`
 * từng hàng) để không bao giờ dựng snapshot từ dữ liệu sync đang ghi dở.
 *
 * Bảng chỉ service role đọc được (RLS) → dùng khoá server-side; thiếu khoá (dev)
 * hay lỗi bất kỳ → null = không soát, giữ hành vi cũ.
 */
const fetchLastSyncAt = async (): Promise<number | null> => {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  try {
    const res = await fetchWithTimeout(
      `${SUPABASE_REST}/sims_sync_state?select=synced_at&order=synced_at.desc&limit=1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store' },
      5_000,
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as { synced_at: string }[];
    const t = rows[0] ? Date.parse(rows[0].synced_at) : NaN;
    return Number.isFinite(t) ? t : null;
  } catch {
    return null;
  }
};

/** Crawl toàn kho từ PostgREST rồi chuẩn hoá — đường dự phòng của snapshot. */
const fetchSimsFromDb = async (): Promise<NormalizedSIM[] | null> => {
  const rows = await fetchSimsRowsFromDb();
  return rows ? rows.map(simsDbRowToNormalized) : null;
};

export interface DbQueryCriteria {
  search?: string;
  prefixes?: string[];
  suffixes?: string[];
  networks?: string[];
  priceRanges?: number[];
  customPriceMin?: number | null;
  customPriceMax?: number | null;
  vipFilter?: 'all' | 'only' | 'hide';
  sortBy?: string;
  mobifoneFirst?: boolean;
}

/**
 * Query Supabase/PostgREST directly with filter criteria (NOT the full crawl).
 * Uses `like`, `eq`, `in`, `gte`/`lte` operators so PostgREST returns only
 * matching rows — single request, ~100-300ms even on cold start.
 *
 * Returns null when criteria can't be pushed (quyType, birthDateOnly, tags)
 * — the caller falls back to in-memory filterSims(getServerSims()).
 */
export async function querySimsFromDb(
  criteria: DbQueryCriteria,
  limit: number,
  offset: number,
): Promise<{ items: NormalizedSIM[]; total: number } | null> {
  const authHeaders = {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
  };

  const and: string[] = [];
  and.push('effective_price=gt.0');

  // ── Search (RULE A/B/C) ───────────────────────────────────────────────
  const search = (criteria.search ?? '').trim().replace(/[^0-9*]/g, '');
  const digitsOnly = search.replace(/\*/g, '');

  if (search.length > 0 && digitsOnly.length > 0) {
    if (digitsOnly.length === 10 && !search.includes('*')) {
      and.push(`raw_digits=eq.${digitsOnly}`);
    } else if (search.includes('*')) {
      // '*' là wildcard của PostgREST LIKE (thay cho '%'), NEO HAI ĐẦU như SQL
      // LIKE. Giữ nguyên thứ tự mọi cụm số và mọi vị trí sao nên xử lý ĐÚNG cả
      // pattern nhiều sao như `07*555*` (đầu 07, có 555 ở giữa, đuôi bất kỳ) —
      // bản cũ chỉ lấy cụm đầu "07" rồi bỏ luôn "555", trả về mọi số 07xx. Gộp
      // sao liền nhau để không sinh `**`; `search` đã lọc còn [0-9*] nên an toàn
      // với logic tree của PostgREST.
      and.push(`raw_digits=like.${search.replace(/\*{2,}/g, '*')}`);
    } else {
      and.push(`raw_digits=like.*${digitsOnly}*`);
    }
  }

  // ── Prefixes / Suffixes ───────────────────────────────────────────────
  // Trong `or=(...)` PostgREST đòi cú pháp DẤU CHẤM (`col.op.value`). Bản cũ
  // sinh `or=(raw_digits=like.090*,raw_digits=like.093*)` → 400 PGRST100
  // "failed to parse logic tree" (đã xác minh live), `querySimsFromDb` trả null
  // và cả nhánh rơi về lọc in-memory quét 49k hàng. Kết quả vẫn đúng nên không
  // ai thấy, chỉ đắt. Cùng khuôn với khối "Price ranges" bên dưới.
  //
  // Chỉ nhận giá trị TOÀN chữ số: `prefixes`/`suffixes` đến thẳng từ query string
  // (`/api/sims` → splitParam, không lọc), nên một giá trị chứa `,` hay `)` sẽ
  // ghép thêm mệnh đề vào chính logic tree của PostgREST.
  //
  // Loại (chứ không "gột" chữ số) để khớp ĐÚNG nhánh lọc in-memory: ở đó
  // `prefixes.some(p => digits.startsWith(p))` — một giá trị như "0-90" không bao
  // giờ khớp, tức không góp gì vào phép OR. Nếu gột thành "090" thì cùng một URL
  // sẽ trả hai tập kết quả khác nhau tuỳ hôm đó đi nhánh DB hay nhánh fallback.
  const digitGroups = (values: string[] | undefined): string[] =>
    (values ?? []).map((v) => String(v)).filter((v) => /^\d+$/.test(v));

  // Bỏ thành viên không hợp lệ khỏi tập OR là đúng (nó không khớp gì). Nhưng nếu
  // bỏ hết mà vẫn còn yêu cầu lọc thì tập OR rỗng ⇒ không khớp gì — phải trả 0
  // hàng, KHÔNG được bỏ mệnh đề (bỏ đi là âm thầm nới bộ lọc thành "lấy tất cả").
  const prefixes = digitGroups(criteria.prefixes);
  const suffixes = digitGroups(criteria.suffixes);
  if (
    (criteria.prefixes?.length && prefixes.length === 0) ||
    (criteria.suffixes?.length && suffixes.length === 0)
  ) {
    return { items: [], total: 0 };
  }

  if (prefixes.length === 1) {
    and.push(`raw_digits=like.${prefixes[0]}*`);
  } else if (prefixes.length > 1) {
    and.push(`or=(${prefixes.map((p) => `raw_digits.like.${p}*`).join(',')})`);
  }

  if (suffixes.length === 1) {
    and.push(`raw_digits=like.*${suffixes[0]}`);
  } else if (suffixes.length > 1) {
    and.push(`or=(${suffixes.map((s) => `raw_digits.like.*${s}`).join(',')})`);
  }

  // ── Networks ──────────────────────────────────────────────────────────
  if (criteria.networks?.length) {
    if (criteria.networks.length === 1) {
      and.push(`network=eq.${criteria.networks[0]}`);
    } else {
      and.push(`network=in.(${criteria.networks.join(',')})`);
    }
  }

  // ── Price ranges ──────────────────────────────────────────────────────
  // MỘT nguồn biên giá duy nhất: `PRICE_RANGES` trong simUtils (cùng bảng mà
  // chip lọc/facet count dùng). Trước đây file này giữ bản copy 8 bậc lệch
  // (bậc 7 kéo tới 999.999.999) nên số > 500 triệu lọt vào nhãn "200 - 500
  // triệu" và bậc "Trên 500 triệu" (index 8) không tồn tại → sinh `or=()` →
  // PostgREST 400 → rơi âm thầm về lọc in-memory 49k hàng.
  // Bậc cuối có `max: Infinity` → chỉ được phép sinh điều kiện `gte`.
  if (criteria.priceRanges?.length) {
    // Bỏ index lạ (ngoài bảng) thay vì tạo mệnh đề rỗng.
    const ranges = criteria.priceRanges
      .map((idx) => PRICE_RANGES[idx])
      .filter((r): r is (typeof PRICE_RANGES)[number] => Boolean(r));

    if (ranges.length === 1) {
      // Một bậc → đẩy thành các AND term riêng
      const r = ranges[0];
      and.push(`effective_price=gte.${r.min}`);
      if (Number.isFinite(r.max)) and.push(`effective_price=lte.${r.max}`);
    } else if (ranges.length > 1) {
      // Trong `or=(...)` PostgREST đòi cú pháp DẤU CHẤM (`col.op.value`); dùng
      // `col=op.value` ở đây sẽ bị PGRST100 "failed to parse logic tree".
      const terms = ranges.map((r) =>
        Number.isFinite(r.max)
          ? `and(effective_price.gte.${r.min},effective_price.lte.${r.max})`
          : `effective_price.gte.${r.min}`,
      );
      and.push(`or=(${terms.join(',')})`);
    }
    // ranges.length === 0 (toàn index lạ) → không thêm mệnh đề nào
  }

  if (criteria.customPriceMin != null) and.push(`effective_price=gte.${criteria.customPriceMin}`);
  if (criteria.customPriceMax != null) and.push(`effective_price=lte.${criteria.customPriceMax}`);

  // ── VIP filter ──────────────────────────────────────────────────────────
  if (criteria.vipFilter === 'only') {
    and.push('is_vip=is.true');
  } else if (criteria.vipFilter === 'hide') {
    and.push('is_vip=is.false');
  }

  // ── Build query ────────────────────────────────────────────────────────
  const params = new URLSearchParams();
  params.set('select', SIMS_SELECT);

  // status != sold (sync marks sold sims)
  and.push(SELLABLE_STATUS);

  // The AND clauses appear as simple query params (PostgREST conjoints them)
  for (const clause of and) {
    const eqIdx = clause.indexOf('=');
    if (eqIdx === -1) continue;
    const key = clause.slice(0, eqIdx);
    const val = clause.slice(eqIdx + 1);
    params.append(key, val);
  }

  // ── Sort ────────────────────────────────────────────────────────────────
  const s = criteria.sortBy;
  if (s === 'price_asc') params.set('order', 'effective_price.asc');
  else if (s === 'price_desc') params.set('order', 'effective_price.desc');
  else if (s === 'beauty') params.set('order', 'beauty_score.desc');
  else if (s === 'suffix_beauty') params.set('order', 'last4.asc,beauty_score.desc');
  else params.set('order', 'effective_price.asc,beauty_score.desc');

  params.set('limit', String(limit));
  params.set('offset', String(offset));

  const url = `${SUPABASE_REST}/sims?${params.toString()}`;

  try {
    const res = await fetchWithTimeout(url, {
      headers: { ...authHeaders, Prefer: 'count=exact', Range: `${offset}-${offset + limit - 1}` },
    }, FETCH_TIMEOUT_MS);
    if (!res.ok) return null;

    const rows = (await res.json()) as SimsDbRow[];
    const cr = res.headers.get('content-range') || '';
    const totalMatch = cr.match(/\/(\d+)$/);
    const total = totalMatch ? Number(totalMatch[1]) : rows.length;

    const items = rows.map(simsDbRowToNormalized);
    return { items, total };
  } catch (e) {
    console.warn('[serverSimData] querySimsFromDb failed:', e);
    return null;
  }
}

/**
 * Fetch the full SIM catalogue on the server (build or request time).
 * Cached at the module level for `CACHE_TTL_MS` (300s — khớp `revalidate = 300`
 * của các route tiêu thụ) nên nhiều trang trong cùng một build/ISR worker chia
 * sẻ một lần fetch, mà dữ liệu vẫn tươi lại sau 5 phút thay vì đóng băng theo
 * tuổi tiến trình. Returns [] on failure (never throws).
 *
 * Ưu tiên đọc từ Supabase (bảng `sims` — đồng bộ hàng ngày bởi sync-sims, không
 * tải 5.5MB CSV). Nếu Supabase chưa có dữ liệu/lỗi → fallback về CSV như cũ.
 */
export const getServerSims = async (): Promise<NormalizedSIM[]> => {
  // Hết hạn thì coi như chưa có cache và fetch lại.
  if (cachedResult && Date.now() - cachedAt < CACHE_TTL_MS) return cachedResult;
  // Đang có một lần fetch dở dang → chờ chung, không bắn thêm request.
  if (cachedPromise) return cachedPromise;

  const store = (sims: NormalizedSIM[]): NormalizedSIM[] => {
    cachedResult = sims;
    cachedAt = Date.now();
    return sims;
  };

  cachedPromise = (async () => {
    // 1) Thử Supabase trước — nhẹ, nhanh, luôn tươi theo sync
    // Đo thời gian để phân biệt Data Cache HIT (vài trăm ms) với MISS (82 request
    // thật tới PostgREST, hàng giây): giúp đối chiếu log Vercel với số lần crawl
    // thấy trong log Supabase (13/10/2026: ~172 lần/ngày dù đã có Data Cache).
    const t0 = Date.now();
    // 0) Snapshot đã dựng sẵn sau mỗi lần đồng bộ (1 file, không đụng PostgREST).
    //    Không có / quá cũ / hỏng → null → rơi về crawl như cũ.
    const snap = await readSnapshot();
    if (snap && snap.rows.length > 0) {
      const lastSyncAt = await fetchLastSyncAt();
      if (lastSyncAt === null || lastSyncAt <= snap.generatedAt) {
        console.log(
          `[serverSimData] loaded ${snap.rows.length} SIMs from snapshot in ${Date.now() - t0}ms`,
        );
        return store(snap.rows.map(simsDbRowToNormalized));
      }
      // Có lượt sync xong SAU khi dựng snapshot (vd. nạp bảng số ngoài cron) →
      // đọc DB tươi (bỏ qua Data Cache) và dựng lại snapshot luôn, để các lượt
      // đọc sau — ở mọi instance — dùng bản mới thay vì cùng crawl lại.
      console.log(
        `[serverSimData] snapshot ${new Date(snap.generatedAt).toISOString()} cũ hơn lượt sync ${new Date(lastSyncAt).toISOString()} → crawl DB + dựng lại snapshot`,
      );
      const fresh = await fetchSimsRowsFromDb({ fresh: true });
      if (fresh && fresh.length > 0) {
        try {
          const w = await writeSnapshot(fresh);
          console.log(`[serverSimData] dựng lại snapshot: ${w.rows} SIM, ${w.bytes} bytes`);
        } catch (e) {
          console.warn('[serverSimData] dựng lại snapshot lỗi (vẫn dùng dữ liệu DB vừa đọc):', e);
        }
        return store(fresh.map(simsDbRowToNormalized));
      }
      // Crawl hỏng → snapshot cũ vẫn hơn CSV Google Sheet (nguồn đã bỏ).
      return store(snap.rows.map(simsDbRowToNormalized));
    }
    const fromDb = await fetchSimsFromDb();
    if (fromDb && fromDb.length > 0) {
      console.log(
        `[serverSimData] loaded ${fromDb.length} SIMs from Supabase in ${Date.now() - t0}ms`,
      );
      return store(fromDb);
    }
    // 2) Fallback: CSV qua edge function
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const csv = await fetchCsv();
        return store(parseAndNormalize(csv));
      } catch (e) {
        console.warn(`[serverSimData] fetch failed (attempt ${attempt + 1}):`, e);
      }
    }
    // Thất bại: KHÔNG cache mảng rỗng — lần gọi sau phải thử lại ngay.
    return [];
  })();

  try {
    return await cachedPromise;
  } finally {
    cachedPromise = null;
  }
};

/**
 * Filter criteria for a category snapshot. Every field is optional — an empty
 * object returns all SIMs (for general featured sections).
 */
export interface SnapshotFilter {
  suffixes?: string[];
  tags?: string[];
  prefixes?: string[];
  lastDigits?: string[];
  /** rawDigits' LAST 6 digits contain this 4-digit year (sim năm sinh). */
  birthYear?: string;
}

const getDigits = (s: NormalizedSIM): string =>
  s.rawDigits || s.displayNumber.replace(/\D/g, "") || "";

// Sim "năm sinh" match rule (single source of truth — snapshot, count,
// generateStaticParams, sitemap để không bao giờ lệch nhau). Một SIM khớp năm
// YYYY khi 4 số của năm xuất hiện TRONG 6 SỐ CUỐI — bao phủ cả sim đuôi năm
// (…1999) lẫn sim mã hoá ngày sinh DDMMYY (…091299). Trang dùng câu chữ "có số
// {year}" cho khớp luật này; `getCategorySnapshot` xếp sim ĐUÔI đúng năm lên đầu
// để kết quả mạnh nhất hiện trước.
const simMatchesBirthYear = (s: NormalizedSIM, year: string): boolean =>
  getDigits(s).slice(-6).includes(year);

/**
 * Rank a SIM by how well it matches a customer's birth date (YYYY + DD + MM).
 * Higher priority first. Returns -1 when the SIM doesn't match at all.
 *
 * ZONE 1 (rank 0) — đầy đủ ngày-tháng-năm, theo thứ tự d-m-y. Ngày 1 số chỉ
 *   được khi tháng cũng 1 số (bỏ tổ hợp d1+m2 — 40793/4071993 không chấp nhận):
 *     dmyy   (…040793, …04793, …4793)
 *     dmyyyy (…04071993, …0471993, …471993)
 *
 * ZONE 2 (rank 1) — chỉ tháng-năm, KHÔNG nhận năm riêng (yyyy) vì quá rộng
 *     (mọi sim đuôi 1993 đều trúng, không đặc trưng tháng sinh):
 *     mmyyyy (…081987, …81987)
 *
 * KHÔNG nhận các thứ tự khác (mdyy, ymd, ydm) hay "năm lẫn trong 6 số cuối".
 */
const rankBirthDateMatch = (
  s: NormalizedSIM,
  year: string,
  day: string,
  month: string,
): number => {
  const digits = getDigits(s);
  const yy = year.slice(-2);
  const d1 = day; // "5" hoặc "05"
  const d2 = day.padStart(2, "0");
  const m1 = month; // "8" hoặc "08"
  const m2 = month.padStart(2, "0");

  // ZONE 1: ngày-tháng-năm đầy đủ (thứ tự d-m-y). Chỉ nhận ngày 1 số khi tháng
  // 1 số: d2+m2, d2+m1, d1+m1. Bỏ d1+m2 (40793/4071993 không chấp nhận).
  const zone1 = new Set<string>();
  const d1m1 = d1 + m1 + yy;
  const d2m1 = d2 + m1 + yy;
  const d2m2 = d2 + m2 + yy;
  zone1.add(d1m1);
  zone1.add(d2m1);
  zone1.add(d2m2);
  zone1.add(d1 + m1 + year);
  zone1.add(d2 + m1 + year);
  zone1.add(d2 + m2 + year);
  for (const p of zone1) if (digits.endsWith(p)) return 0;

  // ZONE 2: chỉ tháng-năm (mmyyyy: 071993, 71993). Không gồm yy hay yyyy riêng —
  // quá rộng (mọi sim đuôi 1993 đều trúng, không đặc trưng tháng sinh).
  const zone2 = new Set<string>();
  for (const mm of [m1, m2]) {
    zone2.add(mm + year);
  }
  for (const p of zone2) if (digits.endsWith(p)) return 1;

  return -1;
};

/**
 * Lọc sim khớp ngày sinh của khách (YYYY + DD + MM), chia 2 zone:
 *   ZONE 1 (trước): ngày-tháng-năm đầy đủ dmyy / dmyyyy (…040793, …4793, …0471993)
 *   ZONE 2 (fallback): tháng-năm mmyyyy (…071993, …71993) — không nhận năm riêng
 * Trả về top `limit`.
 */
export const getBirthDateSims = async (
  year: string,
  day: string,
  month: string,
  limit = 12,
): Promise<{ sims: NormalizedSIM[]; total: number }> => {
  const all = await getServerSims();
  if (all.length === 0) return { sims: [], total: 0 };

  const matches: { sim: NormalizedSIM; rank: number }[] = [];
  for (const s of all) {
    if (s.price <= 0) continue;
    const rank = rankBirthDateMatch(s, year, day, month);
    if (rank >= 0) matches.push({ sim: s, rank });
  }

  matches.sort(
    (a, b) =>
      a.rank - b.rank ||
      a.sim.price - b.sim.price ||
      b.sim.beautyScore - a.sim.beautyScore,
  );

  return {
    sims: matches.slice(0, limit).map((m) => m.sim),
    total: matches.length,
  };
};

/**
 * Gợi ý sim khi KHÔNG có sim khớp ngày sinh (fallback theo 2 round):
 *   ROUND 1: sim có đuôi yyyy (…1989) hoặc mmyy (…1289 = tháng 12 + năm 89)
 *   ROUND 2 (nếu round 1 không đủ): sim đẹp bất kỳ (giá rẻ → đẹp)
 * Trả về top `limit`.
 */
export const getBirthDateFallbackSims = async (
  year: string,
  month: string,
  limit = 8,
): Promise<NormalizedSIM[]> => {
  const all = await getServerSims();
  if (all.length === 0) return [];

  const yy = year.slice(-2);
  const m1 = String(Number(month)); // "12" hoặc "1"
  const m2 = month.padStart(2, "0");

  // Round 1: đuôi yyyy hoặc mmyy
  const round1: NormalizedSIM[] = [];
  const seen = new Set<string>();
  for (const s of all) {
    if (s.price <= 0) continue;
    const d = getDigits(s);
    const ok =
      d.endsWith(year) ||
      d.endsWith(m1 + yy) ||
      d.endsWith(m2 + yy);
    if (ok) {
      seen.add(s.id);
      round1.push(s);
    }
  }
  round1.sort((a, b) => a.price - b.price || b.beautyScore - a.beautyScore);
  const picked = round1.slice(0, limit);

  // Round 2: nếu chưa đủ, lấp bằng sim đẹp giá rẻ còn lại
  if (picked.length < limit) {
    const others = all
      .filter((s) => s.price > 0 && !seen.has(s.id))
      .sort((a, b) => a.price - b.price || b.beautyScore - a.beautyScore);
    for (const s of others) {
      if (picked.length >= limit) break;
      picked.push(s);
    }
  }

  return picked;
};

/**
 * Lọc + sắp xếp toàn kho theo tiêu chí danh mục. Trả về danh sách đã lọc, chưa
 * cắt limit — hai hàm snapshot dưới (top-giá-rẻ và phổ-giá) dùng chung để không
 * lệch luật lọc.
 */
const filterCategorySims = (filter: SnapshotFilter, input: NormalizedSIM[]): NormalizedSIM[] => {
  let sims = input;
  if (filter.prefixes?.length) {
    sims = sims.filter((s) => filter.prefixes!.some((p) => getDigits(s).startsWith(p)));
  }
  if (filter.suffixes?.length) {
    sims = sims.filter((s) => filter.suffixes!.some((suf) => getDigits(s).endsWith(suf)));
  }
  if (filter.tags?.length) {
    sims = sims.filter((s) => filter.tags!.some((t) => s.tags?.includes(t)));
  }
  if (filter.lastDigits?.length) {
    sims = sims.filter((s) => filter.lastDigits!.includes(getDigits(s).slice(-1)));
  }
  if (filter.birthYear) {
    sims = sims.filter((s) => simMatchesBirthYear(s, filter.birthYear!));
  }

  // Only SIMs with a positive price
  return sims.filter((s) => s.price > 0);
};

/**
 * Filter the full catalogue by category criteria, sort by price ascending, and
 * return the top `limit` SIMs. Pure function — does not fetch.
 */
export const getCategorySnapshot = async (
  filter: SnapshotFilter,
  limit = 8,
): Promise<NormalizedSIM[]> => {
  const all = await getServerSims();
  if (all.length === 0) return [];
  const sims = filterCategorySims(filter, all);

  // Sort by price ascending, then by beauty score descending. For birth-year
  // snapshots, surface true "đuôi năm" matches (last 4 === year) first so the
  // strongest, most on-topic results lead the table.
  const by = filter.birthYear;
  sims.sort((a, b) => {
    if (by) {
      const aTail = getDigits(a).slice(-4) === by ? 0 : 1;
      const bTail = getDigits(b).slice(-4) === by ? 0 : 1;
      if (aTail !== bTail) return aTail - bTail;
    }
    return a.price - b.price || b.beautyScore - a.beautyScore;
  });

  return sims.slice(0, limit);
};

/**
 * Snapshot PHỔ GIÁ đa dạng cho dải "Nổi bật" của trang đích Ads (CRO): vài số rẻ
 * nhất + vài số tầm trung + 1–2 số cao cấp. Khác getCategorySnapshot (toàn số rẻ
 * nhất): khách Ads intent cao phải thấy mặt bằng giá thật ngay màn đầu, chứ không
 * chỉ toàn số vài trăm triệu (đắt nhất) hay toàn số tầm 1 mức (rẻ nhất).
 *
 * Trả về theo thứ tự rẻ → tầm trung → cao, để hàng đầu không bao giờ là số "nửa
 * tỉ" đập vào mắt ngay khi mở trang.
 */
export const getCategorySnapshotMix = async (
  filter: SnapshotFilter,
  limit = 10,
): Promise<NormalizedSIM[]> => {
  const all = await getServerSims();
  if (all.length === 0) return [];
  const sims = filterCategorySims(filter, all);
  sims.sort((a, b) => a.price - b.price || b.beautyScore - a.beautyScore);
  if (sims.length <= limit) return sims;

  // A Khoa 14/09: dải "Nổi bật" cũng đừng toàn số 4-5 điểm phong thủy. Vẫn giữ
  // phổ giá (rẻ / trung / cao) nhưng trong mỗi tầm chọn số PHONG THỦY TỐT NHẤT.
  const dpt = (s: NormalizedSIM) => diemTongHop(s.rawDigits).diem;
  const bestOf = (arr: NormalizedSIM[], n: number) =>
    [...arr].sort((a, b) => dpt(b) - dpt(a) || a.price - b.price).slice(0, n);

  const cheapCount = 2; // vài số rẻ
  const premiumCount = 2; // 1–2 số cao cấp
  const midCount = Math.max(0, limit - cheapCount - premiumCount);
  const win = Math.max(cheapCount, Math.floor(sims.length * 0.15)); // cửa sổ ~15% mỗi đầu
  const result: NormalizedSIM[] = [];
  const pushUnique = (s: NormalizedSIM | undefined) => {
    if (s && result.length < limit && !result.includes(s)) result.push(s);
  };

  // 1) Rẻ: số phong thủy tốt nhất trong ~15% rẻ nhất
  bestOf(sims.slice(0, win), cheapCount).forEach(pushUnique);
  // 2) Cao cấp: số phong thủy tốt nhất trong ~15% đắt nhất
  bestOf(sims.slice(sims.length - win), premiumCount).forEach(pushUnique);
  // 3) Trung: chia đều midCount cửa sổ, mỗi cửa sổ lấy số phong thủy tốt nhất
  const midStart = win;
  const midEnd = sims.length - win;
  if (midCount > 0 && midEnd > midStart) {
    const midPool = sims.slice(midStart, midEnd);
    const seg = midPool.length / midCount;
    for (let i = 0; i < midCount; i++) {
      const s0 = Math.floor(i * seg);
      const s1 = Math.max(s0 + 1, Math.floor((i + 1) * seg));
      bestOf(midPool.slice(s0, s1), 1).forEach(pushUnique);
    }
  }
  // 4) Lấp đầy nếu chưa đủ
  for (const s of sims) pushUnique(s);

  return result;
};

// ── Sim "năm sinh" inventory helpers ─────────────────────────────────────────
//
// Match rule lives in `simMatchesBirthYear` above (4-digit year inside the last
// 6 digits). These helpers count inventory per year and are the SINGLE source
// used by the sim-nam-sinh/[year] page (snapshot + generateStaticParams) and by
// sitemap.ts, so the prerendered set and the sitemap always agree.

/** Plausible birth-year window. Wider than we promote — the threshold prunes it. */
const BIRTH_YEAR_RANGE = { from: 1955, to: 2025 } as const;

/** Minimum in-stock SIMs a year needs before we prerender + sitemap it. */
export const BIRTH_YEAR_MIN_INVENTORY = 8;

/** True when `year` is a 4-digit string inside the plausible birth-year window. */
export const isPlausibleBirthYear = (year: string): boolean => {
  if (!/^\d{4}$/.test(year)) return false;
  const y = Number(year);
  return y >= BIRTH_YEAR_RANGE.from && y <= BIRTH_YEAR_RANGE.to;
};

/** Count in-stock (price > 0) SIMs matching birth-year `year` (last-6 contains). */
export const countBirthYearSims = async (year: string): Promise<number> => {
  if (!isPlausibleBirthYear(year)) return 0;
  const sims = await getServerSims();
  let n = 0;
  for (const s of sims) {
    if (s.price > 0 && simMatchesBirthYear(s, year)) n++;
  }
  return n;
};

/**
 * Birth years (as "YYYY") that currently have at least `minInventory` in-stock
 * SIMs matching (4-digit year within the last 6 digits). Shared by
 * `sim-nam-sinh/[year]` `generateStaticParams` AND `sitemap.ts` so both promote
 * the exact same set. Returns [] on data failure (never throws) so the build
 * never fails.
 */
export const getInStockBirthYears = async (
  minInventory = BIRTH_YEAR_MIN_INVENTORY,
): Promise<string[]> => {
  const sims = await getServerSims();
  if (sims.length === 0) return [];

  const counts = new Map<string, number>();
  for (const s of sims) {
    if (s.price <= 0) continue;
    const last6 = getDigits(s).slice(-6);
    // Count each DISTINCT plausible year appearing in the last 6 digits once.
    const seen = new Set<string>();
    for (let i = 0; i + 4 <= last6.length; i++) {
      const cand = last6.slice(i, i + 4);
      if (!seen.has(cand) && isPlausibleBirthYear(cand)) {
        seen.add(cand);
        counts.set(cand, (counts.get(cand) ?? 0) + 1);
      }
    }
  }

  return [...counts.entries()]
    .filter(([, n]) => n >= minInventory)
    .map(([year]) => year)
    .sort();
};

export interface HopTuoiSuggestion {
  menh: NguHanh; // mệnh nạp âm suy từ năm sinh
  sims: NormalizedSIM[]; // top SIM hợp mệnh (đã còn hàng, giá > 0)
}

/**
 * Gợi ý SIM hợp tuổi theo NĂM SINH — dùng cho block fallback của /sim-nam-sinh
 * khi kho không có số trùng đúng ngày/năm sinh. Chỉ có năm sinh nên dựng profile
 * mặc định (giờ Tý, giới tính nam): điểm ngũ hành (nạp âm theo năm), tổng nút và
 * quẻ dịch vẫn đúng theo năm/con số; riêng âm–dương chỉ là xấp xỉ (phụ thuộc giờ
 * sinh & giới tính) nên copy vẫn mời khách vào công cụ đầy đủ để chấm chính xác.
 *
 * Tái dùng getServerSims() (đã cache trong cùng ISR/build worker) nên KHÔNG phát
 * sinh thêm request/egress Supabase — quan trọng khi project đang cận quota.
 */
export const getHopTuoiSimsByYear = async (
  year: number,
  limit = 6,
): Promise<HopTuoiSuggestion> => {
  const menh = tinhCanChi(year).menh;
  const sims = await getServerSims();
  if (sims.length === 0) return { menh, sims: [] };

  const profile = buildProfile(year, 0, "nam");
  const scored = scoreInventory(sims, profile, limit);
  const byId = new Map(sims.map((s) => [s.id, s]));
  const top = scored
    .map((s) => byId.get(s.id))
    .filter((s): s is NormalizedSIM => Boolean(s));
  return { menh, sims: top };
};

// ── Trang riêng từng số `/sim/[digits]` ──────────────────────────────────────
//
// Mỗi số có một landing SEO riêng (khác trang đặt hàng `/mua-ngay/[id]` đang
// noindex). Chỉ số "giá trị cao" mới được index + vào sitemap — số thường vẫn có
// trang (render on-demand cho khách bấm từ thẻ/Zalo) nhưng gắn noindex để không
// làm phình chỉ mục bằng hàng chục nghìn trang mỏng. Ngưỡng + tập số nằm CHUNG ở
// đây để `generateStaticParams`, `sitemap.ts` và metadata robots không bao giờ
// lệch nhau (cùng khuôn với getInStockBirthYears ở trên).

/** Beauty score tối thiểu để một số đủ "đẹp" mà mở trang index riêng (Tam hoa+). */
export const SIM_PAGE_MIN_BEAUTY = 40;
/** Giá tối thiểu (VND) để một số coi là giá trị cao dù ít pattern. */
export const SIM_PAGE_MIN_PRICE = 20_000_000;
/**
 * Trần số URL `/sim/*` đưa vào sitemap — số đẹp nhất trước.
 *
 * Trần này từng là 5.000 và đang CẮT THẬT chứ không còn là lưới an toàn: đếm
 * trên Supabase ngày 09/09/2026 có **5.754** số đủ điều kiện (2.249 VIP + số
 * beauty ≥ 40 + 735 số ≥ 20 triệu), tức 754 trang đã dựng sẵn, đã cho index,
 * có link nội bộ — nhưng không được khai trong sitemap. Trần cũ đặt hồi server
 * mới thấy 9.800/48.964 SIM (trần max-rows 200), lúc đó 5.000 nghe rất rộng.
 *
 * Nâng lên 10.000 để trần trở lại đúng vai lưới an toàn: phủ hết số đủ điều
 * kiện hiện nay và còn chỗ cho kho lớn thêm, mà vẫn xa mức Google giới hạn
 * (50.000 URL / 50 MB mỗi file sitemap — hiện ~6.000 URL ≈ 1,05 MB).
 * Điều kiện lọc KHÔNG đổi: nới trần không hạ chuẩn "đáng index".
 */
export const SIM_PAGE_SITEMAP_CAP = 10_000;

/** Một SIM đủ điều kiện có trang index riêng (đang bán + đủ đẹp/đắt/VIP). */
export const isIndexableSim = (s: NormalizedSIM): boolean =>
  s.price > 0 &&
  (s.isVIP || s.beautyScore >= SIM_PAGE_MIN_BEAUTY || s.price >= SIM_PAGE_MIN_PRICE);

/**
 * Bảng `sims` có dữ liệu hay không — nhớ trong module, dò tối đa một lần mỗi
 * tiến trình và CHỈ khi một lần tra số không thấy gì.
 *
 * Cần nó để phân biệt hai chuyện rất khác nhau mà cùng cho ra "0 hàng":
 *   • Kho có dữ liệu, số này không còn bán  → 404 dứt khoát.
 *   • Kho rỗng/chưa sync, site đang chạy nhánh CSV → phải rơi về quét toàn kho,
 *     nếu không thì MỌI trang `/sim/*` đều 404 mà không một dòng lỗi nào.
 */
let dbCatalogueHasRows: boolean | null = null;

const probeDbCatalogue = async (authHeaders: Record<string, string>): Promise<boolean> => {
  if (dbCatalogueHasRows !== null) return dbCatalogueHasRows;
  try {
    const res = await fetchWithTimeout(
      `${SUPABASE_REST}/sims?select=id&${SELLABLE_STATUS}&limit=1`,
      { headers: authHeaders, next: SIM_FETCH_CACHE },
      FETCH_TIMEOUT_MS,
    );
    if (!res.ok) return false; // Không kết luận được → KHÔNG nhớ, lần sau dò lại.
    const rows = (await res.json()) as unknown[];
    dbCatalogueHasRows = rows.length > 0;
    return dbCatalogueHasRows;
  } catch {
    return false;
  }
};

/**
 * Tra đúng 1 SIM đang bán theo dãy số sạch (10 chữ số, VD "0938686868").
 * Trả null khi định dạng sai hoặc số không còn trong kho — caller gọi notFound().
 *
 * Hỏi thẳng PostgREST đúng MỘT hàng thay vì kéo cả kho về rồi `.find()`. Đo
 * 09/09/2026: một lượt tra là **174 B** gzip, còn crawl toàn kho là 49 request
 * ≈ **890 KB** — chênh hơn 5.000 lần. Chênh lệch đó quan trọng vì hai chỗ gọi
 * hàm này đều là đường đi TỰ DO của người lạ: `/tra-cuu-sim` (khách gõ số bất
 * kỳ) và `/sim/[digits]` (5.754 URL trong sitemap, `dynamicParams` mở nên số
 * ngoài tập prerender dựng on-demand). Trước đây mỗi lượt render nguội ở đó
 * kéo về 49k hàng chỉ để lấy một dòng.
 */
export const findSimByDigits = async (digits: string): Promise<NormalizedSIM | null> => {
  const clean = (digits || "").replace(/\D/g, "");
  if (!/^0\d{9,10}$/.test(clean)) return null;

  const authHeaders = {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
  };

  try {
    const res = await fetchWithTimeout(
      `${SUPABASE_REST}/sims?select=${SIMS_SELECT}&${SELLABLE_STATUS}&raw_digits=eq.${clean}&limit=1`,
      { headers: authHeaders, next: SIM_FETCH_CACHE },
      FETCH_TIMEOUT_MS,
    );
    if (res.ok) {
      const rows = (await res.json()) as SimsDbRow[];
      if (rows.length > 0) {
        const sim = simsDbRowToNormalized(rows[0]);
        return sim.price > 0 ? sim : null;
      }
      // Không có hàng nào. Chỉ coi là "hết hàng thật" khi bảng có dữ liệu —
      // nếu không, một lần sync hỏng sẽ âm thầm hoá 404 toàn bộ `/sim/*`.
      if (await probeDbCatalogue(authHeaders)) return null;
    }
  } catch (e) {
    console.warn('[serverSimData] findSimByDigits qua DB lỗi, quét toàn kho:', e);
  }

  // Nhánh dự phòng: kho đang chạy bằng CSV (hoặc DB vừa lỗi) — quét như cũ.
  const all = await getServerSims();
  return all.find((s) => getDigits(s) === clean && s.price > 0) ?? null;
};

/**
 * Dãy số (rawDigits) của các SIM ĐÁNG INDEX, số đẹp nhất trước, cắt trần
 * `cap`. Dùng CHUNG cho sitemap.ts và generateStaticParams của trang
 * `/sim/[digits]` nên tập prerender + sitemap luôn khớp. Trả [] khi dữ liệu lỗi
 * (không bao giờ ném) để build không gãy.
 */
export const getIndexableSimDigits = async (
  cap = SIM_PAGE_SITEMAP_CAP,
): Promise<string[]> => {
  const all = await getServerSims();
  if (all.length === 0) return [];
  const eligible = all.filter(isIndexableSim);
  eligible.sort((a, b) => b.beautyScore - a.beautyScore || b.price - a.price);
  if (eligible.length > cap) {
    console.log(
      `[serverSimData] ${eligible.length} SIM đủ điều kiện index, cắt còn ${cap} trong sitemap`,
    );
  }
  return eligible.slice(0, cap).map((s) => getDigits(s));
};
/**
 * Giá niêm yết CUỐI CÙNG của một số, BẤT KỂ trạng thái (kể cả `sold`) — chỉ để
 * trang "số đã có chủ" chọn số cùng tầm giá. Không bao giờ dùng để bán: muốn
 * biết số còn bán hay không phải gọi `findSimByDigits`. Chỉ ĐỌC (GET 1 hàng).
 * Trả null khi không có dòng, giá 0, sai định dạng hoặc lỗi mạng.
 */
export const findLastKnownSimPrice = async (digits: string): Promise<number | null> => {
  const clean = (digits || "").replace(/\D/g, "");
  if (!/^0\d{9}$/.test(clean)) return null;
  try {
    const res = await fetchWithTimeout(
      `${SUPABASE_REST}/sims?select=effective_price,final_price,original_price&raw_digits=eq.${clean}&limit=1`,
      {
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        },
        next: SIM_FETCH_CACHE,
      },
      FETCH_TIMEOUT_MS,
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Pick<SimsDbRow, "effective_price" | "final_price" | "original_price">[];
    const r = rows[0];
    if (!r) return null;
    const price = r.effective_price || r.final_price || r.original_price || 0;
    return price > 0 ? price : null;
  } catch {
    return null;
  }
};
