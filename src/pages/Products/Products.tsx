import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from 'react-query';
import {
  AlertCircle, ArrowDown, ArrowUp, ChevronDown, ChevronRight, Eye, Gem, LayoutGrid,
  List, Package, Pencil, Plus, Search, ShoppingBag, SlidersHorizontal, TrendingDown, X,
} from 'lucide-react';
import { userRequest } from '@/utils/requestMethods';
import AddProductModal from '@/components/AddProductModal';
import ProductFilters from '@/components/ProductFilters';
import {
  AdminProduct, DEFAULT_TOLERANCE, FACET_KEYS, FacetKey, FacetOption, RANGE_KEYS, SORT_OPTIONS,
  SortValue, filterProducts, formatSize, getFacetOptions, getGem, getPrice, getStockKey,
  groupByGem, parseSize, readFilters, sortProducts,
} from '@/utils/productFilters';

type View = 'gemstone' | 'table' | 'grid';

const PAGE_SIZE = 24;

const VIEWS: { value: View; label: string; icon: typeof Gem }[] = [
  { value: 'gemstone', label: 'By gemstone', icon: Gem },
  { value: 'table',    label: 'Table',       icon: List },
  { value: 'grid',     label: 'Grid',        icon: LayoutGrid },
];

const RANGE_LABELS: Record<string, string> = {
  price: 'Price ₹', carat: 'Carat', ratti: 'Ratti', length: 'Length mm', width: 'Width mm', height: 'Height mm',
};

const STATUS_BADGE: Record<string, string> = {
  Public:  'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
  Feature: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
  Draft:   'bg-amber-500/10 text-amber-400 border border-amber-500/20',
};

const STOCK_BADGE = {
  out: 'bg-red-500/10 text-red-400 border border-red-500/20',
  low: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
  in:  'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
};

const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

const onImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  img.onerror = null;
  img.style.visibility = 'hidden';
};

// ─── Small pieces ─────────────────────────────────────────────────────────────

const StatusBadge = ({ status }: { status?: string | null }) => (
  <span className={`inline-block text-xs px-2.5 py-1 rounded-full font-medium ${
    STATUS_BADGE[status || 'Draft'] ?? 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
  }`}>
    {status || 'Draft'}
  </span>
);

const StockBadge = ({ quantity }: { quantity?: number | null }) => {
  const key = getStockKey(quantity);
  return (
    <span className={`inline-block whitespace-nowrap text-xs px-2.5 py-1 rounded-full font-medium ${STOCK_BADGE[key]}`}>
      {key === 'out' ? 'Out of stock' : `${quantity} in stock`}
    </span>
  );
};

const Price = ({ product }: { product: AdminProduct }) => (
  <>
    <span className="font-semibold text-white">{rupees(getPrice(product))}</span>
    {!!product.sale_price && !!product.actual_price && product.sale_price < product.actual_price && (
      <span className="ml-2 text-xs text-slate-500 line-through">{rupees(product.actual_price)}</span>
    )}
  </>
);

// ─── Table ────────────────────────────────────────────────────────────────────

const COLUMNS: { label: string; field?: string }[] = [
  { label: 'Product', field: 'name' },
  { label: 'SKU',     field: 'sku' },
  { label: 'Size',    field: 'size' },
  { label: 'Weight',  field: 'carat' },
  { label: 'Shape / Origin' },
  { label: 'Price',   field: 'price' },
  { label: 'Stock',   field: 'stock' },
  { label: 'Status' },
];

