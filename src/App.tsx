import { useState } from "react";
import { Navigate, Outlet, RouterProvider, createBrowserRouter } from "react-router-dom";
import { useSelector } from "react-redux";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import ViewProduct from "./components/ViewProduct";
import GemstoneForm from "./components/GemstoneForm";
import Analytics from "./pages/Analytics/Analytics";
import Appointments from "./pages/Astrology/Appointments";
import Astrologers from "./pages/Astrology/Astrologers";
import BannerList from "./components/Banner/BannerList";
import CustomerDetails from "./pages/Customers/CustomerDetails";
import Customers from "./pages/Customers/Customers";
import Dashboard from "./pages/Dashboard/Dashboard";
import GemDetails from "./pages/Gemblogs/GemDetails";
import Gemblogs from "./pages/Gemblogs/Gemblogs";
import Login from "./pages/Login/Login";
import NavbarOffer from "./pages/NavbarOffer/NavbarOffer";
import NewOrder from "./pages/Orders/NewOrder";
import OrderDetails from "./pages/Orders/OrderDetails";
import Orders from "./pages/Orders/Orders";
import PoojaMetalOptions from "./pages/Pooja_and_Metal/PoojaMetalOptions";
import EditProductPage from "./pages/Products/EditProductPage";
import Products from "./pages/Products/Products";
import Reports from "./pages/Reports/Reports";
import Settings from "./pages/Settings/Settings";

const useLoggedIn = () => useSelector((state: any) => !!state.user.userType);

const Layout = () => {
  const loggedIn = useLoggedIn();
  const [menuOpen, setMenuOpen] = useState(false);
  if (!loggedIn) return <Navigate to="/" replace />;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-950 print:h-auto print:overflow-visible">
      <Navbar menuOpen={menuOpen} onToggleMenu={() => setMenuOpen(!menuOpen)} />
      <div className="relative flex flex-1 overflow-hidden print:overflow-visible">
        {menuOpen && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setMenuOpen(false)} aria-hidden="true" />}
        <aside className={`fixed bottom-0 left-0 top-14 z-40 w-60 flex-shrink-0 overflow-y-auto border-r border-white/5 bg-slate-900 transition-transform duration-200 md:static md:visible md:w-56 md:translate-x-0 print:hidden ${
          menuOpen ? "translate-x-0" : "invisible -translate-x-full"
        }`}>
          <Sidebar onNavigate={() => setMenuOpen(false)} />
        </aside>
        <main className="min-w-0 flex-1 overflow-y-auto print:overflow-visible">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const Start = () => (useLoggedIn() ? <Navigate to="/home/dashboard" replace /> : <Login />);

const Problem = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 p-6 text-center text-white">
    <p>This page doesn't exist or could not be shown.</p>
    <a href="/home/dashboard" className="text-sm text-indigo-400 hover:text-indigo-300">Go to the dashboard</a>
  </div>
);

// Created once, outside the components: a new router would reload every page and lose what was typed
const router = createBrowserRouter([
  { path: "/", element: <Start />, errorElement: <Problem /> },
  {
    path: "/home",
    element: <Layout />,
    errorElement: <Problem />,
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: "dashboard", element: <Dashboard /> },
      { path: "orders", element: <Orders /> },
      { path: "orders/new", element: <NewOrder /> },
      { path: "orders/:orderId", element: <OrderDetails /> },
      { path: "products", element: <Products /> },
      { path: "products/view/:id", element: <ViewProduct /> },
      { path: "products/edit/:id", element: <EditProductPage /> },
      { path: "customers", element: <Customers /> },
      { path: "customers/:id", element: <CustomerDetails /> },
      { path: "astrologers", element: <Astrologers /> },
      { path: "appointments", element: <Appointments /> },
      { path: "reports", element: <Reports /> },
      { path: "analytics", element: <Analytics /> },
      { path: "gemblogs", element: <Gemblogs /> },
      { path: "gemblogs/add", element: <GemstoneForm key="add" /> },
      { path: "gemblogs/edit/:id", element: <GemstoneForm key="edit" /> },
      { path: "gemblogs/:id", element: <GemDetails /> },
      { path: "navbaroffer", element: <NavbarOffer /> },
      { path: "banner-edit", element: <BannerList /> },
      { path: "pooja-metal", element: <PoojaMetalOptions /> },
      { path: "settings", element: <Settings /> },
    ],
  },
]);

const App = () => <RouterProvider router={router} />;

export default App;
