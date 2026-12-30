import { NavLink } from "react-router-dom";
import {
  BarChart3, BookOpen, CalendarDays, Flame, Image, LayoutDashboard, LineChart, Megaphone,
  Package, Settings, ShoppingBag, Sparkles, Users,
} from "lucide-react";

const SECTIONS = [
  {
    items: [
      { name: "Dashboard", link: "dashboard", Icon: LayoutDashboard },
      { name: "Orders", link: "orders", Icon: ShoppingBag },
      { name: "Products", link: "products", Icon: Package },
      { name: "Customers", link: "customers", Icon: Users },
      { name: "Reports", link: "reports", Icon: BarChart3 },
      { name: "Analytics", link: "analytics", Icon: LineChart },
    ],
  },
  {
    title: "Astrology",
    items: [
      { name: "Astrologers", link: "astrologers", Icon: Sparkles },
      { name: "Appointments", link: "appointments", Icon: CalendarDays },
    ],
  },
  {
    title: "Website",
    items: [
      { name: "Gem blogs", link: "gemblogs", Icon: BookOpen },
      { name: "Banners", link: "banner-edit", Icon: Image },
      { name: "Offer bar", link: "navbaroffer", Icon: Megaphone },
      { name: "Pooja and metal", link: "pooja-metal", Icon: Flame },
    ],
  },
  { items: [{ name: "Settings", link: "settings", Icon: Settings }] },
];

const Sidebar = ({ onNavigate }: { onNavigate: () => void }) => (
  <nav aria-label="Main" className="space-y-5 px-3 py-5">
    {SECTIONS.map(({ title, items }, i) => (
      <div key={i} className="space-y-0.5">
        {title && <p className="px-3 pb-1 text-xs text-slate-500">{title}</p>}
        {items.map(({ name, link, Icon }) => (
          <NavLink key={link} to={`/home/${link}`} onClick={onNavigate}
            className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
              isActive ? "bg-white/10 font-medium text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"
            }`}>
            <Icon className="h-4 w-4" /> {name}
          </NavLink>
        ))}
      </div>
    ))}
  </nav>
);

export default Sidebar;
