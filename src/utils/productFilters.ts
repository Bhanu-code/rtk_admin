// src/utils/productFilters.ts
// Pure logic for the Products page: gemstone detection, search, filters, sorting.
// No React here, so it can be tested on its own.

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ProductAttributes {
  origin?: string | null;
  color?: string | null;
  shape_cut?: string | null;
  treatment?: string | null;
  certification?: string | null;
  certificate_no?: string | null;
  species?: string | null;
  variety?: string | null;
  weight_gms?: number | null;
  weight_carat?: number | null;
  weight_ratti?: number | null;
  length?: number | null;
  width?: number | null;
  height?: number | null;
}

export interface AdminProduct {
  id: string;
  name?: string | null;
  sku?: string | null;
  category?: string | null;
  subcategory?: string | null;
  quantity?: number | null;
  actual_price?: number | null;
  sale_price?: number | null;
  status?: string | null;
  base_img_url?: string | null;
  gemblog_id?: string | null;
  created_at?: string | null;
  attributes?: ProductAttributes | null;
}

export const FACET_KEYS = [
  "gem", "category", "status", "stock",
  "shape", "color", "origin", "treatment", "certification",
] as const;
export type FacetKey = (typeof FACET_KEYS)[number];

export const RANGE_KEYS = ["price", "carat", "ratti", "length", "width", "height"] as const;
export type RangeKey = (typeof RANGE_KEYS)[number];

export interface Range { min: string; max: string }

export interface ProductFilterState {
  q: string;
  size: string; // "10x8" or "10x8x5", in mm
  tol: string;  // +/- tolerance for size, in mm
  facets: Record<FacetKey, string[]>;
  ranges: Record<RangeKey, Range>;
}

export interface FacetOption { key: string; label: string; count: number }

export const DEFAULT_TOLERANCE = "0.5";

// ─── Gemstones ────────────────────────────────────────────────────────────────
// Same prefixes as AddProductModal / EditProductPage. The gemstone name itself is
// not saved on a product, but its SKU prefix is, so the prefix decides the gemstone.

const GEMSTONES: Record<string, { name: string; color: string }> = {
  EMR: { name: "Emerald",     color: "#10b981" },
  RUB: { name: "Ruby",        color: "#ef4444" },
  SAP: { name: "Sapphire",    color: "#3b82f6" },
  DMD: { name: "Diamond",     color: "#cbd5e1" },
  ZIR: { name: "Zircon",      color: "#8b5cf6" },
  PRL: { name: "Pearl",       color: "#f1f5f9" },
  TPZ: { name: "Topaz",       color: "#f59e0b" },
  AMT: { name: "Amethyst",    color: "#a855f7" },
  OPL: { name: "Opal",        color: "#06b6d4" },
  AQM: { name: "Aquamarine",  color: "#22d3ee" },
  GRN: { name: "Garnet",      color: "#dc2626" },
  TRQ: { name: "Turquoise",   color: "#14b8a6" },
  PRD: { name: "Peridot",     color: "#84cc16" },
  TNZ: { name: "Tanzanite",   color: "#7c3aed" },
  ALX: { name: "Alexandrite", color: "#059669" },
  SPN: { name: "Spinel",      color: "#f43f5e" },
  CTR: { name: "Citrine",     color: "#eab308" },
  MST: { name: "Moonstone",   color: "#94a3b8" },
  LBR: { name: "Labradorite", color: "#6366f1" },
  MRG: { name: "Morganite",   color: "#fb7185" },
};

const FALLBACK_COLOR = "#64748b";

export interface GemInfo { key: string; label: string; color: string }

export const getGem = (p: AdminProduct): GemInfo => {
  const prefix = (p.sku ?? "").split("-")[0].trim().toUpperCase();
  const known = GEMSTONES[prefix];
  if (known) return { key: known.name.toLowerCase(), label: known.name, color: known.color };

  // Older or hand-typed SKU: look for a gemstone name in the product name
  const name = (p.name ?? "").toLowerCase();
  const byName = Object.values(GEMSTONES).find((g) =>
    new RegExp(`\\b${g.name.toLowerCase()}\\b`).test(name)
  );
  if (byName) return { key: byName.name.toLowerCase(), label: byName.name, color: byName.color };

  return { key: "other", label: "Other", color: FALLBACK_COLOR };
};

// ─── Value helpers ────────────────────────────────────────────────────────────

const clean = (v: unknown) => String(v ?? "").trim().replace(/\s+/g, " ");
const norm = (v: unknown) => clean(v).toLowerCase();

// The API saves 0 when a measurement was left empty, so 0 means "not entered"
const measured = (v: number | null | undefined): number | null =>
  typeof v === "number" && v > 0 ? v : null;

export const getPrice = (p: AdminProduct): number => p.sale_price || p.actual_price || 0;