const ProductTable = ({
  products, sort, onSort,
}: {
  products: AdminProduct[]; sort: SortValue; onSort: (s: SortValue) => void;
}) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-[960px] text-sm text-left">
      <thead className="text-xs text-slate-500 border-b border-white/5">
        <tr>
          {COLUMNS.map(({ label, field }) => {
            const active = !!field && sort.startsWith(`${field}-`);
            const desc = active && sort.endsWith('-desc');
            return (
              <th key={label} className="px-4 py-3 font-medium" aria-sort={active ? (desc ? 'descending' : 'ascending') : undefined}>
                {field ? (
                  <button
                    type="button"
                    onClick={() => onSort(`${field}-${active && !desc ? 'desc' : 'asc'}` as SortValue)}
                    className={`inline-flex items-center gap-1 hover:text-white ${active ? 'text-white' : ''}`}
                  >
                    {label}
                    {active && (desc ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                  </button>
                ) : label}
              </th>
            );
          })}
          <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody className="divide-y divide-white/5">
        {products.map((p) => {
          const a = p.attributes;
          return (
            <tr key={p.id} className="text-slate-300 hover:bg-white/[0.02]">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 flex-shrink-0 rounded-lg bg-slate-950 overflow-hidden">
                    {p.base_img_url && (
                      <img src={p.base_img_url} alt="" loading="lazy" onError={onImageError} className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <Link to={`/home/products/view/${p.id}`} className="block max-w-[240px] truncate text-white hover:text-indigo-300">
                      {p.name}
                    </Link>
                    <span className="flex items-center gap-1.5 text-xs text-slate-500">
                      <span className="h-2 w-2 rounded-full" style={{ background: getGem(p).color }} />
                      {getGem(p).label}
                    </span>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{p.sku}</td>
              <td className="px-4 py-3 whitespace-nowrap">{formatSize(p) ?? '—'}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                {a?.weight_carat ? `${a.weight_carat} ct` : '—'}
                {!!a?.weight_ratti && <span className="block text-xs text-slate-500">{a.weight_ratti} ratti</span>}
              </td>
              <td className="px-4 py-3">
                {a?.shape_cut || '—'}
                {a?.origin && <span className="block text-xs text-slate-500">{a.origin}</span>}
              </td>
              <td className="px-4 py-3 whitespace-nowrap"><Price product={p} /></td>
              <td className="px-4 py-3"><StockBadge quantity={p.quantity} /></td>
              <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
              <td className="px-4 py-3">
                <div className="flex gap-1">
                  <Link to={`/home/products/view/${p.id}`} aria-label={`View ${p.name}`} title="View" className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                    <Eye className="h-4 w-4" />
                  </Link>
                  <Link to={`/home/products/edit/${p.id}`} aria-label={`Edit ${p.name}`} title="Edit" className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                    <Pencil className="h-4 w-4" />
                  </Link>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

// ─── Grid ─────────────────────────────────────────────────────────────────────

const ProductGrid = ({ products }: { products: AdminProduct[] }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
    {products.map((p) => (
      <div key={p.id} className="bg-slate-900 border border-white/5 rounded-2xl overflow-hidden hover:border-white/20 transition-colors">
        <div className="relative aspect-[16/13] bg-slate-950">
          {p.base_img_url && (
            <img src={p.base_img_url} alt={p.name ?? ''} loading="lazy" onError={onImageError} className="h-full w-full object-cover" />
          )}
          <div className="absolute top-3 left-3 rounded-full bg-slate-950/80"><StatusBadge status={p.status} /></div>
        </div>
        <div className="p-5 space-y-3">
          <div>
            <h3 className="font-medium text-white line-clamp-2 leading-tight">{p.name}</h3>
            <p className="text-xs text-slate-500 mt-1">{getGem(p).label} · {p.sku}</p>
          </div>
          <p className="text-xs text-slate-400">
            {[formatSize(p), p.attributes?.weight_carat ? `${p.attributes.weight_carat} ct` : null]
              .filter(Boolean).join(' · ') || 'No size or weight entered'}
          </p>
          <div className="text-lg"><Price product={p} /></div>
          <div className="flex items-center justify-between pt-3 border-t border-white/5">
            <StockBadge quantity={p.quantity} />
            <Link to={`/home/products/view/${p.id}`} className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300">
              <Eye className="h-4 w-4" /> View details
            </Link>
          </div>
        </div>
      </div>
    ))}
  </div>
);

// ─── Page ─────────────────────────────────────────────────────────────────────

const Products = () => {
  // Filters live in page state so typing stays instant, and are copied to the URL
  // shortly after, so Back, refresh and shared links restore the same list.
  const [urlParams, setUrlParams] = useSearchParams();
  const [params, setParams] = useState(() => new URLSearchParams(urlParams));

  useEffect(() => {
    if (params.toString() === urlParams.toString()) return;
    const timer = setTimeout(() => setUrlParams(params, { replace: true }), 250);
    return () => clearTimeout(timer);
  }, [params, urlParams, setUrlParams]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [toggledGems, setToggledGems] = useState<Record<string, boolean>>({});

  const { data: AllProducts, isLoading, isError, refetch } = useQuery(
    'get-all-products',
    async () => {
      const res: any = await userRequest({ url: `/product`, method: 'get' });
      // userRequest returns errors instead of throwing them
      if (!Array.isArray(res?.data)) throw new Error(res?.message || 'Failed to load products');
      return res;
    },
    {
      onError: (e: any) => console.error('Failed to fetch products:', e),
      staleTime: 1000 * 60 * 5, // image URLs from the API expire after 1 hour
    }
  );

  const products: AdminProduct[] = useMemo(() => AllProducts?.data ?? [], [AllProducts]);

  // ── Current filters ─────────────────────────────────────────────────────────
  const filters = useMemo(() => readFilters(params), [params]);
  const sort: SortValue = SORT_OPTIONS.find((o) => o.value === params.get('sort'))?.value ?? 'newest';
  const view: View = VIEWS.find((v) => v.value === params.get('view'))?.value ?? 'gemstone';

  const update = (change: (next: URLSearchParams) => void, keepPage = false) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      change(next);
      if (!keepPage) next.delete('page');
      return next;
    });

  const setParam = (key: string, value: string) =>
    update((next) => {
      // An empty tolerance is kept, so the box can be cleared while typing
      if (value === '' && key !== 'tol') next.delete(key); else next.set(key, value);
    });

  const toggleFacet = (key: FacetKey, value: string) =>
    update((next) => {
      const current = next.getAll(key);
      next.delete(key);
      (current.includes(value) ? current.filter((v) => v !== value) : [...current, value])
        .forEach((v) => next.append(key, v));
    });

  const clearFilters = () =>
    update((next) => {
      ['q', 'size', 'tol', ...FACET_KEYS, ...RANGE_KEYS.flatMap((k) => [`${k}Min`, `${k}Max`])]
        .forEach((k) => next.delete(k));
    });

  // ── Derived data ────────────────────────────────────────────────────────────
  const results = useMemo(
    () => sortProducts(filterProducts(products, filters), sort),
    [products, filters, sort]
  );
  const options = useMemo(() => {
    const all = {} as Record<FacetKey, FacetOption[]>;
    FACET_KEYS.forEach((k) => { all[k] = getFacetOptions(products, filters, k); });
    return all;
  }, [products, filters]);
  const groups = useMemo(() => groupByGem(results), [results]);

  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const page = Math.min(pageCount, Math.max(1, Math.floor(Number(params.get('page')) || 1)));
  const pageItems = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const goToPage = (n: number) => update((next) => next.set('page', String(n)), true);

  // ── Active filter chips ─────────────────────────────────────────────────────
  const chips: { id: string; label: string; remove: () => void }[] = [];
  if (parseSize(filters.size))
    chips.push({
      id: 'size', label: `Size ${filters.size} (±${Number(filters.tol) || 0} mm)`,
      remove: () => update((n) => { n.delete('size'); n.delete('tol'); }),
    });
  RANGE_KEYS.forEach((k) => {
    const { min, max } = filters.ranges[k];
    if (min || max)
      chips.push({
        id: k, label: `${RANGE_LABELS[k]} ${min && max ? `${min}–${max}` : min ? `from ${min}` : `up to ${max}`}`,
        remove: () => update((n) => { n.delete(`${k}Min`); n.delete(`${k}Max`); }),
      });
  });
  FACET_KEYS.forEach((k) => filters.facets[k].forEach((v) =>
    chips.push({
      id: `${k}:${v}`, label: options[k].find((o) => o.key === v)?.label ?? v,
      remove: () => toggleFacet(k, v),
    })
  ));
  const hasFilters = chips.length > 0 || filters.q !== '' || filters.size !== '' || filters.tol !== DEFAULT_TOLERANCE;
  const panelCount = chips.filter((c) => !c.id.startsWith('gem:')).length;

  // ── Render ──────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500" />
      </div>
    );
  }

  if (isError && !products.length) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] bg-slate-950 text-center p-6">
        <AlertCircle className="h-12 w-12 text-red-400 mb-4" />
        <p className="text-lg text-white">Products could not be loaded</p>
        <p className="text-sm text-slate-500 mt-1">Check your connection, then try again.</p>
        <button onClick={() => refetch()} className="mt-5 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm rounded-xl">
          Try again
        </button>
      </div>
    );
  }

  const stats = [
    { label: 'Total products', value: products.length, icon: ShoppingBag, tone: 'bg-indigo-500/10 text-indigo-400', stock: null },
    { label: 'Low stock',    value: products.filter((p) => getStockKey(p.quantity) === 'low').length, icon: TrendingDown, tone: 'bg-amber-500/10 text-amber-400', stock: 'low' },
    { label: 'Out of stock', value: products.filter((p) => getStockKey(p.quantity) === 'out').length, icon: AlertCircle,  tone: 'bg-red-500/10 text-red-400',     stock: 'out' },
  ];

  return (
    <div className="p-4 md:p-6 space-y-6 bg-slate-950 min-h-screen">
      {showAddModal && <AddProductModal onClose={() => setShowAddModal(false)} />}

      {/* Header */}
      <div className="flex flex-wrap gap-4 justify-between items-center">
        <h1 className="text-2xl font-semibold text-white">Products</h1>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-colors"
        >
          <Plus className="h-4 w-4" /> Add new product
        </button>
      </div>

      {/* Stats: click a stock card to filter by it */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((s) => {
          const active = !!s.stock && filters.facets.stock.includes(s.stock);
          return (
            <button
              key={s.label}
              type="button"
              aria-pressed={s.stock ? active : undefined}
              onClick={() => (s.stock ? toggleFacet('stock', s.stock) : clearFilters())}
              className={`text-left bg-slate-900 border rounded-2xl p-5 flex items-center gap-4 transition-colors ${
                active ? 'border-indigo-500/60' : 'border-white/5 hover:border-white/20'
              }`}
            >
              <span className={`p-3 rounded-xl ${s.tone}`}><s.icon className="h-5 w-5" /></span>
              <span>
                <span className="block text-sm text-slate-500">{s.label}</span>
                <span className="block text-2xl font-semibold text-white">{s.value}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Search, sort, filters */}
      <div className="bg-slate-900 border border-white/5 rounded-2xl p-5">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              aria-label="Search products"
              placeholder="Search name, SKU, certificate no., origin, color, shape..."
              className="w-full bg-slate-950 border border-white/10 text-white placeholder:text-slate-500 text-sm rounded-xl pl-11 pr-4 py-2.5 focus:outline-none focus:border-indigo-500"
              value={filters.q}
              onChange={(e) => setParam('q', e.target.value)}
            />
          </div>
          <div className="flex gap-3">
            <div className="relative flex-1 lg:w-56">
              <select
                aria-label="Sort products"
                className="w-full appearance-none bg-slate-950 border border-white/10 text-slate-300 text-sm rounded-xl pl-4 pr-10 py-2.5 focus:outline-none focus:border-indigo-500 cursor-pointer"
                value={sort}
                onChange={(e) => setParam('sort', e.target.value)}
              >
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value} className="bg-slate-900">{o.label}</option>)}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
            </div>
            <button
              type="button"
              aria-expanded={showFilters}
              onClick={() => setShowFilters((s) => !s)}
              className={`flex items-center gap-2 px-4 py-2.5 border text-sm rounded-xl transition-colors ${
                showFilters || panelCount ? 'border-indigo-500/60 text-white' : 'border-white/10 text-slate-300 hover:border-white/20'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters{panelCount > 0 && ` (${panelCount})`}
            </button>
          </div>
        </div>

        {/* Gemstones */}
        <div className="flex flex-wrap gap-2 mt-4">
          {options.gem.map((g) => {
            const active = filters.facets.gem.includes(g.key);
            return (
              <button
                key={g.key}
                type="button"
                aria-pressed={active}
                onClick={() => toggleFacet('gem', g.key)}
                className={`px-3 py-1.5 rounded-full border text-xs transition-colors ${
                  active ? 'bg-indigo-500/20 border-indigo-500/60 text-white' : 'border-white/10 text-slate-400 hover:text-white hover:border-white/20'
                }`}
              >
                {g.label} <span className="ml-1 text-slate-500">{g.count}</span>
              </button>
            );
          })}
        </div>

        {showFilters && (
          <ProductFilters filters={filters} options={options} onParam={setParam} onToggle={toggleFacet} />
        )}
      </div>

      {/* Result count, active filters, view switch */}
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-slate-400" aria-live="polite">
          {hasFilters ? `${results.length} of ${products.length} products` : `${products.length} products`}
        </p>
        {chips.map((c) => (
          <button key={c.id} type="button" onClick={c.remove} aria-label={`Remove filter ${c.label}`}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 text-xs text-slate-300 hover:bg-white/10">
            <span className="inline-block first-letter:uppercase">{c.label}</span> <X className="h-3 w-3" />
          </button>
        ))}
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="text-xs text-indigo-400 hover:text-indigo-300">Clear all</button>
        )}
        <div className="ml-auto flex border border-white/10 rounded-xl overflow-hidden">
          {VIEWS.map((v) => (
            <button key={v.value} type="button" aria-pressed={view === v.value} onClick={() => setParam('view', v.value)}
              className={`flex items-center gap-2 px-3 py-2 text-xs ${view === v.value ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'}`}>
              <v.icon className="h-4 w-4" /> <span className="hidden sm:inline">{v.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {results.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Package className="h-14 w-14 text-slate-600 mb-4" />
          <p className="text-lg text-slate-300">{products.length ? 'No products match these filters' : 'No products yet'}</p>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="mt-3 text-sm text-indigo-400 hover:text-indigo-300">Clear all filters</button>
          )}
        </div>
      ) : view === 'gemstone' ? (
        <div className="space-y-3">
          {groups.map((g) => {
            // Few groups: open by default. Many: closed, so the page reads as a list of gemstones.
            const open = toggledGems[g.key] ?? groups.length <= 3;
            return (
              <section key={g.key} className="bg-slate-900 border border-white/5 rounded-2xl overflow-hidden">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setToggledGems((t) => ({ ...t, [g.key]: !open }))}
                  className="w-full flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-4 text-left hover:bg-white/[0.02]"
                >
                  <span className="flex items-center gap-3 min-w-[170px]">
                    <ChevronRight className={`h-4 w-4 text-slate-500 transition-transform ${open ? 'rotate-90' : ''}`} />
                    <span className="h-3 w-3 rounded-full" style={{ background: g.color }} />
                    <span className="font-medium text-white">{g.label}</span>
                  </span>
                  <span className="text-sm text-slate-400">{g.products.length} {g.products.length === 1 ? 'product' : 'products'}</span>
                  {g.minCarat !== null && (
                    <span className="text-sm text-slate-400">
                      {g.minCarat === g.maxCarat ? g.minCarat : `${g.minCarat}–${g.maxCarat}`} ct
                    </span>
                  )}
                  <span className="text-sm text-slate-400">Stock value {rupees(g.value)}</span>
                </button>
                {open && (
                  <div className="border-t border-white/5">
                    <ProductTable products={g.products} sort={sort} onSort={(s) => setParam('sort', s)} />
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <>
          {view === 'table' ? (
            <div className="bg-slate-900 border border-white/5 rounded-2xl overflow-hidden">
              <ProductTable products={pageItems} sort={sort} onSort={(s) => setParam('sort', s)} />
            </div>
          ) : (
            <ProductGrid products={pageItems} />
          )}
          {pageCount > 1 && (
            <div className="flex items-center justify-center gap-4 text-sm text-slate-400">
              <button type="button" disabled={page === 1} onClick={() => goToPage(page - 1)}
                className="px-4 py-2 border border-white/10 rounded-lg hover:text-white disabled:opacity-40 disabled:cursor-not-allowed">Previous</button>
              <span>Page {page} of {pageCount}</span>
              <button type="button" disabled={page === pageCount} onClick={() => goToPage(page + 1)}
                className="px-4 py-2 border border-white/10 rounded-lg hover:text-white disabled:opacity-40 disabled:cursor-not-allowed">Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Products;
