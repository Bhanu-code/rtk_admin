import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Trash2, UserPlus } from "lucide-react";
import AddCustomer from "@/components/AddCustomer";
import Picker from "@/components/admin/Picker";
import { Field, Loaded, Page, Panel, iconBtn, inputCls, plainBtn, primaryBtn } from "@/components/admin/ui";
import { rupees } from "@/utils/format";
import { customerName } from "@/utils/orders";
import { getPrice } from "@/utils/productFilters";
import { useCustomers, useMetals, usePoojas, useProducts, useSave } from "@/utils/queries";

interface Line { key: number; sku: string; order_type: string; metalId: string; poojaId: string }

const PLACE_FIELDS = [
  { key: "name", label: "Full name" },
  { key: "phone", label: "Mobile number" },
  { key: "house_no", label: "House / flat no." },
  { key: "street", label: "Street" },
  { key: "locality", label: "Area / locality" },
  { key: "landmark", label: "Landmark (optional)", optional: true },
  { key: "pincode", label: "PIN code" },
  { key: "city", label: "City / town" },
  { key: "district", label: "District" },
];

// Same list as lib/address.ts in the website, which checks it
const STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar",
  "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa",
  "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka",
  "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

const NewOrder = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams(); // a customer's page links here with their id
  const customers = useCustomers();
  const products = useProducts();
  const metals = useMetals();
  const poojas = usePoojas();

  const [userId, setUserId] = useState(params.get("customer") ?? "");
  const [lines, setLines] = useState<Line[]>([]);
  const [payment, setPayment] = useState("cash");
  const [deliver, setDeliver] = useState(false);
  const [address, setAddress] = useState<Record<string, string>>({ state: "West Bengal" });
  const [adding, setAdding] = useState(false);

  const { mutate: save, isLoading } = useSave(
    () => ({
      url: "/order", method: "post",
      data: { userId, payment_method: payment, items: lines, address: deliver ? address : null },
    }),
    {
      done: "Order saved",
      refresh: ["get-all-orders", "get-all-products", "get-customers"],
      onSuccess: (order) => navigate(`/home/orders/${order.id}`, { replace: true }),
    }
  );

  const productFor = (sku: string) => products.list.find((p) => p.sku === sku);
  const used = (sku?: string | null) => lines.filter((l) => l.sku === sku).length;
  const available = products.list.filter((p) => p.sku && getPrice(p) > 0 && (p.quantity ?? Infinity) > used(p.sku));

  const change = (key: number, values: Partial<Line>) =>
    setLines(lines.map((l) => (l.key === key ? { ...l, ...values } : l)));
  const lineTotal = (l: Line) =>
    getPrice(productFor(l.sku)!)
    + (l.order_type === "loose stone" ? 0 : metals.list.find((m) => String(m.id) === l.metalId)?.price ?? 0)
    + (poojas.list.find((p) => String(p.id) === l.poojaId)?.price ?? 0);
  const total = lines.reduce((sum, l) => sum + lineTotal(l), 0);

  return (
    <Page title="New order" subtitle="Record a sale made in the shop or by phone. The items are taken out of stock.">
      <Loaded queries={[customers, products, metals, poojas]}>
        <form className="grid items-start gap-6 xl:grid-cols-3" onSubmit={(e) => { e.preventDefault(); save(undefined); }}>
          <div className="min-w-0 space-y-6 xl:col-span-2">
            <Panel title="Customer" actions={!userId && (
              <button type="button" onClick={() => setAdding(true)} className="flex items-center gap-1.5 text-sm text-indigo-400 hover:text-indigo-300">
                <UserPlus className="h-4 w-4" /> Add new
              </button>
            )}>
              <Picker
                label="Customer" value={userId} onChange={setUserId}
                options={customers.list.map((c) => ({ id: c.id, label: customerName(c) || c.email, detail: `${c.telephone ?? ""} ${c.email}` }))}
              />
            </Panel>

            <Panel title="Products">
              <div className="space-y-4">
                {lines.map((l) => (
                  <div key={l.key} className="rounded-xl border border-white/10 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 text-sm">
                        <p className="text-white">{productFor(l.sku)?.name}</p>
                        <p className="text-slate-500">{l.sku}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white">{rupees(lineTotal(l))}</span>
                        <button type="button" aria-label={`Remove ${productFor(l.sku)?.name}`} onClick={() => setLines(lines.filter((x) => x.key !== l.key))} className={iconBtn}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <Field label="Type">
                        <select value={l.order_type} onChange={(e) => change(l.key, { order_type: e.target.value })} className={inputCls}>
                          <option value="loose stone">Loose stone</option><option value="ring">Ring</option><option value="pendant">Pendant</option>
                        </select>
                      </Field>
                      {l.order_type !== "loose stone" && (
                        <Field label="Metal">
                          <select required value={l.metalId} onChange={(e) => change(l.key, { metalId: e.target.value })} className={inputCls}>
                            <option value="">Choose</option>
                            {metals.list.map((m) => <option key={m.id} value={m.id}>{m.name} (+{rupees(m.price)})</option>)}
                          </select>
                        </Field>
                      )}
                      <Field label="Pooja">
                        <select value={l.poojaId} onChange={(e) => change(l.key, { poojaId: e.target.value })} className={inputCls}>
                          <option value="">None</option>
                          {poojas.list.map((p) => <option key={p.id} value={p.id}>{p.name} (+{rupees(p.price)})</option>)}
                        </select>
                      </Field>
                    </div>
                  </div>
                ))}
                <Picker
                  label="Products in stock" value=""
                  onChange={(sku) => setLines([...lines, { key: Date.now(), sku, order_type: "loose stone", metalId: "", poojaId: "" }])}
                  options={available.map((p) => ({ id: p.sku!, label: p.name ?? p.sku!, detail: `${p.sku} · ${rupees(getPrice(p))}` }))}
                />
              </div>
            </Panel>

            <Panel title="Delivery">
              <div className="flex flex-wrap gap-5 text-sm text-slate-200">
                <label className="flex items-center gap-2"><input type="radio" name="delivery" checked={!deliver} onChange={() => setDeliver(false)} className="accent-indigo-500" /> Customer took it with them</label>
                <label className="flex items-center gap-2"><input type="radio" name="delivery" checked={deliver} onChange={() => setDeliver(true)} className="accent-indigo-500" /> Send to an address</label>
              </div>
              {deliver && (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {PLACE_FIELDS.map((f) => (
                    <Field key={f.key} label={f.label}>
                      <input required={!f.optional} value={address[f.key] ?? ""} onChange={(e) => setAddress({ ...address, [f.key]: e.target.value })} className={inputCls} />
                    </Field>
                  ))}
                  <Field label="State">
                    <select value={address.state} onChange={(e) => setAddress({ ...address, state: e.target.value })} className={inputCls}>
                      {STATES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </Field>
                </div>
              )}
            </Panel>
          </div>

          <Panel title="Payment">
            <Field label="Paid by">
              <select value={payment} onChange={(e) => setPayment(e.target.value)} className={inputCls}>
                <option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="bank transfer">Bank transfer</option>
              </select>
            </Field>
            <p className="my-5 flex justify-between text-lg font-semibold text-white"><span>Total</span><span>{rupees(total)}</span></p>
            <button disabled={isLoading || !userId || lines.length === 0} className={`${primaryBtn} w-full`}>{isLoading ? "Saving..." : "Save order"}</button>
            <button type="button" onClick={() => navigate(-1)} className={`${plainBtn} mt-2 w-full`}>Cancel</button>
          </Panel>
        </form>
        {adding && <AddCustomer onClose={() => setAdding(false)} onAdded={(id) => { setUserId(id); setAdding(false); }} />}
      </Loaded>
    </Page>
  );
};

export default NewOrder;
