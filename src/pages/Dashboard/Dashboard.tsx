import { Link, useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { TimeChart } from "@/components/admin/charts";
import { Empty, Loaded, Page, Panel, Stat, StatusBadge, Table, percentChange } from "@/components/admin/ui";
import { rupees, shortDate } from "@/utils/format";
import { customerName, inPeriod, isSale, lastDays, previousPeriod, summarize, timeSeries } from "@/utils/orders";
import { useCustomers, useOrders, useProducts } from "@/utils/queries";

const Dashboard = () => {
  const navigate = useNavigate();
  const orders = useOrders();
  const customers = useCustomers();
  const products = useProducts();

  const period = lastDays(30);
  const before = previousPeriod(period)!;
  const recent = orders.list.filter((o) => inPeriod(o.created_at, period));
  const now = summarize(recent);
  const earlier = summarize(orders.list.filter((o) => inPeriod(o.created_at, before)));
  const joined = (p: typeof period) => customers.list.filter((c) => inPeriod(c.created_at, p)).length;

  const withStatus = (...statuses: string[]) => orders.list.filter((o) => statuses.includes(o.status ?? "Pending")).length;
  const onSale = products.list.filter((p) => p.status === "Public" || p.status === "Feature");
  const todo = [
    { count: withStatus("Refund needed"), text: "paid for a sold-out item: refund or confirm", link: "/home/orders?status=Refund+needed" },
    { count: withStatus("Pending", "Confirmed"), text: "waiting to be shipped", link: "/home/orders?status=To+ship" },
    { count: withStatus("Shipped"), text: "shipped, not marked delivered yet", link: "/home/orders?status=Shipped" },
    { count: onSale.filter((p) => p.quantity === 0).length, text: "sold out but still shown on the website", link: "/home/products?stock=out", product: true },
    { count: products.list.length - onSale.length, text: "saved as draft, not on the website", link: "/home/products?status=draft", product: true },
  ].filter((t) => t.count > 0);

  return (
    <Page title="Dashboard" subtitle="The last 30 days compared with the 30 days before">
      <Loaded queries={[orders, customers, products]}>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <Stat label="Sales" value={rupees(now.revenue)} change={percentChange(now.revenue, earlier.revenue)} note="No sales in the period before" />
          <Stat label="Orders" value={now.orders} change={percentChange(now.orders, earlier.orders)} note="No orders in the period before" />
          <Stat label="Average order" value={rupees(now.average)} change={percentChange(now.average, earlier.average)} note="Nothing to compare yet" />
          <Stat label="New customers" value={joined(period)} change={percentChange(joined(period), joined(before))} note={`${customers.list.length} in total`} />
        </div>

        <div className="grid gap-6 xl:grid-cols-3">
          <div className="min-w-0 xl:col-span-2">
            <Panel title="Sales per day">
              <TimeChart name="Sales" format={rupees} data={timeSeries(recent.filter(isSale).map((o) => ({ date: o.created_at, value: o.total_price })), period)} />
            </Panel>
          </div>
          <Panel title="Needs attention" flush>
            {todo.length === 0 ? <Empty>Nothing waiting</Empty> : (
              <ul className="divide-y divide-white/5">
                {todo.map((t) => (
                  <li key={t.text}>
                    <Link to={t.link} className="flex items-center gap-3 px-5 py-4 text-sm text-slate-300 hover:bg-white/[0.03]">
                      <span className="text-lg font-semibold text-white">{t.count}</span>
                      <span className="flex-1">{t.product ? "product" : "order"}{t.count === 1 ? "" : "s"} {t.text}</span>
                      <ChevronRight className="h-4 w-4 flex-shrink-0 text-slate-500" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel title="Latest orders" flush actions={<Link to="/home/orders" className="text-sm text-indigo-400 hover:text-indigo-300">All orders</Link>}>
          <Table
            rows={orders.list.slice(0, 6)}
            empty="No orders yet"
            onOpen={(o) => navigate(`/home/orders/${o.id}`)}
            columns={[
              { label: "Customer", cell: (o) => <span className="text-white">{customerName(o.user) || o.user?.email || "—"}</span> },
              { label: "Date", cell: (o) => shortDate(o.created_at) },
              { label: "Status", cell: (o) => <StatusBadge status={o.status} /> },
              { label: "Total", right: true, cell: (o) => rupees(o.total_price) },
            ]}
          />
        </Panel>
      </Loaded>
    </Page>
  );
};

export default Dashboard;
