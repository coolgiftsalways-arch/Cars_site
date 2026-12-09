import { useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import {
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  ShoppingCart,
  Star,
  Store,
  TicketPercent,
  Users,
  X,
} from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import AdminLogin from "./AdminLogin";
import Dashboard from "./Dashboard";
import Orders from "./Orders";
import OrderDetail from "./OrderDetail";
import Products from "./Products";
import ProductForm from "./ProductForm";
import Categories from "./Categories";
import Coupons from "./Coupons";
import Customers from "./Customers";
import Reviews from "./Reviews";
import AbandonedCarts from "./AbandonedCarts";
import "../Style/Admin.css";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true, tab: true },
  { to: "/admin/orders", label: "Orders", icon: ShoppingCart, tab: true, badge: "orders" },
  { to: "/admin/products", label: "Products", icon: Package, tab: true },
  { to: "/admin/coupons", label: "Coupons", icon: TicketPercent, tab: true },
  { to: "/admin/categories", label: "Categories", icon: FolderTree },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/reviews", label: "Reviews", icon: Star },
  { to: "/admin/abandoned", label: "Abandoned carts", icon: ShoppingBag, badge: "abandoned" },
];

// New (unseen) orders, checked every minute so the badge stays current.
function useNewOrders(pathname) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let alive = true;
    const check = () =>
      api("/orders/admin", { query: { limit: 1 } })
        .then((data) => alive && setCount(data.unseen || 0))
        .catch(() => {});
    check();
    const timer = setInterval(check, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [pathname]);
  return count;
}

// Number of abandoned carts waiting for a follow-up (sidebar badge).
function useAbandonedCount(pathname) {
  const [open, setOpen] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = () =>
      api("/carts/admin/count")
        .then((data) => alive && setOpen(data.open || 0))
        .catch(() => {});
    load();
    const timer = setInterval(load, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [pathname]);

  return open;
}

export default function AdminApp() {
  const { user, loading } = useAuth();
  if (loading) return <div className="ad-shell ad-center ad-muted">Loading…</div>;
  if (!user || user.role !== "admin") return <AdminLogin />;
  return <AdminLayout />;
}

function AdminLayout() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const newOrders = useNewOrders(pathname);
  const current = [...NAV].reverse().find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to)));

  const badge = (item) => (item.badge === "orders" && newOrders > 0 ? <em className="ad-badge">{newOrders > 99 ? "99+" : newOrders}</em> : null);

  return (
    <div className="ad-shell">
      <aside className={`ad-sidebar ${open ? "is-open" : ""}`}>
        <div className="ad-sidebar-top">
          <div className="ad-brand">
            AUTO<span>GADGETE</span>
            <small>ADMIN</small>
          </div>
          <button type="button" className="ad-icon-btn ad-only-mobile" onClick={() => setOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>
        <nav>
          <span className="ad-nav-label">Store</span>
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}>
              <item.icon size={18} /> <span>{item.label}</span> {badge(item)}
            </NavLink>
          ))}
        </nav>
        <div className="ad-sidebar-foot">
          <a href="/" target="_blank" rel="noreferrer">
            <Store size={18} /> View store
          </a>
          <button type="button" onClick={signOut}>
            <LogOut size={18} /> Log out
          </button>
          <div className="ad-user">
            <span className="ad-avatar">{(user.name || user.email || "A").slice(0, 1).toUpperCase()}</span>
            <span>
              <strong>{user.name || "Admin"}</strong>
              <small>{user.email}</small>
            </span>
          </div>
        </div>
      </aside>
      {open && <button type="button" className="ad-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}

      <div className="ad-main">
        <header className="ad-topbar">
          <button type="button" className="ad-menu" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <strong>{current?.label || "Admin"}</strong>
          <a href="/" target="_blank" rel="noreferrer" className="ad-icon-btn" aria-label="View store">
            <Store size={18} />
          </a>
        </header>
        <div className="ad-content">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="products" element={<Products />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id" element={<ProductForm />} />
            <Route path="coupons" element={<Coupons />} />
            <Route path="categories" element={<Categories />} />
            <Route path="customers" element={<Customers />} />
            <Route path="reviews" element={<Reviews />} />

            <Route path="abandoned" element={<AbandonedCarts />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </div>
      </div>

      {/* Phone: quick tabs at the bottom; the rest is in the menu. */}
      <nav className="ad-tabbar" aria-label="Quick navigation">
        {NAV.filter((item) => item.tab).map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end}>
            <item.icon size={20} />
            <span>{item.label}</span>
            {badge(item)}
          </NavLink>
        ))}
        <button type="button" onClick={() => setOpen(true)}>
          <Menu size={20} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