export const getStockKey = (qty: number | null | undefined): "in" | "low" | "out" => {
  if (qty == null) return "in"; // stock is not tracked, and the website keeps selling it
  if (qty <= 0) return "out";
  return qty <= 10 ? "low" : "in";
};

const STOCK_LABELS: Record<string, string> = {
  in: "In stock (over 10)", low: "Low stock (1-10)", out: "Out of stock",
};

const rangeValue = (p: AdminProduct, key: RangeKey): number | null => {
  const a = p.attributes;
  switch (key) {
    case "price":  return getPrice(p);
    case "carat":  return measured(a?.weight_carat);
    case "ratti":  return measured(a?.weight_ratti);
    case "length": return measured(a?.length);
    case "width":  return measured(a?.width);
    case "height": return measured(a?.height);
  }
};

const facetValue = (p: AdminProduct, key: FacetKey): { key: string; label: string } | null => {
  const a = p.attributes;
  const text = (v: unknown) => (norm(v) ? { key: norm(v), label: clean(v) } : null);
  switch (key) {
    case "gem": { const g = getGem(p); return { key: g.key, label: g.label }; }
    case "stock": { const s = getStockKey(p.quantity); return { key: s, label: STOCK_LABELS[s] }; }
    case "category":      return text(p.category);
    case "status":        return text(p.status || "Draft");
    case "shape":         return text(a?.shape_cut);
    case "color":         return text(a?.color);
    case "origin":        return text(a?.origin);
    case "treatment":     return text(a?.treatment);
    case "certification": return text(a?.certification);
  }
};

export const formatSize = (p: AdminProduct): string | null => {
  const a = p.attributes;
  const dims = [measured(a?.length), measured(a?.width), measured(a?.height)]
    .filter((d): d is number => d !== null);
  return dims.length ? `${dims.join(" × ")} mm` : null;
};

// ─── Size search ──────────────────────────────────────────────────────────────

/** "10x8", "10 X 8 x 5", "10*8", "10×8 mm" → [10, 8, 5?]. Null if it isn't a size. */
export const parseSize = (input: string): number[] | null => {
  const s = input.toLowerCase().replace(/mm/g, "").replace(/\s+/g, "");
  if (!s) return null;
  const parts = s.split(/[x×*]/).filter(Boolean);
  if (!parts.length || parts.length > 3) return null;
  const nums = parts.map(Number);
  return nums.every((n) => Number.isFinite(n) && n > 0) ? nums : null;
};

const matchesSize = (p: AdminProduct, dims: number[], tol: number): boolean => {
  const L = measured(p.attributes?.length);
  const W = measured(p.attributes?.width);
  const H = measured(p.attributes?.height);
  // Tiny epsilon so 10.5 still matches 10 +/- 0.5 despite float rounding
  const near = (a: number | null, b: number) => a !== null && Math.abs(a - b) <= tol + 1e-9;

  if (dims.length === 1) return near(L, dims[0]) || near(W, dims[0]);
  // 10x8 and 8x10 are the same stone turned round
  const face =
    (near(L, dims[0]) && near(W, dims[1])) || (near(L, dims[1]) && near(W, dims[0]));
  return dims.length === 2 ? face : face && near(H, dims[2]);
};

// ─── Filtering ────────────────────────────────────────────────────────────────

const matchesText = (p: AdminProduct, words: string[]): boolean => {
  if (!words.length) return true;
  const a = p.attributes;
  const haystack = [
    p.name, p.sku, p.category, p.subcategory, getGem(p).label,
    a?.certificate_no, a?.origin, a?.color, a?.shape_cut, a?.species, a?.variety,
  ].map(norm).join(" ");
  return words.every((w) => haystack.includes(w));
};

const matchesRange = (value: number | null, range: Range): boolean => {
  const min = range.min === "" ? null : Number(range.min);
  const max = range.max === "" ? null : Number(range.max);
  if (min === null && max === null) return true;
  if (value === null) return false;
  return (min === null || value >= min) && (max === null || value <= max);
};

/** `skip` leaves one facet out, so its own options keep useful counts. */
export const filterProducts = (
  products: AdminProduct[], f: ProductFilterState, skip?: FacetKey
): AdminProduct[] => {
  const words = norm(f.q).split(" ").filter(Boolean);
  const dims = parseSize(f.size);
  const tol = Math.max(0, Number(f.tol) || 0);

  return products.filter((p) =>
    matchesText(p, words) &&
    (!dims || matchesSize(p, dims, tol)) &&
    RANGE_KEYS.every((k) => matchesRange(rangeValue(p, k), f.ranges[k])) &&
    FACET_KEYS.every((k) => {
      if (k === skip || !f.facets[k].length) return true;
      const v = facetValue(p, k);
      return v !== null && f.facets[k].includes(v.key);
    })
  );
};

