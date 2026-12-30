import { useQuery } from "react-query";
import { useNavigate, useParams } from "react-router-dom";
import { Mail, MessageCircle, Phone, Plus } from "lucide-react";
import { Loaded, Page, Panel, Stat, StatusBadge, Table, plainBtn, primaryBtn } from "@/components/admin/ui";
import { rupees, shortDate, whatsappLink } from "@/utils/format";
import { Order, customerName, readDetails, summarize } from "@/utils/orders";
import type { Customer } from "@/utils/queries";
import { userRequest } from "@/utils/requestMethods";

type Data = { user: Pick<Customer, "id" | "firstname" | "lastname" | "email" | "telephone">; orders: Order[] };

const CustomerDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const query = useQuery<Data, Error>(["customer", id], async () => (await userRequest({ url: `/user/${id}/orders` })).data);
  const user = query.data?.user;
  const orders = query.data?.orders ?? [];
  const totals = summarize(orders);
  const whatsapp = whatsappLink(user?.telephone);

  return (
    <Page
      title={customerName(user) || user?.email || "Customer"}
      subtitle={<button onClick={() => navigate("/home/customers")} className="text-indigo-400 hover:text-indigo-300">All customers</button>}
      actions={user && <button onClick={() => navigate(`/home/orders/new?customer=${id}`)} className={primaryBtn}><Plus className="h-4 w-4" /> New order</button>}
    >
      <Loaded queries={[query]}>
        <div className="flex flex-wrap gap-2">
          <a href={`mailto:${user?.email}`} className={plainBtn}><Mail className="h-4 w-4" /> {user?.email}</a>
          {user?.telephone && <a href={`tel:${user.telephone}`} className={plainBtn}><Phone className="h-4 w-4" /> {user.telephone}</a>}
          {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer" className={plainBtn}><MessageCircle className="h-4 w-4" /> WhatsApp</a>}
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Stat label="Orders" value={totals.orders} />
          <Stat label="Total spent" value={rupees(totals.revenue)} />
          <Stat label="Average order" value={rupees(totals.average)} />
        </div>
        <Panel title="Orders" flush>
          <Table
            rows={orders}
            empty="No orders yet"
            onOpen={(o) => navigate(`/home/orders/${o.id}`)}
            columns={[
              { label: "Items", cell: (o) => <span className="text-white">{readDetails(o.productDetails).items.map((i) => i.product_name || i.sku).join(", ") || "—"}</span> },
              { label: "Date", cell: (o) => <span className="whitespace-nowrap">{shortDate(o.created_at)}</span> },
              { label: "Status", cell: (o) => <StatusBadge status={o.status} /> },
              { label: "Total", right: true, cell: (o) => rupees(o.total_price) },
            ]}
          />
        </Panel>
      </Loaded>
    </Page>
  );
};

export default CustomerDetails;
