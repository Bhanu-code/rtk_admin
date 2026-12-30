import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Empty, Loaded, Page, Panel, iconBtn, inputCls, plainBtn, primaryBtn } from "@/components/admin/ui";
import { rupees } from "@/utils/format";
import { PriceOption, useMetals, usePoojas, useSave } from "@/utils/queries";

const EMPTY = { name: "", price: "" };

const OptionList = ({ title, note, url, refresh, query }: {
  title: string; note: string; url: string; refresh: string; query: ReturnType<typeof useMetals>;
}) => {
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY);
  const close = () => { setEditing(null); setForm(EMPTY); };

  const { mutate: save, isLoading } = useSave(
    () => ({ url: editing ? `${url}/${editing}` : url, method: editing ? "put" : "post", data: form }),
    { done: "Saved", refresh: [refresh], onSuccess: close }
  );
  const { mutate: remove } = useSave(
    (id: number) => ({ url: `${url}/${id}`, method: "delete" }),
    { done: "Deleted", refresh: [refresh], onSuccess: close }
  );
  const edit = (o: PriceOption) => { setEditing(o.id); setForm({ name: o.name, price: String(o.price) }); };

  return (
    <Panel title={title} note={note}>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); save(undefined); }}>
        <input aria-label={`${title} name`} placeholder="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${inputCls} min-w-[140px] flex-1 !w-auto`} />
        <input aria-label={`${title} price`} placeholder="Price ₹" type="number" min="0" step="any" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className={`${inputCls} !w-28`} />
        <button disabled={isLoading} className={primaryBtn}>{editing ? "Save" : <><Plus className="h-4 w-4" /> Add</>}</button>
        {editing && <button type="button" onClick={close} className={plainBtn}>Cancel</button>}
      </form>
      <Loaded queries={[query]}>
        {query.list.length === 0 ? <Empty>Nothing added yet</Empty> : (
          <ul className="mt-4 divide-y divide-white/5">
            {query.list.map((o) => (
              <li key={o.id} className={`flex items-center gap-2 py-2.5 text-sm ${editing === o.id ? "text-indigo-300" : "text-slate-200"}`}>
                <span className="flex-1">{o.name}</span>
                <span className="font-medium">{rupees(o.price)}</span>
                <button aria-label={`Edit ${o.name}`} onClick={() => edit(o)} className={iconBtn}><Pencil className="h-4 w-4" /></button>
                <button aria-label={`Delete ${o.name}`} onClick={() => window.confirm(`Delete ${o.name}? Customers with it in their bag will have to choose again.`) && remove(o.id)} className={iconBtn}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </Loaded>
    </Panel>
  );
};

const PoojaMetalOptions = () => (
  <Page title="Pooja and metal" subtitle="Options customers choose on the product page. The price is added to the stone's price.">
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <OptionList title="Pooja / energization" note="Offered with every product" url="/pooja-energization" refresh="pooja-energization" query={usePoojas()} />
      <OptionList title="Metal / dhatu" note="Offered when a stone is made into a ring or pendant" url="/metal-dhatu" refresh="metal-dhatu" query={useMetals()} />
    </div>
  </Page>
);

export default PoojaMetalOptions;
