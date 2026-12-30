import { useState } from "react";
import { useQuery } from "react-query";
import { useNavigate } from "react-router-dom";
import PeriodPicker from "@/components/admin/PeriodPicker";
import { BarList, TimeChart } from "@/components/admin/charts";
import { Loaded, Page, Panel, Table } from "@/components/admin/ui";
import { rupees, shortDate } from "@/utils/format";
import { Period, inPeriod, lastDays, timeSeries, totalBy } from "@/utils/orders";
import { getGem, getPrice } from "@/utils/productFilters";
import { useCustomers, useProducts } from "@/utils/queries";
import { userRequest } from "@/utils/requestMethods";

interface AnalyticsData {
  bags: { sku: string | null; product_name: string | null; userId: string; created_at: string | null }[];
  states: { state: string; orders: number }[];
}

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

const Analytics = () => {
  const navigate = useNavigate();
  const [period, setPeriod] = useState<Period>(lastDays(90));
  const customers = useCustomers();
  const products = useProducts();
  const extra = useQuery<AnalyticsData, Error>("analytics", async () => (await userRequest({ url: "/analytics" })).data);

  const joined = customers.list.filter((c) => inPeriod(c.created_at, period));
  const share = (n: number) => (joined.length ? `${Math.round((n / joined.length) * 100)}%` : "");
  const step = (label: string, value: number) => ({ label, value, count: value });
  const steps = [
    step("Registered", joined.length),
    step("Confirmed their email", joined.filter((c) => c.isverified).length),
    step("Placed an order", joined.filter((c) => c.totalOrders > 0).length),
    step("Ordered again", joined.filter((c) => c.totalOrders > 1).length),
  ];

  const unsold = products.list.filter((p) => (p.quantity ?? 1) > 0);
  const oldest = unsold
    .filter((p) => p.created_at && (p.status === "Public" || p.status === "Feature"))
    .sort((a, b) => a.created_at!.localeCompare(b.created_at!))
    .slice(0, 10);

  return (
    <Page title="Analytics" subtitle="Your customers, what they want, and your unsold stock">
      <Loaded queries={[customers, products, extra]}>
        <Panel title="New customers" actions={<PeriodPicker initial="Last 90 days" onChange={setPeriod} />}>
          <TimeChart name="New customers" format={String} data={timeSeries(joined.map((c) => ({ date: c.created_at, value: 1 })), period)} />
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="From registering to buying" note="Customers who joined in the period chosen above">
            <BarList rows={joined.length ? steps : []} format={String} note={(r) => share(r.value)} empty="Nobody joined in this period" />
          </Panel>
          <Panel title="In customers' bags now" note="Added but not bought yet">
            <BarList
              rows={totalBy(extra.data?.bags ?? [], (b) => b.product_name || b.sku || "Not recorded", () => 1).slice(0, 8)}
              format={people} empty="No bags have anything in them"
            />
          </Panel>
          <Panel title="Where orders are delivered" note="Orders by state, all time">
            <BarList rows={(extra.data?.states ?? []).slice(0, 8).map((s) => ({ label: s.state, value: s.orders, count: s.orders }))} format={String} empty="No delivery addresses yet" />
          </Panel>
          <Panel title="Value of unsold stock" note="At the current selling price">
            <BarList rows={totalBy(unsold, (p) => getGem(p).label, (p) => getPrice(p) * (p.quantity ?? 1))} format={rupees} note={(r) => `${r.count} products`} empty="No stock" />
          </Panel>
        </div>

        <Panel title="Longest on the website without selling" note="Consider new photos, a lower price or featuring them" flush>
          <Table
            rows={oldest}
            empty="No products on the website"
            onOpen={(p) => navigate(`/home/products/view/${p.id}`)}
            columns={[
              { label: "Product", cell: (p) => <span className="text-white">{p.name}</span> },
              { label: "SKU", cell: (p) => p.sku },
              { label: "Added", cell: (p) => shortDate(p.created_at) },
              { label: "Price", right: true, cell: (p) => rupees(getPrice(p)) },
            ]}
          />
        </Panel>
      </Loaded>
    </Page>
  );
};

export default Analytics;
