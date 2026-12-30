import { useState } from "react";
import { Download } from "lucide-react";
import PeriodPicker from "@/components/admin/PeriodPicker";
import { BarList, TimeChart } from "@/components/admin/charts";
import { Loaded, Page, Panel, Stat, Table, percentChange, primaryBtn } from "@/components/admin/ui";
import { downloadCsv, rupees } from "@/utils/format";
import {
  Period, customerName, inPeriod, isChosen, isSale, itemGem, lastDays, previousPeriod, soldItems, summarize, timeSeries, toDay, totalBy,
} from "@/utils/orders";
import { useOrders } from "@/utils/queries";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const Reports = () => {
  const query = useOrders();
  const [period, setPeriod] = useState<Period>(lastDays(30));

  const orders = query.list.filter((o) => inPeriod(o.created_at, period));
  const sales = orders.filter(isSale);
  const items = soldItems(orders);
  const price = (i: (typeof items)[number]) => i.product_total ?? 0;

  const now = summarize(orders);
  const before = previousPeriod(period);
  const earlier = before ? summarize(query.list.filter((o) => inPeriod(o.created_at, before))) : undefined;

  const exportCsv = () =>
    downloadCsv(`sales-${period.from || "all"}-to-${period.to || toDay(new Date())}`, items.map((i) => ({
      Date: i.order.created_at ? toDay(i.order.created_at) : "",
      "Order ID": i.order.id,
      Customer: customerName(i.order.user),
      Product: i.product_name ?? "",
      SKU: i.sku ?? "",
      Gemstone: itemGem(i),
      Type: i.order_type ?? "",
      Metal: isChosen(i.metal_type) ? i.metal_type : "",
      Pooja: isChosen(i.energization_type) ? i.energization_type : "",
      Amount: price(i),
      Payment: i.order.payment_method ?? "",
      Status: i.order.status ?? "Pending",
    })));

  return (
    <Page
      title="Sales reports"
      subtitle="Cancelled orders and those waiting for a refund are left out"
      actions={<>
        <PeriodPicker initial="Last 30 days" onChange={setPeriod} />
        <button onClick={exportCsv} disabled={items.length === 0} className={primaryBtn}><Download className="h-4 w-4" /> Export CSV</button>
      </>}
    >
      <Loaded queries={[query]}>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <Stat label="Sales" value={rupees(now.revenue)} change={percentChange(now.revenue, earlier?.revenue)} />
          <Stat label="Orders" value={now.orders} change={percentChange(now.orders, earlier?.orders)} />
          <Stat label="Average order" value={rupees(now.average)} change={percentChange(now.average, earlier?.average)} />
          <Stat label="Pieces sold" value={items.length} />
        </div>

        <Panel title="Sales over time">
          <TimeChart name="Sales" format={rupees} data={timeSeries(sales.map((o) => ({ date: o.created_at, value: o.total_price })), period)} />
        </Panel>

        <div className="grid gap-6 lg:grid-cols-3">
          <Panel title="By gemstone">
            <BarList rows={totalBy(items, itemGem, price)} format={rupees} note={(r) => `${r.count} sold`} empty="No sales in this period" />
          </Panel>
          <Panel title="Loose, ring or pendant">
            <BarList rows={totalBy(items, (i) => capital(i.order_type || "not recorded"), price)} format={rupees} note={(r) => `${r.count} sold`} empty="No sales in this period" />
          </Panel>
          <Panel title="How customers paid">
            <BarList rows={totalBy(sales, (o) => capital(o.payment_method || "not recorded"), (o) => o.total_price)} format={rupees} note={(r) => plural(r.count, "order")} empty="No sales in this period" />
          </Panel>
        </div>

        <Panel title="Best sellers" flush>
          <Table
            rows={totalBy(items, (i) => i.product_name || i.sku || "Not recorded", price).map((t) => ({ ...t, id: t.label }))}
            empty="No sales in this period"
            columns={[
              { label: "Product", cell: (r) => <span className="text-white">{r.label}</span>, sort: (r) => r.label },
              { label: "Sold", right: true, cell: (r) => r.count, sort: (r) => r.count },
              { label: "Amount", right: true, cell: (r) => rupees(r.value), sort: (r) => r.value },
            ]}
          />
        </Panel>
      </Loaded>
    </Page>
  );
};

export default Reports;
