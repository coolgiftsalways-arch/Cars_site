import { useState } from "react";
import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { FolderTree, LayoutDashboard, LogOut, Menu, Package, ShoppingCart, Star, Store, Users, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import AdminLogin from "./AdminLogin";
import Dashboard from "./Dashboard";
import Orders from "./Orders";
import OrderDetail from "./OrderDetail";
import Products from "./Products";
import ProductForm from "./ProductForm";
import Categories from "./Categories";
import Customers from "./Customers";
import Reviews from "./Reviews";
import "../Style/Admin.css";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: FolderTree },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/reviews", label: "Reviews", icon: Star },
];

export default function AdminApp() {
  const { user, loading, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  if (loading) return <div className="ad-shell ad-center">Loading…</div>;
  if (!user || user.role !== "admin") return <AdminLogin />;

  return (
    <div className="ad-shell">
      <aside className={`ad-sidebar ${open ? "is-open" : ""}`}>
        <div className="ad-brand">
          AUTO<span>GADGETE</span>
          <small>ADMIN</small>
        </div>
        <nav>
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}>
              <Icon size={18} /> {label}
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
          <span className="ad-muted">{user.email}</span>
        </div>
      </aside>
      {open && <button type="button" className="ad-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}

      <div className="ad-main">
        <header className="ad-topbar">
          <button type="button" className="ad-menu" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
          <strong>AutoGadgete admin</strong>
        </header>
        <div className="ad-content">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="products" element={<Products />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id" element={<ProductForm />} />
            <Route path="categories" element={<Categories />} />
            <Route path="customers" element={<Customers />} />
            <Route path="reviews" element={<Reviews />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
