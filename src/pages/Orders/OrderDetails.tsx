import { useMutation, useQuery, useQueryClient } from 'react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Mail, MapPin, Phone, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { userRequest } from '@/utils/requestMethods';

interface OrderItem {
  sku?: string | null;
  product_name?: string | null;
  order_type?: string | null;
  metal_type?: string | null;
  energization_type?: string | null;
  product_price?: number;
  metal_price?: number;
  energization_price?: number;
  product_total?: number;
}

const STATUS_BADGE: Record<string, string> = {
  Confirmed: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  Delivered: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  Shipped:   'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  Cancelled: 'bg-red-500/10 text-red-400 border-red-500/20',
  'Refund needed': 'bg-red-500/10 text-red-400 border-red-500/20',
};

const rupees = (n?: number | null) => `₹${Number(n ?? 0).toLocaleString('en-IN')}`;

// Older orders hold productDetails as a JSON string or a plain list of items
const readDetails = (value: unknown): Record<string, any> & { items: OrderItem[] } => {
  let data: any = value;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch { data = null; }
  }
  if (Array.isArray(data)) return { items: data };
  return { ...data, items: Array.isArray(data?.items) ? data.items : [] };
};

const chosen = (value?: string | null) =>
  !!value && !['none', 'no energization', 'select a metal type'].includes(value.trim().toLowerCase());

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="bg-slate-900 border border-white/5 rounded-2xl p-6">
    <h2 className="text-sm font-semibold text-white mb-4">{title}</h2>
    {children}
  </section>
);

const Row = ({ label, value }: { label: string; value?: React.ReactNode }) => (
  <div className="flex justify-between gap-4 text-sm py-1.5">
    <span className="text-slate-500">{label}</span>
    <span className="text-slate-200 text-right break-all">{value || '—'}</span>
  </div>
);

