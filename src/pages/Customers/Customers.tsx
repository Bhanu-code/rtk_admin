import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, MessageCircle, UserPlus } from "lucide-react";
import AddCustomer from "@/components/AddCustomer";
import { Loaded, Page, Panel, SearchBox, Stat, Table, iconBtn, inputCls, plainBtn, primaryBtn } from "@/components/admin/ui";
import { downloadCsv, rupees, shortDate, whatsappLink } from "@/utils/format";
import { customerName, inPeriod, lastDays, toDay } from "@/utils/orders";
import { Customer, useCustomers } from "@/utils/queries";

const FILTERS: Record<string, (c: Customer) => boolean> = {
  "All customers": () => true,
  "Have ordered": (c) => c.totalOrders > 0,
  "Ordered more than once": (c) => c.totalOrders > 1,
  "Never ordered": (c) => c.totalOrders === 0,
  "Email not confirmed": (c) => !c.isverified,
};

const Customers = () => {
  const navigate = useNavigate();
  const query = useCustomers();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All customers");
  const [adding, setAdding] = useState(false);

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = query.list.filter((c) => {
    const text = `${customerName(c)} ${c.email} ${c.telephone}`.toLowerCase();
    return words.every((w) => text.includes(w)) && FILTERS[filter](c);
  });
  const buyers = query.list.filter((c) => c.totalOrders > 0);
  const spent = buyers.reduce((sum, c) => sum + c.totalSpent, 0);

  const exportCsv = () =>
    downloadCsv("customers", found.map((c) => ({
      Name: customerName(c),
      Email: c.email,
      Phone: c.telephone ?? "",
      Joined: c.created_at ? toDay(c.created_at) : "",
      Orders: c.totalOrders,
      "Total spent": c.totalSpent,
      "Last order": c.lastPurchase ? toDay(c.lastPurchase) : "",
    })));

  return (
    <Page
      title="Customers"
      subtitle={`${found.length} of ${query.list.length} customers`}
      actions={<>
        <button onClick={exportCsv} disabled={found.length === 0} className={plainBtn}><Download className="h-4 w-4" /> Export CSV</button>
        <button onClick={() => setAdding(true)} className={primaryBtn}><UserPlus className="h-4 w-4" /> Add customer</button>
      </>}
    >
      <Loaded queries={[query]}>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <Stat label="Customers" value={query.list.length} />
          <Stat label="Joined in the last 30 days" value={query.list.filter((c) => inPeriod(c.created_at, lastDays(30))).length} />
          <Stat label="Have ordered" value={buyers.length} />
          <Stat label="Average spend per buyer" value={rupees(buyers.length ? Math.round(spent / buyers.length) : 0)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <SearchBox value={search} onChange={setSearch} placeholder="Search name, email or phone" />
          <select aria-label="Show" value={filter} onChange={(e) => setFilter(e.target.value)} className={`${inputCls} !w-auto`}>
            {Object.keys(FILTERS).map((f) => <option key={f}>{f}</option>)}
          </select>
        </div>
        <Panel flush>
          <Table
            rows={found}
            empty={query.list.length ? "No customers match" : "No customers yet"}
            onOpen={(c) => navigate(`/home/customers/${c.id}`)}
            columns={[
              {
                label: "Customer", sort: (c) => customerName(c).toLowerCase(), cell: (c) => (
                  <button className="block text-left"><span className="block text-white">{customerName(c) || "—"}</span><span className="text-xs text-slate-500">{c.email}</span></button>
                ),
              },
              {
                label: "Phone", cell: (c) => {
                  const link = whatsappLink(c.telephone);
                  return (
                    <span className="flex items-center gap-1 whitespace-nowrap">
                      {c.telephone || "—"}
                      {link && <a href={link} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${customerName(c)}`} onClick={(e) => e.stopPropagation()} className={iconBtn}><MessageCircle className="h-4 w-4" /></a>}
                    </span>
                  );
                },
              },
              { label: "Joined", cell: (c) => <span className="whitespace-nowrap">{shortDate(c.created_at)}</span>, sort: (c) => c.created_at ?? "" },
              { label: "Last order", cell: (c) => <span className="whitespace-nowrap">{shortDate(c.lastPurchase)}</span>, sort: (c) => c.lastPurchase ?? "" },
              { label: "Orders", right: true, cell: (c) => c.totalOrders, sort: (c) => c.totalOrders },
              { label: "Total spent", right: true, cell: (c) => rupees(c.totalSpent), sort: (c) => c.totalSpent },
            ]}
          />
        </Panel>
      </Loaded>
      {adding && <AddCustomer onClose={() => setAdding(false)} onAdded={(id) => navigate(`/home/customers/${id}`)} />}
    </Page>
  );
};

export default Customers;
