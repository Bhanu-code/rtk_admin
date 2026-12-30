import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, Menu, Search, X } from "lucide-react";
import logo from "@/assets/logo.jpeg";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ProfileDropdown } from "@/components/ProfileDropdown";
import { iconBtn, inputCls } from "@/components/admin/ui";
import { rupees, shortDate } from "@/utils/format";
import { customerName } from "@/utils/orders";
import { useCustomers, useOrders, useProducts } from "@/utils/queries";

const Results = ({ query, onOpen }: { query: string; onOpen: (link: string) => void }) => {
  const orders = useOrders();
  const products = useProducts();
  const customers = useCustomers();

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (text: string) => words.every((w) => text.toLowerCase().includes(w));
  const groups = [
    {
      name: "Products",
      rows: products.list.filter((p) => matches(`${p.name} ${p.sku}`)).map((p) => ({ link: `/home/products/view/${p.id}`, text: p.name, detail: p.sku })),
    },
    {
      name: "Customers",
      rows: customers.list.filter((c) => matches(`${customerName(c)} ${c.email} ${c.telephone}`)).map((c) => ({ link: `/home/customers/${c.id}`, text: customerName(c) || c.email, detail: c.telephone })),
    },
    {
      name: "Orders",
      rows: orders.list.filter((o) => matches(`${o.id} ${customerName(o.user)}`)).map((o) => ({ link: `/home/orders/${o.id}`, text: customerName(o.user) || o.id, detail: `${rupees(o.total_price)}, ${shortDate(o.created_at)}` })),
    },
  ].filter((g) => g.rows.length > 0);

  return (
    <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-white/10 bg-slate-900 p-2 shadow-2xl">
      {groups.map((g) => (
        <div key={g.name}>
          <p className="px-3 pb-1 pt-2 text-xs text-slate-500">{g.name}</p>
          {g.rows.slice(0, 5).map((r) => (
            <button key={r.link} onClick={() => onOpen(r.link)} className="flex w-full justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/5 focus:bg-white/5 focus:outline-none">
              <span className="truncate">{r.text}</span><span className="flex-shrink-0 text-slate-500">{r.detail}</span>
            </button>
          ))}
        </div>
      ))}
      {groups.length === 0 && (
        <p className="px-3 py-4 text-sm text-slate-500">
          {[orders, products, customers].some((q) => q.isLoading) ? "Loading..." : "Nothing found"}
        </p>
      )}
    </div>
  );
};

const Navbar = ({ menuOpen, onToggleMenu }: { menuOpen: boolean; onToggleMenu: () => void }) => {
  const navigate = useNavigate();
  const orders = useOrders();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); input.current?.focus(); }
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const waiting = orders.list.filter((o) => ["Refund needed", "Confirmed", "Pending"].includes(o.status || "Pending"));

  return (
    <header className="relative z-40 flex h-14 flex-shrink-0 items-center gap-3 border-b border-white/5 bg-slate-900 px-3 md:px-5 print:hidden">
      <button onClick={onToggleMenu} aria-label="Menu" aria-expanded={menuOpen} className={`${iconBtn} md:hidden`}>
        {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      <Link to="/home/dashboard" className="flex items-center gap-2.5 text-sm font-semibold text-white md:w-48">
        <img src={logo} alt="" className="h-8 w-8 rounded-lg bg-white object-contain" />
        <span className="hidden sm:block">Ratna Kuthi</span>
      </Link>

      <div ref={box} className="relative min-w-0 max-w-md flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          ref={input} type="search" aria-label="Search everything" placeholder="Search products, customers, orders"
          value={query} onFocus={() => setOpen(true)} onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          className={`${inputCls} !py-2 pl-9`}
        />
        {open && query.trim() && <Results query={query} onOpen={(link) => { navigate(link); setQuery(""); setOpen(false); }} />}
      </div>

      <div className="ml-auto flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger aria-label={`${waiting.length} orders waiting`} className={`${iconBtn} relative`}>
            <Bell className="h-5 w-5" />
            {waiting.length > 0 && <span className="absolute -right-0.5 -top-0.5 rounded-full bg-red-600 px-1.5 text-[11px] font-medium text-white">{waiting.length}</span>}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72 border-white/10 bg-slate-900 p-2 text-slate-200">
            <p className="px-2 pb-2 pt-1 text-xs text-slate-500">{waiting.length ? "Orders waiting for you" : "No orders waiting"}</p>
            {waiting.slice(0, 6).map((o) => (
              <DropdownMenuItem key={o.id} onClick={() => navigate(`/home/orders/${o.id}`)} className="flex cursor-pointer justify-between gap-3 focus:bg-white/5 focus:text-white">
                <span className="truncate">{customerName(o.user) || o.id}</span>
                <span className="flex-shrink-0 text-xs text-slate-400">{o.status === "Refund needed" ? "Refund needed" : "To ship"}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <ProfileDropdown />
      </div>
    </header>
  );
};

export default Navbar;