const OrderDetails = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery(
    ['get-order-details', orderId],
    async () => {
      const res: any = await userRequest({ url: `/order/get-order/${orderId}`, method: 'get' });
      // userRequest can return an error instead of throwing it
      if (!res?.data?.orderDetails) throw new Error('Order not found');
      return res.data;
    },
    { retry: 1 }
  );

  const { mutate: changeStatus, isLoading: isSaving } = useMutation(
    async (status: string) => {
      const res: any = await userRequest({ url: `/order/${orderId}/status`, method: 'put', data: { status } });
      // userRequest can return an error instead of throwing it
      if (!res?.data?.status) throw new Error(res?.response?.data?.error ?? 'Could not update the order');
    },
    {
      onSuccess: (_, status) => { toast.success(`Order marked as ${status}`); },
      onError: (error: any) => { toast.error(error.message); },
      onSettled: () => {
        queryClient.invalidateQueries(['get-order-details', orderId]);
        queryClient.invalidateQueries('get-all-orders');
        queryClient.invalidateQueries('get-all-products'); // cancelling returns stock
      },
    }
  );

  const handleStatus = (status: string) => {
    if (status === 'Cancelled' && !window.confirm(
      'Cancel this order? This cannot be undone. Its items go back into stock. The customer is not refunded automatically: do that in Razorpay.'
    )) return;
    changeStatus(status);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] bg-slate-950 text-center p-6">
        <AlertCircle className="h-12 w-12 text-red-400 mb-4" />
        <p className="text-lg text-white">This order could not be loaded</p>
        <button onClick={() => navigate('/home/orders')} className="mt-5 text-sm text-indigo-400 hover:text-indigo-300">
          Back to orders
        </button>
      </div>
    );
  }

  const { orderDetails: order, customerDetails: customer, shippingAddress: address } = data;
  const nextStatuses: string[] = data.nextStatuses ?? [];
  const details = readDetails(order.productDetails);
  const customerName = [customer?.firstname, customer?.lastname].filter(Boolean).join(' ');

  return (
    <div className="p-4 md:p-6 space-y-6 bg-slate-950 min-h-screen">
      <div className="flex flex-wrap items-center gap-4">
        <button onClick={() => navigate(-1)} aria-label="Back" className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-white break-all">Order {order.id}</h1>
          <p className="text-sm text-slate-500">
            {order.created_at ? `Placed on ${new Date(order.created_at).toLocaleString('en-IN')}` : 'Date not recorded'}
          </p>
        </div>
        <span className={`px-3 py-1 rounded-full border text-xs font-medium ${
          STATUS_BADGE[order.status] ?? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
        }`}>
          {order.status || 'Pending'}
        </span>
        <button onClick={() => window.print()} className="ml-auto flex items-center gap-2 px-4 py-2 border border-white/10 rounded-xl text-sm text-slate-300 hover:text-white">
          <Printer className="h-4 w-4" /> Print
        </button>
      </div>

      {order.status === 'Refund needed' && (
        <p className="flex gap-2 text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-2xl p-4">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          Paid, but sold out while the customer was paying: {(details.soldOut ?? []).join(', ')}. Refund it in Razorpay
          and cancel this order, or mark it Confirmed if you can still supply it.
        </p>
      )}

      {nextStatuses.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <span className="text-sm text-slate-500">Change status to</span>
          {nextStatuses.map((status) => (
            <button
              key={status}
              disabled={isSaving}
              onClick={() => handleStatus(status)}
              className={`px-4 py-2 rounded-xl border text-sm disabled:opacity-50 ${
                status === 'Cancelled'
                  ? 'border-red-500/30 text-red-400 hover:bg-red-500/10'
                  : 'border-white/10 text-slate-200 hover:bg-white/5'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card title="Items">
            <div className="divide-y divide-white/5">
              {details.items.map((item, i) => (
                <div key={`${item.sku}-${i}`} className="flex justify-between gap-4 py-4 first:pt-0">
                  <div className="min-w-0 text-sm text-slate-400 space-y-0.5">
                    <p className="font-medium text-white">{item.product_name || '—'}</p>
                    <p>SKU: {item.sku || '—'}</p>
                    {item.order_type && <p className="capitalize">{item.order_type}</p>}
                    {chosen(item.metal_type) && <p>Metal: {item.metal_type}</p>}
                    {chosen(item.energization_type) && <p>Pooja: {item.energization_type}</p>}
                  </div>
                  <p className="text-white whitespace-nowrap">{rupees(item.product_total)}</p>
                </div>
              ))}
              {details.items.length === 0 && <p className="text-sm text-slate-500">No items recorded</p>}
            </div>
            <div className="flex justify-between pt-4 border-t border-white/5 font-semibold text-white">
              <span>Total</span><span>{rupees(order.total_price)}</span>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Deliver to">
            {address ? (
              <address className="not-italic text-sm text-slate-300 space-y-1">
                <p className="font-medium text-white">{details.recipient?.name || customerName}</p>
                <p>{address.house_no}, {address.street}</p>
                <p>{address.locality}</p>
                {address.landmark && <p>Landmark: {address.landmark}</p>}
                <p>{address.city}, {address.district}</p>
                <p>{address.state} – {address.pincode}</p>
                <p>{address.country}</p>
                <p className="flex items-center gap-2 pt-2"><Phone className="h-4 w-4 text-slate-500" />{details.recipient?.phone || customer?.telephone || '—'}</p>
              </address>
            ) : (
              <p className="flex gap-2 text-sm text-amber-400">
                <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0" />
                No delivery address was collected for this order. Contact the customer.
              </p>
            )}
          </Card>

          <Card title="Customer">
            <div className="text-sm text-slate-300 space-y-2">
              <p className="font-medium text-white">{customerName || '—'}</p>
              <p className="flex items-center gap-2 break-all"><Mail className="h-4 w-4 text-slate-500 flex-shrink-0" />{customer?.email || '—'}</p>
              <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-slate-500" />{customer?.telephone || '—'}</p>
            </div>
          </Card>

          <Card title="Payment">
            <Row label="Method" value={<span className="capitalize">{order.payment_method}</span>} />
            <Row label="Payment ID" value={details.razorpayPaymentId} />
            <Row label="Razorpay order" value={details.razorpayOrderId} />
          </Card>
        </div>
      </div>
    </div>
  );
};

export default OrderDetails;
