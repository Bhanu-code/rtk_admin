import { useState } from "react";
import { X } from "lucide-react";
import { iconBtn, inputCls } from "@/components/admin/ui";

export interface PickerOption { id: string; label: string; detail?: string }

/** Search box for choosing one item from a long list, such as a customer. */
const Picker = ({ label, options, value, onChange }: {
  label: string; options: PickerOption[]; value: string; onChange: (id: string) => void;
}) => {
  const [query, setQuery] = useState("");
  const chosen = options.find((o) => o.id === value);

  if (chosen) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950 py-1.5 pl-3 pr-1.5 text-sm">
        <span className="min-w-0 truncate text-slate-200">{chosen.label} <span className="text-slate-500">{chosen.detail}</span></span>
        <button type="button" aria-label={`Change ${label.toLowerCase()}`} onClick={() => onChange("")} className={iconBtn}><X className="h-4 w-4" /></button>
      </div>
    );
  }

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = options.filter((o) => words.every((w) => `${o.label} ${o.detail ?? ""}`.toLowerCase().includes(w)));
  return (
    <div>
      <input type="search" aria-label={label} placeholder={`Search ${label.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} className={inputCls} />
      <ul className="mt-1.5 max-h-44 overflow-y-auto rounded-xl border border-white/5 bg-slate-950">
        {found.slice(0, 30).map((o) => (
          <li key={o.id}>
            <button type="button" onClick={() => { onChange(o.id); setQuery(""); }} className="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/5">
              {o.label} <span className="text-slate-500">{o.detail}</span>
            </button>
          </li>
        ))}
        {found.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">Nothing found</li>}
      </ul>
    </div>
  );
};

export default Picker;
