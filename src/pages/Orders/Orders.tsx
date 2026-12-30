import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Download, Plus } from "lucide-react";
import PeriodPicker from "@/components/admin/PeriodPicker";
import { Loaded, Page, Panel, SearchBox, StatusBadge, Table, inputCls, plainBtn, primaryBtn } from "@/components/admin/ui";
import { downloadCsv, rupees, shortDate } from "@/utils/format";
import { ORDER_STATUSES, Order, Period, customerName, inPeriod, readDetails, toDay } from "@/utils/orders";
import { useOrders } from "@/utils/queries";

const TO_SHIP = "To ship";

const productNames = (o: Order) => readDetails(o.productDetails).items.map((i) => i.product_name || i.sku).filter(Boolean).join(", ");

const Orders = () => {
  const navigate = useNavigate();
  const query = useOrders();
  const [params, setParams] = useSearchParams(); // the dashboard links here with a status
  const status = params.get("status") ?? "";
  const [search, setSearch] = useState("");
  const [payment, setPayment] = useState("");
  const [period, setPeriod] = useState<Period>({ from: "", to: "" });

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = query.list.filter((o) => {
    const text = `${o.id} ${customerName(o.user)} ${o.user?.email} ${o.user?.telephone} ${productNames(o)}`.toLowerCase();
    const current = o.status || "Pending";
    return words.every((w) => text.includes(w))
      && (!status || (status === TO_SHIP ? current === "Pending" || current === "Confirmed" : current === status))
      && (!payment || o.payment_method === payment)
      && inPeriod(o.created_at, period);
  });
  const payments = [...new Set(query.list.map((o) => o.payment_method).filter((p): p is string => !!p))].sort();

  const exportCsv = () =>
    downloadCsv("orders", found.map((o) => ({
      "Order ID": o.id,
      Date: o.created_at ? toDay(o.created_at) : "",
      Customer: customerName(o.user),
      Email: o.user?.email ?? "",
      Phone: o.user?.telephone ?? "",
      Products: productNames(o),
      Total: o.total_price,
      Payment: o.payment_method ?? "",
      Status: o.status || "Pending",
    })));

  return (
    <Page
      title="Orders"
      subtitle={`${found.length} of ${query.list.length} orders`}
      actions={<>
        <button onClick={exportCsv} disabled={found.length === 0} className={plainBtn}><Download className="h-4 w-4" /> Export CSV</button>
        <button onClick={() => navigate("/home/orders/new")} className={primaryBtn}><Plus className="h-4 w-4" /> New order</button>
      </>}
    >
      <div className="flex flex-wrap gap-2">
        <SearchBox value={search} onChange={setSearch} placeholder="Search customer, phone, product or order ID" />
        <select aria-label="Status" value={status} onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {}, { replace: true })} className={`${inputCls} !w-auto`}>
          <option value="">All statuses</option>
          <option>{TO_SHIP}</option>
          {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Payment" value={payment} onChange={(e) => setPayment(e.target.value)} className={`${inputCls} !w-auto capitalize`}>
          <option value="">All payments</option>
          {payments.map((p) => <option key={p}>{p}</option>)}
        </select>
        <PeriodPicker initial="All time" onChange={setPeriod} />
      </div>
      <Loaded queries={[query]}>
        <Panel flush>
          <Table
            rows={found}
            empty={query.list.length ? "No orders match these filters" : "No orders yet"}
            onOpen={(o) => navigate(`/home/orders/${o.id}`)}
            columns={[
              {
                label: "Order", cell: (o) => (
                  <button className="block max-w-[260px] text-left">
                    <span className="block truncate text-white">{productNames(o) || "No items recorded"}</span>
                    <span className="block truncate text-xs text-slate-500">{o.id}</span>
                  </button>
                ),
              },
              {
                label: "Customer", sort: (o) => customerName(o.user).toLowerCase(), cell: (o) => (
                  <><span className="block">{customerName(o.user) || "—"}</span><span className="text-xs text-slate-500">{o.user?.telephone || o.user?.email}</span></>
                ),
              },
              { label: "Date", cell: (o) => <span className="whitespace-nowrap">{shortDate(o.created_at)}</span>, sort: (o) => o.created_at ?? "" },
              { label: "Payment", cell: (o) => <span className="capitalize">{o.payment_method || "—"}</span> },
              { label: "Status", cell: (o) => <StatusBadge status={o.status} />, sort: (o) => o.status || "Pending" },
              { label: "Total", right: true, cell: (o) => rupees(o.total_price), sort: (o) => o.total_price },
            ]}
          />
        </Panel>
      </Loaded>
    </Page>
  );
};

export default Orders;