export const getFacetOptions = (
  products: AdminProduct[], f: ProductFilterState, key: FacetKey
): FacetOption[] => {
  const options = new Map<string, FacetOption>();
  products.forEach((p) => {
    const v = facetValue(p, key);
    if (v && !options.has(v.key)) options.set(v.key, { ...v, count: 0 });
  });
  filterProducts(products, f, key).forEach((p) => {
    const v = facetValue(p, key);
    if (v) options.get(v.key)!.count += 1;
  });
  return [...options.values()].sort((a, b) =>
    a.key === "other" ? 1 : b.key === "other" ? -1 : a.label.localeCompare(b.label)
  );
};

// ─── Sorting ──────────────────────────────────────────────────────────────────

export const SORT_OPTIONS = [
  { value: "newest",      label: "Newest first" },
  { value: "oldest",      label: "Oldest first" },
  { value: "name-asc",    label: "Name: A to Z" },
  { value: "name-desc",   label: "Name: Z to A" },
  { value: "sku-asc",     label: "SKU: ascending" },
  { value: "sku-desc",    label: "SKU: descending" },
  { value: "price-asc",   label: "Price: low to high" },
  { value: "price-desc",  label: "Price: high to low" },
  { value: "carat-asc",   label: "Weight: light to heavy" },
  { value: "carat-desc",  label: "Weight: heavy to light" },
  { value: "size-asc",    label: "Size: small to large" },
  { value: "size-desc",   label: "Size: large to small" },
  { value: "stock-asc",   label: "Stock: low to high" },
  { value: "stock-desc",  label: "Stock: high to low" },
] as const;
export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

const sortKey = (p: AdminProduct, field: string): string | number | null => {
  switch (field) {
    case "name":  return norm(p.name) || null;
    case "sku":   return norm(p.sku) || null;
    case "price": return getPrice(p);
    case "carat": return measured(p.attributes?.weight_carat);
    case "stock": return p.quantity ?? 0;
    case "size": {
      // Face area: what a buyer means by a "bigger" stone
      const L = measured(p.attributes?.length);
      const W = measured(p.attributes?.width);
      return L !== null && W !== null ? L * W : null;
    }
    default: return p.created_at ? new Date(p.created_at).getTime() : null;
  }
};

export const sortProducts = (products: AdminProduct[], sort: SortValue): AdminProduct[] => {
  const [field, dir] =
    sort === "newest" ? ["date", "desc"] : sort === "oldest" ? ["date", "asc"] : sort.split("-");
  const sign = dir === "desc" ? -1 : 1;

  return products
    .map((p) => ({ p, k: sortKey(p, field) }))
    .sort((a, b) => {
      // Products with no value go last in both directions
      if (a.k === null || b.k === null) return a.k === b.k ? 0 : a.k === null ? 1 : -1;
      if (typeof a.k === "string" || typeof b.k === "string")
        return sign * String(a.k).localeCompare(String(b.k), undefined, { numeric: true });
      return sign * (a.k - b.k);
    })
    .map(({ p }) => p);
};

// ─── Gemstone groups ──────────────────────────────────────────────────────────

export interface GemGroup extends GemInfo {
  products: AdminProduct[];
  value: number; // price x quantity
  minCarat: number | null;
  maxCarat: number | null;
}

export const groupByGem = (products: AdminProduct[]): GemGroup[] => {
  const groups = new Map<string, GemGroup>();
  products.forEach((p) => {
    const gem = getGem(p);
    const g = groups.get(gem.key) ??
      { ...gem, products: [], value: 0, minCarat: null, maxCarat: null };
    g.products.push(p);
    g.value += getPrice(p) * Math.max(0, p.quantity ?? 0);
    const c = measured(p.attributes?.weight_carat);
    if (c !== null) {
      g.minCarat = g.minCarat === null ? c : Math.min(g.minCarat, c);
      g.maxCarat = g.maxCarat === null ? c : Math.max(g.maxCarat, c);
    }
    groups.set(gem.key, g);
  });
  return [...groups.values()].sort((a, b) =>
    a.key === "other" ? 1 : b.key === "other" ? -1 : a.label.localeCompare(b.label)
  );
};

// ─── URL <-> filters (so Back and refresh keep the list as it was) ────────────

export const readFilters = (params: URLSearchParams): ProductFilterState => {
  const facets = {} as Record<FacetKey, string[]>;
  FACET_KEYS.forEach((k) => { facets[k] = params.getAll(k); });
  const num = (key: string) => {
    const v = params.get(key) ?? "";
    return /^\d*\.?\d*$/.test(v) && v !== "." ? v : "";
  };
  const ranges = {} as Record<RangeKey, Range>;
  RANGE_KEYS.forEach((k) => { ranges[k] = { min: num(`${k}Min`), max: num(`${k}Max`) }; });
  return {
    q: params.get("q") ?? "",
    size: params.get("size") ?? "",
    tol: params.has("tol") ? num("tol") : DEFAULT_TOLERANCE,
    facets,
    ranges,
  };
};
