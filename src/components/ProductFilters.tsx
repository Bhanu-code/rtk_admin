// src/components/ProductFilters.tsx
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  FacetKey, FacetOption, ProductFilterState, RangeKey, parseSize,
} from "@/utils/productFilters";

const inputCls =
  "w-full min-w-0 bg-slate-950 border border-white/10 text-slate-200 placeholder:text-slate-500 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500";

const FACETS: { key: FacetKey; label: string }[] = [
  { key: "category",      label: "Category" },
  { key: "status",        label: "Status" },
  { key: "stock",         label: "Stock" },
  { key: "shape",         label: "Shape and cut" },
  { key: "color",         label: "Color" },
  { key: "origin",        label: "Origin" },
  { key: "treatment",     label: "Treatment" },
  { key: "certification", label: "Certification" },
];

const RANGES: { key: RangeKey; label: string }[] = [
  { key: "price",  label: "Price (₹)" },
  { key: "carat",  label: "Weight (carat)" },
  { key: "ratti",  label: "Weight (ratti)" },
  { key: "length", label: "Length (mm)" },
  { key: "width",  label: "Width (mm)" },
  { key: "height", label: "Height (mm)" },
];

interface Props {
  filters: ProductFilterState;
  options: Record<FacetKey, FacetOption[]>;
  onParam: (key: string, value: string) => void;
  onToggle: (key: FacetKey, value: string) => void;
}

const FacetDropdown = ({
  label, options, selected, onToggle,
}: {
  label: string; options: FacetOption[]; selected: string[]; onToggle: (value: string) => void;
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Not blur alone: Safari on macOS doesn't focus buttons and checkboxes on click
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative"
      onBlur={(e) => {
        const next = e.relatedTarget as Node | null;
        if (next && !e.currentTarget.contains(next)) setOpen(false);
      }}
      onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
    >
      <button
        type="button"
        aria-expanded={open}
        disabled={!options.length}
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between gap-2 bg-slate-950 border text-sm rounded-lg px-3 py-2 disabled:opacity-40 disabled:cursor-not-allowed ${
          selected.length ? "border-indigo-500/60 text-white" : "border-white/10 text-slate-300"
        }`}
      >
        <span className="truncate">{label}{selected.length > 0 && ` (${selected.length})`}</span>
        <ChevronDown className="h-4 w-4 text-slate-500 flex-shrink-0" />
      </button>
      {open && (
        <div className="absolute z-20 mt-1 w-full min-w-[220px] max-h-64 overflow-y-auto bg-slate-900 border border-white/10 rounded-lg p-1 shadow-xl">
          {options.map((o) => (
            <label key={o.key} className="flex items-center gap-2 px-2 py-1.5 rounded text-sm text-slate-300 hover:bg-white/5 cursor-pointer">
              <input
                type="checkbox"
                className="accent-indigo-500"
                checked={selected.includes(o.key)}
                onChange={() => onToggle(o.key)}
              />
              <span className="flex-1 truncate capitalize">{o.label}</span>
              <span className="text-xs text-slate-500">{o.count}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
};

const ProductFilters = ({ filters, options, onParam, onToggle }: Props) => {
  const sizeInvalid = filters.size.trim() !== "" && !parseSize(filters.size);

  const numeric = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    if (/^\d*\.?\d*$/.test(e.target.value)) onParam(key, e.target.value === "." ? "0." : e.target.value);
  };

  return (
    <div className="space-y-5 pt-5 mt-5 border-t border-white/5">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-3 max-w-xl">
        <label className="text-xs text-slate-400 space-y-1.5">
          <span className="block">Find by size (mm)</span>
          <input
            className={`${inputCls} ${sizeInvalid ? "border-red-500/60" : ""}`}
            placeholder="10x8 or 10x8x5"
            value={filters.size}
            onChange={(e) => onParam("size", e.target.value)}
          />
          {sizeInvalid && <span className="block text-red-400">Enter a size like 10x8 or 10x8x5</span>}
        </label>
        <label className="text-xs text-slate-400 space-y-1.5">
          <span className="block">Tolerance (± mm)</span>
          <input className={inputCls} inputMode="decimal" value={filters.tol} onChange={numeric("tol")} />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {RANGES.map(({ key, label }) => (
          <fieldset key={key} className="min-w-0">
            <legend className="text-xs text-slate-400 mb-1.5">{label}</legend>
            <div className="flex items-center gap-2">
              <input className={inputCls} inputMode="decimal" placeholder="Min" aria-label={`${label} minimum`}
                value={filters.ranges[key].min} onChange={numeric(`${key}Min`)} />
              <span className="text-slate-600">–</span>
              <input className={inputCls} inputMode="decimal" placeholder="Max" aria-label={`${label} maximum`}
                value={filters.ranges[key].max} onChange={numeric(`${key}Max`)} />
            </div>
          </fieldset>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
        {FACETS.map(({ key, label }) => (
          <FacetDropdown
            key={key}
            label={label}
            options={options[key]}
            selected={filters.facets[key]}
            onToggle={(v) => onToggle(key, v)}
          />
        ))}
      </div>
    </div>
  );
};

export default ProductFilters;
