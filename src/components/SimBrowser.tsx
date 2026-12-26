"use client";

import { useState, useMemo, useCallback, useEffect, type ReactNode } from "react";
import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import SearchBarAdvanced from "@/components/SearchBarAdvanced";
import AdvancedFilterSidebar from "@/components/AdvancedFilterSidebar";
import SIMCardNew from "@/components/SIMCardNew";
import RightSidebar from "@/components/RightSidebar";
import ProcessSteps from "@/components/ProcessSteps";
import IntroSection from "@/components/IntroSection";
import ActiveFilterChips from "@/components/ActiveFilterChips";
import SortDropdown from "@/components/SortDropdown";
import MobileFilterDrawer from "@/components/MobileFilterDrawer";
import EmptyStateHelper from "@/components/EmptyStateHelper";
import { defaultFilterState } from "@/hooks/useSimData";
import type { FilterState } from "@/hooks/useSimData";
import { ChevronDown, ArrowUp, Loader2, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { PRICE_RANGES } from "@/lib/simUtils";
import type { NormalizedSIM, QuyType } from "@/lib/simUtils";

const ITEMS_PER_PAGE = 100;

/**
 * Bộ lọc khởi điểm của TRANG CHỦ: y hệt `defaultFilterState`, chỉ khác thứ tự sắp
 * xếp là `mix` (trộn phổ giá — xem `sortSIMs`) thay vì `default` (giá tăng dần).
 *
 * Phải khớp với `filterSims(sims, { sortBy: "mix" })` bên `app/page.tsx`, nếu
 * không lưới SSG vừa vẽ xong sẽ tự đảo thứ tự ngay khi react-query trả về.
 * `defaultFilterState` giữ nguyên vì còn dùng cho `neutralFilterValue` /
 * `isFilterActive` — nơi "sắp xếp" không phải một ràng buộc để nới lỏng.
 */
const HOME_DEFAULTS: FilterState = { ...defaultFilterState, sortBy: "mix" };

/** Mẫu gõ nhanh — cùng 4 mẫu với khối "Mẹo gõ nhanh" (desktop), dùng làm chip trên mobile. */
const SEARCH_EXAMPLES = ["6789", "0909*", "090*6666", "07*555*"] as const;

// ── Port from useSimData: relax order + neutral helpers (thuần, không đọc browser) ──
const RELAX_ORDER: (keyof FilterState)[] = [
  "customSuffix",
  "selectedSuffixes",
  "selectedPrefixes3",
  "selectedPrefixes4",
  "quyType",
  "quyPosition",
  "vipFilter",
  "selectedTags",
  "priceRanges",
  "customPriceMin",
  "customPriceMax",
  "selectedNetworks",
  "searchQuery",
];

const neutralFilterValue = <K extends keyof FilterState>(key: K): FilterState[K] => {
  const neutral = defaultFilterState[key];
  return (Array.isArray(neutral) ? [...neutral] : neutral) as FilterState[K];
};

const resetFilterKey = <K extends keyof FilterState>(target: FilterState, key: K): void => {
  target[key] = neutralFilterValue(key);
};

const isFilterActive = <K extends keyof FilterState>(filters: FilterState, key: K): boolean => {
  const value = filters[key];
  if (Array.isArray(value)) return value.length > 0;
  return value !== defaultFilterState[key];
};

const SimBrowser = ({
  initialData,
  initialTotal,
  initialFacets,
  belowSearch,
}: {
  /** Nội dung chèn ngay dưới hàng ô tìm (trang chủ: link chữ sang /sim-dau-so). */
  belowSearch?: ReactNode;
  /** 40 SIM đầu trang render sẵn ở build (SSG) — bỏ skeleton ở lần load đầu. */
  initialData?: NormalizedSIM[];
  initialTotal?: number;
  initialFacets?: {
    tagCounts: Record<string, number>;
    prefixes: { prefix3: string[]; prefix4: string[] };
    networkCounts: Record<string, number>;
    priceCounts: number[];
    menhCounts: Record<string, number>;
  };
}) => {
  const [filters, setFilters] = useState<FilterState>(HOME_DEFAULTS);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [hashProcessed, setHashProcessed] = useState(false);
  const [urlQuerySeeded, setUrlQuerySeeded] = useState(false);
  const queryClient = useQueryClient();

  // ── Filter handlers (port từ useSimData — chỉ là setState cục bộ) ─────────
  const updateFilter = useCallback(<K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const togglePriceRange = useCallback((index: number) => {
    setFilters((prev) => ({
      ...prev,
      priceRanges: prev.priceRanges.includes(index)
        ? prev.priceRanges.filter((i) => i !== index)
        : [...prev.priceRanges, index],
    }));
  }, []);

  const toggleTag = useCallback((tag: string) => {
    setFilters((prev) => ({
      ...prev,
      selectedTags: prev.selectedTags.includes(tag)
        ? prev.selectedTags.filter((t) => t !== tag)
        : [...prev.selectedTags, tag],
    }));
  }, []);

  const toggleNetwork = useCallback((network: string) => {
    setFilters((prev) => ({
      ...prev,
      selectedNetworks: prev.selectedNetworks.includes(network)
        ? prev.selectedNetworks.filter((n) => n !== network)
        : [...prev.selectedNetworks, network],
    }));
  }, []);

  const toggleSuffix = useCallback((suffix: string) => {
    setFilters((prev) => ({
      ...prev,
      selectedSuffixes: prev.selectedSuffixes.includes(suffix)
        ? prev.selectedSuffixes.filter((s) => s !== suffix)
        : [...prev.selectedSuffixes, suffix],
    }));
  }, []);

  const resetFilters = useCallback(() => {
    // Về đúng trạng thái lúc mới mở trang (gồm cả sort "Đề xuất"), chứ không phải
    // về `defaultFilterState` — "đặt lại" mà ra một thứ tự khác lúc vào là lạ.
    setFilters(HOME_DEFAULTS);
    toast.info("Đã đặt lại bộ lọc");
  }, []);

  const relaxFilters = useCallback(() => {
    const relaxedMessages: string[] = [];
    setFilters((prev) => {
      const newFilters = { ...prev };
      for (const key of RELAX_ORDER) {
        if (isFilterActive(newFilters, key)) {
          resetFilterKey(newFilters, key);
          const keyLabels: Record<string, string> = {
            searchQuery: "Từ khóa tìm kiếm",
            selectedSuffixes: "Bộ lọc đuôi số",
            customSuffix: "Đuôi số tùy chỉnh",
            selectedPrefixes3: "Bộ lọc đầu số",
            selectedPrefixes4: "Bộ lọc đầu 4 số",
            quyType: "Bộ lọc quý",
            quyPosition: "Vị trí quý",
            vipFilter: "Bộ lọc VIP",
            selectedTags: "Bộ lọc loại số",
            priceRanges: "Khoảng giá",
            customPriceMin: "Giá tối thiểu",
            customPriceMax: "Giá tối đa",
            selectedNetworks: "Bộ lọc mạng",
          };
          relaxedMessages.push(keyLabels[key] || key);
          break;
        }
      }
      return newFilters;
    });
    if (relaxedMessages.length > 0) toast.info(`Đã bỏ: ${relaxedMessages.join(", ")}`);
  }, []);

  const relaxAllFilters = useCallback(() => {
    setFilters((prev) => {
      const next = { ...prev };
      for (const key of RELAX_ORDER) resetFilterKey(next, key);
      return next;
    });
    toast.success("Đã nới lỏng tất cả bộ lọc");
  }, []);

  // ── Active filter chips (port từ useSimData) ──────────────────────────────
  const activeFilters = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];

    if (filters.searchQuery) {
      chips.push({ key: "search", label: `Tìm: ${filters.searchQuery}`, onRemove: () => updateFilter("searchQuery", "") });
    }
    filters.priceRanges.forEach((index) => {
      chips.push({
        key: `price-${index}`,
        label: PRICE_RANGES[index]?.label ?? `#${index}`,
        onRemove: () => togglePriceRange(index),
      });
    });
    if (filters.customPriceMin !== null || filters.customPriceMax !== null) {
      const min = filters.customPriceMin ? `${(filters.customPriceMin / 1000000).toFixed(0)}tr` : "0";
      const max = filters.customPriceMax ? `${(filters.customPriceMax / 1000000).toFixed(0)}tr` : "∞";
      chips.push({
        key: "custom-price",
        label: `${min} - ${max}`,
        onRemove: () => {
          updateFilter("customPriceMin", null);
          updateFilter("customPriceMax", null);
        },
      });
    }
    filters.selectedTags.forEach((tag) => {
      chips.push({ key: `tag-${tag}`, label: tag, onRemove: () => toggleTag(tag) });
    });
    filters.selectedNetworks.forEach((network) => {
      chips.push({ key: `network-${network}`, label: network, onRemove: () => toggleNetwork(network) });
    });
    filters.selectedPrefixes3.forEach((prefix) => {
      chips.push({
        key: `prefix3-${prefix}`,
        label: `Đầu ${prefix}`,
        onRemove: () => updateFilter("selectedPrefixes3", filters.selectedPrefixes3.filter((p) => p !== prefix)),
      });
    });
    filters.selectedSuffixes.forEach((suffix) => {
      chips.push({ key: `suffix-${suffix}`, label: `Đuôi ${suffix}`, onRemove: () => toggleSuffix(suffix) });
    });
    if (filters.customSuffix) {
      chips.push({ key: "custom-suffix", label: `Đuôi ${filters.customSuffix}`, onRemove: () => updateFilter("customSuffix", "") });
    }
    if (filters.vipFilter === "only") {
      chips.push({ key: "vip-only", label: "Chỉ VIP", onRemove: () => updateFilter("vipFilter", "all") });
    } else if (filters.vipFilter === "hide") {
      chips.push({ key: "vip-hide", label: "Ẩn VIP", onRemove: () => updateFilter("vipFilter", "all") });
    }
    if (filters.quyType) {
      chips.push({
        key: "quyType",
        label: filters.quyType,
        onRemove: () => {
          updateFilter("quyType", null);
          updateFilter("quyPosition", null);
        },
      });
    }

    return chips;
  }, [filters, updateFilter, togglePriceRange, toggleTag, toggleNetwork, toggleSuffix]);

  const activeConstraints = useMemo(() => {
    const constraints: { key: keyof FilterState; label: string; onRemove: () => void }[] = [];

    if (filters.searchQuery) {
      constraints.push({ key: "searchQuery", label: `Tìm: "${filters.searchQuery}"`, onRemove: () => updateFilter("searchQuery", "") });
    }
    if (filters.selectedSuffixes.length > 0) {
      constraints.push({ key: "selectedSuffixes", label: `Đuôi số: ${filters.selectedSuffixes.join(", ")}`, onRemove: () => updateFilter("selectedSuffixes", []) });
    }
    if (filters.customSuffix) {
      constraints.push({ key: "customSuffix", label: `Đuôi: ${filters.customSuffix}`, onRemove: () => updateFilter("customSuffix", "") });
    }
    if (filters.selectedPrefixes3.length > 0) {
      constraints.push({ key: "selectedPrefixes3", label: `Đầu số: ${filters.selectedPrefixes3.join(", ")}`, onRemove: () => updateFilter("selectedPrefixes3", []) });
    }
    if (filters.selectedTags.length > 0) {
      constraints.push({ key: "selectedTags", label: `Loại: ${filters.selectedTags.join(", ")}`, onRemove: () => updateFilter("selectedTags", []) });
    }
    if (filters.priceRanges.length > 0) {
      constraints.push({ key: "priceRanges", label: "Khoảng giá đã chọn", onRemove: () => updateFilter("priceRanges", []) });
    }
    if (filters.customPriceMin !== null || filters.customPriceMax !== null) {
      const min = filters.customPriceMin ? `${(filters.customPriceMin / 1000000).toFixed(0)}tr` : "0";
      const max = filters.customPriceMax ? `${(filters.customPriceMax / 1000000).toFixed(0)}tr` : "∞";
      constraints.push({
        key: "customPriceMin",
        label: `Giá: ${min} - ${max}`,
        onRemove: () => {
          updateFilter("customPriceMin", null);
          updateFilter("customPriceMax", null);
        },
      });
    }
    if (filters.selectedNetworks.length > 0) {
      constraints.push({ key: "selectedNetworks", label: `Mạng: ${filters.selectedNetworks.join(", ")}`, onRemove: () => updateFilter("selectedNetworks", []) });
    }
    if (filters.quyType) {
      constraints.push({
        key: "quyType",
        label: filters.quyType,
        onRemove: () => {
          updateFilter("quyType", null);
          updateFilter("quyPosition", null);
        },
      });
    }

    return constraints;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, updateFilter]);

  // ── Auto-apply filter từ SEO landing hashes (giữ nguyên như cũ) ───────────
  useEffect(() => {
    if (hashProcessed) return;
    const hash = window.location.hash || "";
    if (!hash) return;

    const birthYear = hash.match(/^#ns=(\d{4})$/);
    if (birthYear) {
      updateFilter("selectedTags", ["Năm sinh"]);
      updateFilter("searchQuery", `*${birthYear[1]}`);
    } else if (hash === "#price=under-1m") {
      togglePriceRange(0);
    } else if (hash === "#landing=tamhoa-1-3tr") {
      toggleTag("Tam hoa");
      togglePriceRange(1);
    } else {
      return;
    }

    history.replaceState(null, "", window.location.pathname + window.location.search);
    setHashProcessed(true);
  }, [hashProcessed, updateFilter, togglePriceRange, toggleTag]);

  // ── Câu tìm đi theo URL (?q=, chấp nhận cả ?search= cũ) ───────────────────
  // Trước đây câu tìm chỉ nằm trong state: F5 hay gửi link cho khách là mất,
  // và sitelinks searchbox của Google không dùng được vì site không nhận query
  // qua URL. Đọc trong effect (KHÔNG đọc lúc render) để HTML server và client
  // khớp nhau, khỏi lỗi hydrate.
  useEffect(() => {
    if (urlQuerySeeded) return;
    setUrlQuerySeeded(true);
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("q") ?? params.get("search") ?? "";
    // Cùng bộ ký tự mà ô tìm cho phép; chặn độ dài để không ai nhét rác vào URL.
    const seed = raw.replace(/[^0-9*]/g, "").slice(0, 15);
    if (seed.replace(/\*/g, "").length >= 2) updateFilter("searchQuery", seed);
  }, [urlQuerySeeded, updateFilter]);

  // Ghi câu tìm ra URL (replaceState — không nhồi history) để khách share được
  // đúng danh sách đang xem. Chỉ chạy sau khi đã đọc seed, kẻo xoá luôn ?q= vừa vào.
  useEffect(() => {
    if (!urlQuerySeeded) return;
    const url = new URL(window.location.href);
    const q = filters.searchQuery.trim();
    if (q) url.searchParams.set("q", q);
    else url.searchParams.delete("q");
    url.searchParams.delete("search");
    const next = url.pathname + (url.search || "") + url.hash;
    if (next !== window.location.pathname + window.location.search + window.location.hash) {
      history.replaceState(null, "", next);
    }
  }, [filters.searchQuery, urlQuerySeeded]);

  // ── Facets (tagCounts / prefixes / networkCounts / priceCounts cho sidebar) ─
  const facetsQuery = useQuery<{
    items: NormalizedSIM[];
    total: number;
    facets?: {
      tagCounts: Record<string, number>;
      prefixes: { prefix3: string[]; prefix4: string[] };
      networkCounts: Record<string, number>;
      priceCounts: number[];
      menhCounts: Record<string, number>;
    };
  }>({
    queryKey: ["sims-facets"],
    queryFn: async () => {
      const res = await fetch("/api/sims?includeFacets=1&limit=1");
      if (!res.ok) throw new Error(`/api/sims facets HTTP ${res.status}`);
      return res.json();
    },
    staleTime: 60 * 60 * 1000,
    initialData:
      initialFacets && initialTotal !== undefined
        ? { items: [], total: initialTotal, facets: initialFacets }
        : undefined,
  });

  const tagCounts = facetsQuery.data?.facets?.tagCounts ?? {};
  const networkCounts = facetsQuery.data?.facets?.networkCounts ?? {};
  const priceCounts = facetsQuery.data?.facets?.priceCounts ?? [];
  const menhCounts = facetsQuery.data?.facets?.menhCounts ?? {};
  const catalogueTotal = facetsQuery.data?.total ?? 0;

  // ── Main query: offset pagination (mỗi trang 100, append, không re-fetch list cũ) ──
  const queryKey = ["sims", filters] as const;

  const {
    data,
    isLoading,
    isFetching,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery<{
    items: NormalizedSIM[];
    total: number;
  }>({
    queryKey,
    queryFn: async ({ pageParam }) => {
      const offset = pageParam as number;
      const params = new URLSearchParams();
      if (filters.searchQuery.trim()) params.set("search", filters.searchQuery);
      if (filters.priceRanges.length) params.set("priceRanges", filters.priceRanges.join(","));
      if (filters.customPriceMin !== null) params.set("priceMin", String(filters.customPriceMin));
      if (filters.customPriceMax !== null) params.set("priceMax", String(filters.customPriceMax));
      if (filters.selectedTags.length) params.set("tags", filters.selectedTags.join(","));
      if (filters.selectedNetworks.length) params.set("networks", filters.selectedNetworks.join(","));
      const prefixList = [...filters.selectedPrefixes3, ...filters.selectedPrefixes4];
      if (prefixList.length) params.set("prefixes", prefixList.join(","));
      const suffixes = [...filters.selectedSuffixes];
      if (filters.customSuffix) suffixes.push(filters.customSuffix);
      if (suffixes.length) params.set("suffixes", suffixes.join(","));
      if (filters.vipFilter !== "all") params.set("vip", filters.vipFilter);
      if (filters.sortBy !== "default") params.set("sort", filters.sortBy);
      if (filters.mobifoneFirst) params.set("mobifoneFirst", "1");
      if (filters.quyType) params.set("quyType", filters.quyType);
      // "Năm sinh" lọc chặt: chỉ sim đọc được ngày sinh thật, hết số đuôi-năm ảo.
      if (filters.selectedTags.includes("Năm sinh")) params.set("birthDateOnly", "1");
      params.set("limit", String(ITEMS_PER_PAGE));
      params.set("offset", String(offset));

      const res = await fetch(`/api/sims?${params.toString()}`);
      if (!res.ok) throw new Error(`/api/sims HTTP ${res.status}`);
      return res.json();
    },
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((acc, p) => acc + p.items.length, 0);
      return lastPage.total > loaded ? loaded : undefined;
    },
    initialPageParam: 0,
    initialData:
      initialData && initialData.length > 0
        ? { pages: [{ items: initialData, total: initialTotal ?? initialData.length }], pageParams: [0] }
        : undefined,
    placeholderData: keepPreviousData,
  });

  const forceReload = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["sims"] });
    queryClient.invalidateQueries({ queryKey: ["sims-facets"] });
    toast.info("Đang tải lại dữ liệu...");
  }, [queryClient]);

  const displayedSIMs = useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data]);
  const total = data?.pages[0]?.total ?? 0;
  const hasMoreItems = hasNextPage ?? false;
  const remainingCount = Math.max(0, total - displayedSIMs.length);

  const handleLoadMore = useCallback(() => {
    if (!isFetchingNextPage) fetchNextPage();
  }, [fetchNextPage, isFetchingNextPage]);

  // ── Quý badge cho card (server lọc theo quyType; badge suy từ filter state) ─
  const isQuadOn = filters.quyType === "Tứ quý" || filters.selectedTags.includes("Tứ quý");
  const isQuintOn = filters.quyType === "Ngũ quý" || filters.selectedTags.includes("Ngũ quý");
  const isHexOn = filters.quyType === "Lục quý" || filters.selectedTags.includes("Lục quý");
  const activeQuyType: QuyType | null = isHexOn ? "Lục quý" : isQuintOn ? "Ngũ quý" : isQuadOn ? "Tứ quý" : null;

  const searchSuggestion = useMemo(() => {
    if (total === 0 && filters.searchQuery) {
      const query = filters.searchQuery;
      if (query.includes("*")) return "Thử bỏ dấu * hoặc giảm số ký tự";
      if (query.length > 6) return "Thử tìm với ít số hơn (4-6 số)";
    }
    return null;
  }, [total, filters.searchQuery]);

  const noData = !isLoading && !error && facetsQuery.data !== undefined && catalogueTotal === 0;
  const noMatch = !isLoading && !error && !!data && total === 0 && catalogueTotal > 0;

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 500);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <div className="flex gap-4 lg:gap-6">
        <aside className="hidden lg:block w-[160px] flex-shrink-0">
          <AdvancedFilterSidebar
            filters={filters}
            tagCounts={tagCounts}
            networkCounts={networkCounts}
            priceCounts={priceCounts}
            menhCounts={menhCounts}
            onTogglePriceRange={togglePriceRange}
            onToggleTag={toggleTag}
            onToggleNetwork={toggleNetwork}
            onUpdateFilter={updateFilter}
          />
        </aside>

        <section className="flex-1 min-w-0">
          {/* pb mobile = sticky Gọi/Zalo (--sticky-cta-height) + 16px: thẻ SIM cuối và
              giá không bị thanh sticky che khi cuộn tới cuối danh sách. */}
          <div className="bg-card rounded-2xl shadow-card border border-border/50 p-3 pb-[calc(var(--sticky-cta-height)+16px)] md:p-6 mb-6">
            {/* Toolbar: search (left) + sort (right), aligned with the two side
                columns. On mobile they stack: search on top, sort below. */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-4">
              <div className="flex items-center gap-2 lg:flex-1 lg:min-w-0">
                <MobileFilterDrawer
                  filters={filters}
                  tagCounts={tagCounts}
                  networkCounts={networkCounts}
                  priceCounts={priceCounts}
                  menhCounts={menhCounts}
                  activeFilterCount={activeFilters.length}
                  onTogglePriceRange={togglePriceRange}
                  onToggleTag={toggleTag}
                  onToggleNetwork={toggleNetwork}
                  onUpdateFilter={updateFilter}
                  onReset={resetFilters}
                />
                <div className="flex-1 lg:min-w-0">
                  <SearchBarAdvanced
                    compact
                    value={filters.searchQuery}
                    onChange={(value) => updateFilter("searchQuery", value)}
                  />
                </div>
              </div>
              <div className="lg:flex-shrink-0">
                <SortDropdown value={filters.sortBy} onChange={(value) => updateFilter("sortBy", value)} />
              </div>
            </div>

            {belowSearch}

            {/* Mobile (< sm): 1 hàng chip cuộn ngang thay khối mẹo 4 dòng bên dưới —
                khối đó cùng đoạn mô tả dưới H1 chiếm ~70% màn đầu 390×844. Bấm chip
                điền mẫu vào ô tìm. Chỉ dùng đúng các mẫu đã có, không thêm chữ. */}
            <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] sm:hidden [&::-webkit-scrollbar]:hidden">
              {SEARCH_EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => updateFilter("searchQuery", example)}
                  className="shrink-0 rounded-full border border-border bg-muted px-2.5 py-1 font-mono text-xs text-foreground/80 transition-colors hover:border-gold hover:text-gold"
                >
                  {example}
                </button>
              ))}
            </div>

            {/* Search guide — gõ mẫu chia 2 cột cho gọn, dấu * = phần bất kỳ */}
            <div className="mb-4 hidden text-xs leading-relaxed text-muted-foreground sm:block">
              <p className="mb-1 font-medium text-foreground/80">Mẹo gõ nhanh <span className="font-normal">(dấu <code className="rounded bg-muted px-1">*</code> = phần bất kỳ)</span></p>
              <div className="grid grid-cols-1 gap-x-5 gap-y-1 sm:grid-cols-2">
                <p><code className="rounded bg-muted px-1">6789</code> — sim chứa số 6789</p>
                <p><code className="rounded bg-muted px-1">0909*</code> — bắt đầu bằng 0909</p>
                <p><code className="rounded bg-muted px-1">090*6666</code> — đầu 090, đuôi 6666</p>
                <p><code className="rounded bg-muted px-1">07*555*</code> — đầu 07, giữa có 555</p>
              </div>
            </div>

            <ActiveFilterChips
              chips={activeFilters}
              resultCount={total}
              onResetAll={resetFilters}
              hideResultCount={true}
            />

            {isLoading && (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-10 h-10 text-primary animate-spin mb-3" />
                <span className="text-muted-foreground">Đang tải kho số...</span>
              </div>
            )}

            {error && !isLoading && (
              <div className="text-center py-12">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-destructive/10 flex items-center justify-center">
                  <WifiOff className="w-8 h-8 text-destructive" />
                </div>
                <p className="text-destructive text-lg font-medium">Không thể tải dữ liệu</p>
                <p className="text-sm text-muted-foreground mt-2 mb-4">Vui lòng kiểm tra kết nối mạng và thử lại</p>
                <Button onClick={forceReload} disabled={isFetching} className="gap-2">
                  <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
                  Tải lại dữ liệu
                </Button>
              </div>
            )}

            {!isLoading && !error && displayedSIMs.length > 0 && (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-3 gap-2.5 md:gap-3 mt-4">
                  {displayedSIMs.map((sim) => (
                    <div key={sim.id} className="min-w-0">
                      <SIMCardNew
                        sim={sim}
                        quyFilter={activeQuyType}
                        searchQuery={filters.searchQuery}
                      />
                    </div>
                  ))}
                </div>

                {hasMoreItems && (
                  <div className="mt-6 text-center">
                    <button
                      onClick={handleLoadMore}
                      disabled={isFetchingNextPage}
                      className="btn-cta inline-flex items-center gap-2 px-8 py-3 text-base disabled:opacity-70 disabled:cursor-wait"
                    >
                      {isFetchingNextPage ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                      <span>
                        {isFetchingNextPage
                          ? "Đang tải..."
                          : `Xem thêm ${Math.min(remainingCount, ITEMS_PER_PAGE)} SIM`}
                      </span>
                    </button>
                    <p className="text-sm text-muted-foreground mt-2">Còn {remainingCount.toLocaleString()} SIM khác</p>
                  </div>
                )}

                {!hasMoreItems && total > ITEMS_PER_PAGE && (
                  <div className="mt-6 text-center">
                    <p className="text-sm text-muted-foreground">✓ Đã hiển thị tất cả {total.toLocaleString()} SIM</p>
                  </div>
                )}
              </>
            )}

            {noMatch && (
              <EmptyStateHelper
                constraints={activeConstraints}
                searchSuggestion={searchSuggestion}
                onRelaxOne={relaxFilters}
                onRelaxAll={relaxAllFilters}
                onReset={resetFilters}
                searchQuery={filters.searchQuery}
                filters={filters}
                quyFilter={activeQuyType}
                precomputedSuggestions={[]}
              />
            )}

            {noData && (
              <div className="text-center py-12">
                <p className="text-muted-foreground text-lg">Chưa có dữ liệu SIM</p>
                <Button onClick={forceReload} variant="outline" className="mt-4 gap-2">
                  <RefreshCw className="w-4 h-4" />
                  Tải lại
                </Button>
              </div>
            )}
          </div>

          {/* Đơn hàng gần đây — bản MOBILE/tablet (desktop hiện ở cột phải bên dưới).
              Trước đây khối này chỉ nằm trong <aside hidden lg:block> nên mobile
              không thấy social proof "sim đã bán gần đây" (A Khoa 22/09). */}
          <div className="lg:hidden mt-6">
            <RightSidebar />
          </div>
        </section>

        <aside className="hidden lg:block w-[220px] flex-shrink-0">
          <RightSidebar />
        </aside>
      </div>

      <ProcessSteps />

      <section className="my-8">
        <IntroSection simCount={catalogueTotal} />
      </section>

      {showBackToTop && (
        <button
          onClick={scrollToTop}
          className="fixed left-4 z-[60] w-11 h-11 md:w-12 md:h-12 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center hover:bg-primary/90 transition-colors duration-200 animate-fade-in"
          style={{ bottom: "calc(var(--sticky-cta-height) + 12px)" }}
          aria-label="Về đầu trang"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
    </>
  );
};

export default SimBrowser;
