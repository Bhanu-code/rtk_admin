// Shared building blocks for the admin pages.
import { ReactNode, useState } from "react";
import { AlertCircle, ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Loader2, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const inputCls =
  "w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none [color-scheme:dark]";
export const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50";
export const plainBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50";
export const dangerBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50";
export const iconBtn = "rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white";

export const Page = ({ title, subtitle, actions, children }: {
  title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode;
}) => (
  <div className="min-h-full space-y-6 bg-slate-950 p-4 md:p-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold text-white">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
    {children}
  </div>
);

export const Panel = ({ title, note, actions, children, flush }: {
  title?: string; note?: string; actions?: ReactNode; children: ReactNode; flush?: boolean;
}) => (
  <section className="min-w-0 rounded-2xl border border-white/5 bg-slate-900">
    {title && (
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <div>
          <h2 className="text-sm font-semibold text-white">{title}</h2>
          {note && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
        </div>
        {actions}
      </div>
    )}
    <div className={flush ? "pt-3" : "p-5"}>{children}</div>
  </section>
);

/** Loading and error messages for a page. Shows the children once every query has data. */
export const Loaded = ({ queries, children }: {
  queries: { isLoading: boolean; error: Error | null; data?: unknown; refetch: () => unknown }[]; children: ReactNode;
}) => {
  const failed = queries.filter((q) => q.error && q.data === undefined);
  if (failed.length > 0) {
    return (
      <div className="flex flex-col items-center py-20 text-center">
        <AlertCircle className="mb-4 h-10 w-10 text-red-400" />
        <p className="text-white">{failed[0].error!.message}</p>
        <button onClick={() => failed.forEach((q) => q.refetch())} className={`${primaryBtn} mt-5`}>Try again</button>
      </div>
    );
  }
  if (queries.some((q) => q.isLoading)) {
    return (
      <div role="status" className="flex items-center justify-center gap-3 py-20 text-sm text-slate-400">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading...
      </div>
    );
  }
  return <>{children}</>;
};

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="px-5 py-12 text-center text-sm text-slate-500">{children}</p>
);

/** A headline number. `change` is the % difference from the previous period, or null when there is nothing to compare. */
export const Stat = ({ label, value, change, note }: {
  label: string; value: ReactNode; change?: number | null; note?: string;
}) => (
  <div className="rounded-2xl border border-white/5 bg-slate-900 p-5">
    <p className="text-sm text-slate-400">{label}</p>
    <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
    {change != null ? (
      <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
        {change !== 0 && (change > 0 ? <ArrowUp className="h-3.5 w-3.5 text-emerald-400" /> : <ArrowDown className="h-3.5 w-3.5 text-red-400" />)}
        {change === 0 ? "Same as" : `${Math.abs(change)}% ${change > 0 ? "more" : "less"} than`} the period before
      </p>
    ) : note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
  </div>
);

export const percentChange = (now: number, before: number | undefined) =>
  before ? Math.round(((now - before) / before) * 100) : null;

const STATUS: Record<string, string> = {
  Delivered: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  Confirmed: "border-sky-500/20 bg-sky-500/10 text-sky-400",
  Shipped: "border-indigo-500/20 bg-indigo-500/10 text-indigo-300",
  Cancelled: "border-slate-500/20 bg-slate-500/10 text-slate-400",
  "Refund needed": "border-red-500/20 bg-red-500/10 text-red-400",
};

export const StatusBadge = ({ status }: { status: string | null }) => (
  <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${STATUS[status ?? ""] ?? "border-amber-500/20 bg-amber-500/10 text-amber-400"}`}>
    {status || "Pending"}
  </span>
);

export const SearchBox = ({ value, onChange, placeholder }: {
  value: string; onChange: (value: string) => void; placeholder: string;
}) => (
  <div className="relative min-w-[220px] flex-1">
    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    <input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} pl-10`} />
  </div>
);

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block text-sm">
    <span className="mb-1.5 block text-slate-300">{label}</span>
    {children}
  </label>
);

export const Modal = ({ title, description, onClose, children }: {
  title: string; description?: string; onClose: () => void; children: ReactNode;
}) => (
  <Dialog open onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-slate-900 text-slate-200">
      <DialogHeader>
        <DialogTitle className="text-white">{title}</DialogTitle>
        <DialogDescription className={description ? "text-slate-400" : "sr-only"}>{description ?? title}</DialogDescription>
      </DialogHeader>
      {children}
    </DialogContent>
  </Dialog>
);

// ─── Table ────────────────────────────────────────────────────────────────────

export interface Column<T> {
  label: string;
  cell: (row: T) => ReactNode;
  /** Makes the heading sort by this value */
  sort?: (row: T) => string | number;
  right?: boolean;
}

const PAGE_SIZE = 25;

/** A sortable, paged table. Rows start in the order given. */
export function Table<T extends { id: string }>({ rows, columns, empty, onOpen }: {
  rows: T[]; columns: Column<T>[]; empty: string; onOpen?: (row: T) => void;
}) {
  const [sort, setSort] = useState<{ label: string; down: boolean } | null>(null);
  const [page, setPage] = useState(1);

  const by = columns.find((c) => c.label === sort?.label)?.sort;
  const sorted = by
    ? [...rows].sort((a, b) => {
        const [x, y] = [by(a), by(b)];
        return (typeof x === "string" ? x.localeCompare(String(y)) : x - Number(y)) * (sort!.down ? -1 : 1);
      })
    : rows;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages); // a filter can leave fewer pages than the one open

  if (rows.length === 0) return <Empty>{empty}</Empty>;
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5 text-slate-400">
              {columns.map((c) => (
                <th key={c.label} aria-sort={sort?.label === c.label ? (sort.down ? "descending" : "ascending") : undefined}
                  className={`whitespace-nowrap px-5 py-3 font-medium ${c.right ? "text-right" : "text-left"}`}>
                  {c.sort ? (
                    <button className="inline-flex items-center gap-1 hover:text-white"
                      onClick={() => setSort(sort?.label === c.label ? { ...sort, down: !sort.down } : { label: c.label, down: false })}>
                      {c.label}
                      {sort?.label === c.label && (sort.down ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" />)}
                    </button>
                  ) : c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((row) => (
              <tr key={row.id} onClick={() => onOpen?.(row)} className={`text-slate-300 hover:bg-white/[0.03] ${onOpen ? "cursor-pointer" : ""}`}>
                {columns.map((c) => (
                  <td key={c.label} className={`px-5 py-4 ${c.right ? "whitespace-nowrap text-right" : ""}`}>{c.cell(row)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-end gap-3 border-t border-white/5 px-5 py-3 text-sm text-slate-400">
          Page {current} of {pages}
          <button aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)} className={`${iconBtn} disabled:opacity-30`}><ChevronLeft className="h-4 w-4" /></button>
          <button aria-label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)} className={`${iconBtn} disabled:opacity-30`}><ChevronRight className="h-4 w-4" /></button>
        </div>
      )}
    </>
  );
}
