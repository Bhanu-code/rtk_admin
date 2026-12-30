// src/utils/orders.ts
// Order types, statuses and the sums behind Dashboard, Reports and Analytics. No React here.
import { getGem } from "@/utils/productFilters";

export interface OrderItem {
  sku?: string | null;
  product_name?: string | null;
  order_type?: string | null;
  metal_type?: string | null;
  energization_type?: string | null;
  product_total?: number;
}

export interface Order {
  id: string;
  userId: string;
  productDetails: unknown;
  total_price: number;
  payment_method: string | null;
  status: string | null;
  created_at: string | null;
  user?: { firstname?: string | null; lastname?: string | null; email?: string; telephone?: string | null } | null;
}

export const ORDER_STATUSES = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled", "Refund needed"];

// Older orders hold productDetails as a JSON string or a plain list of items
export const readDetails = (value: unknown): Record<string, any> & { items: OrderItem[] } => {
  let data: any = value;
  if (typeof data === "string") {
    try { data = JSON.parse(data); } catch { data = null; }
  }
  if (Array.isArray(data)) return { items: data };
  return { ...data, items: Array.isArray(data?.items) ? data.items : [] };
};

/** False for "none", "no energization" and empty values */
export const isChosen = (value?: string | null) =>
  !!value && !["none", "no energization", "select a metal type"].includes(value.trim().toLowerCase());

/** Cancelled orders and those waiting for a refund don't count as sales. */
export const isSale = (o: Order) => o.status !== "Cancelled" && o.status !== "Refund needed";

export const customerName = (u?: { firstname?: string | null; lastname?: string | null } | null) =>
  [u?.firstname, u?.lastname].filter(Boolean).join(" ");

// ─── Periods ──────────────────────────────────────────────────────────────────

/** Local dates as "2026-12-31", both included. An empty end is open. */
export interface Period { from: string; to: string }

export const toDay = (value: string | Date) => new Date(value).toLocaleDateString("en-CA");

export const addDays = (day: string, n: number) => {
  const date = new Date(`${day}T12:00:00`);
  date.setDate(date.getDate() + n);
  return toDay(date);
};

export const lastDays = (n: number): Period => {
  const to = toDay(new Date());
  return { from: addDays(to, 1 - n), to };
};

export const inPeriod = (value: string | null | undefined, { from, to }: Period) => {
  if (!from && !to) return true;
  if (!value) return false;
  const day = toDay(value);
  return (!from || day >= from) && (!to || day <= to);
};

const daysIn = ({ from, to }: Period) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;

/** The same number of days just before this period, or null when it has no start or end. */
export const previousPeriod = (p: Period): Period | null =>
  p.from && p.to ? { from: addDays(p.from, -daysIn(p)), to: addDays(p.from, -1) } : null;

/** One total per day, or per month for long periods, with zeros for the gaps. */
export const timeSeries = (rows: { date: string | null; value: number }[], period: Period) => {
  const days = rows.filter((r) => r.date).map((r) => ({ day: toDay(r.date!), value: r.value }));
  const from = period.from || days.reduce((min, r) => (r.day < min ? r.day : min), toDay(new Date()));
  const to = period.to || toDay(new Date());
  if (from > to) return [];
  const byMonth = daysIn({ from, to }) > 62;
  const key = (day: string) => (byMonth ? day.slice(0, 7) : day);

  const totals = new Map<string, number>();
  for (let day = from; day <= to; day = addDays(day, 1)) totals.set(key(day), 0);
  for (const { day, value } of days) {
    if (totals.has(key(day))) totals.set(key(day), totals.get(key(day))! + value);
  }
  return [...totals].map(([k, value]) => ({
    value,
    label: new Date(`${k}${byMonth ? "-01" : ""}T12:00:00`)
      .toLocaleDateString("en-IN", byMonth ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" }),
  }));
};

// ─── Totals ───────────────────────────────────────────────────────────────────

export const summarize = (orders: Order[]) => {
  const sales = orders.filter(isSale);
  const revenue = sales.reduce((sum, o) => sum + o.total_price, 0);
  return { revenue, orders: sales.length, average: sales.length ? Math.round(revenue / sales.length) : 0 };
};

export interface Total { label: string; value: number; count: number }

/** Adds up rows that share a label, largest first. */
export const totalBy = <T,>(rows: T[], label: (row: T) => string, value: (row: T) => number): Total[] => {
  const totals = new Map<string, Total>();
  for (const row of rows) {
    const name = label(row);
    const total = totals.get(name) ?? { label: name, value: 0, count: 0 };
    total.value += value(row);
    total.count += 1;
    totals.set(name, total);
  }
  return [...totals.values()].sort((a, b) => b.value - a.value);
};

export const soldItems = (orders: Order[]) =>
  orders.filter(isSale).flatMap((order) => readDetails(order.productDetails).items.map((item) => ({ ...item, order })));

export const itemGem = (item: OrderItem) =>
  getGem({ id: "", sku: item.sku, name: item.product_name }).label;
