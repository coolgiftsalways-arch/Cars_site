import { useEffect, useState, useCallback } from "react";
import {
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  Link,
} from "react-router-dom";

import {
  Bell,
  CheckCheck,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  Settings as SettingsIcon,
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
import Subscribers from "./Subscribers";
import StoreSettings from "./Settings";

import { formatDate, rupees } from "../utils/format";

import "../Style/Admin.css";

const NAV = [
  {
    to: "/admin",
    label: "Dashboard",
    icon: LayoutDashboard,
    end: true,
    tab: true,
  },
  {
    to: "/admin/orders",
    label: "Orders",
    icon: ShoppingCart,
    tab: true,
    badge: "orders",
  },
  { to: "/admin/products", label: "Products", icon: Package, tab: true },
  { to: "/admin/coupons", label: "Coupons", icon: TicketPercent, tab: true },
  {
    to: "/admin/abandoned",
    label: "Abandoned carts",
    icon: ShoppingBag,
    badge: "abandoned",
  },
  { to: "/admin/categories", label: "Categories", icon: FolderTree },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/subscribers", label: "Subscribers", icon: Mail },
  { to: "/admin/reviews", label: "Reviews", icon: Star },
  { to: "/admin/settings", label: "Settings", icon: SettingsIcon },
];

const NOTIFICATION_INTERVAL = 5000;

// ============================================
// NOTIFICATION HOOK
// ============================================

function useOrderNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const data = await api("/orders/admin/notifications");

      setNotifications(data.items || []);
      setCount(data.unseen || 0);
    } catch (error) {
      console.error("Notification fetch failed:", error);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();

    const timer = setInterval(fetchNotifications, NOTIFICATION_INTERVAL);

    return () => clearInterval(timer);
  }, [fetchNotifications]);

  const markAllSeen = async () => {
    if (loading || count === 0) return;

    setLoading(true);

    try {
      await api("/orders/admin/notifications/seen", {
        method: "PATCH",
      });

      setNotifications([]);
      setCount(0);

      await fetchNotifications();
    } catch (error) {
      console.error("Unable to mark notifications as seen:", error);
    } finally {
      setLoading(false);
    }
  };

  return {
    notifications,
    count,
    loading,
    markAllSeen,
    refresh: fetchNotifications,
  };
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

// ============================================
// ADMIN APP
// ============================================

export default function AdminApp() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="ad-shell ad-center ad-muted">Loading...</div>;
  }

  if (!user || user.role !== "admin") {
    return <AdminLogin />;
  }

  return <AdminLayout />;
}

// ============================================
// ADMIN LAYOUT
// ============================================

function AdminLayout() {
  const { user, signOut } = useAuth();

  const [open, setOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const { pathname } = useLocation();

  const { notifications, count, loading, markAllSeen } =
    useOrderNotifications();

  const abandoned = useAbandonedCount(pathname);

  const current = [...NAV]
    .reverse()
    .find((item) =>
      item.end ? pathname === item.to : pathname.startsWith(item.to),
    );

  const badge = (item) => {
    const value =
      item.badge === "orders" ? count : item.badge === "abandoned" ? abandoned : 0;

    if (value <= 0) return null;

    return <em className="ad-badge">{value > 99 ? "99+" : value}</em>;
  };

  return (
    <div className="ad-shell">
      {/* SIDEBAR */}

      <aside className={`ad-sidebar ${open ? "is-open" : ""}`}>
        <div className="ad-sidebar-top">
          <div className="ad-brand">
            AUTO<span>GADGETE</span>
            <small>ADMIN</small>
          </div>

          <button
            type="button"
            className="ad-icon-btn ad-only-mobile"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav>
          <span className="ad-nav-label">Store</span>

          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
            >
              <item.icon size={18} />

              <span>{item.label}</span>

              {badge(item)}
            </NavLink>
          ))}
        </nav>

        <div className="ad-sidebar-foot">
          <a href="/" target="_blank" rel="noreferrer">
            <Store size={18} />
            View store
          </a>

          <button type="button" onClick={signOut}>
            <LogOut size={18} />
            Log out
          </button>

          <div className="ad-user">
            <span className="ad-avatar">
              {(user.name || user.email || "A").slice(0, 1).toUpperCase()}
            </span>

            <span>
              <strong>{user.name || "Admin"}</strong>
              <small>{user.email}</small>
            </span>
          </div>
        </div>
      </aside>

      {open && (
        <button
          type="button"
          className="ad-scrim"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}

      {/* MAIN */}

      <div className="ad-main">
        {/* TOPBAR */}

        <header className="ad-topbar">
          <button
            type="button"
            className="ad-menu"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>

          <strong>{current?.label || "Admin"}</strong>

          {/* RIGHT ACTIONS */}

          <div className="ad-topbar-actions">
            {/* NOTIFICATION BELL */}

            <div className="ad-notification-wrap">
              <button
                type="button"
                className={`ad-notification-btn ${
                  notificationOpen ? "active" : ""
                }`}
                onClick={() => setNotificationOpen((previous) => !previous)}
                aria-label="Notifications"
                aria-expanded={notificationOpen}
              >
                <Bell size={21} />

                {count > 0 && (
                  <span className="ad-notification-count">
                    {count > 99 ? "99+" : count}
                  </span>
                )}
              </button>

              {/* DROPDOWN */}

              {notificationOpen && (
                <div className="ad-notification-dropdown">
                  <div className="ad-notification-header">
                    <div>
                      <h3>Notifications</h3>

                      <span>
                        {count} new order{count !== 1 ? "s" : ""}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={markAllSeen}
                      disabled={loading || count === 0}
                    >
                      <CheckCheck size={16} />

                      {loading ? "Please wait..." : "Mark all as seen"}
                    </button>
                  </div>

                  {/* NOTIFICATION ITEMS */}

                  <div className="ad-notification-list">
                    {notifications.length > 0 ? (
                      notifications.map((order) => (
                        <Link
                          key={order._id}
                          to={`/admin/orders/${order._id}`}
                          className="ad-notification-item"
                          onClick={() => setNotificationOpen(false)}
                        >
                          <div className="ad-notification-icon">
                            <ShoppingCart size={18} />
                          </div>

                          <div className="ad-notification-info">
                            <strong>New order received</strong>

                            <span className="ad-notification-order">
                              {order.orderNumber}
                            </span>

                            <span>
                              {order.customer?.firstName}{" "}
                              {order.customer?.lastName}
                            </span>

                            <span className="ad-notification-amount">
                              {rupees(order.total)}
                            </span>

                            <small>
                              {formatDate(
                                order.placedAt || order.createdAt,
                                true,
                              )}
                            </small>
                          </div>

                          <span className="ad-notification-dot" />
                        </Link>
                      ))
                    ) : (
                      <div className="ad-notification-empty">
                        <Bell size={30} />

                        <strong>No new notifications</strong>

                        <span>New orders will appear here.</span>
                      </div>
                    )}
                  </div>

                  {/* FOOTER */}

                  <div className="ad-notification-footer">
                    <Link
                      to="/admin/orders"
                      onClick={() => setNotificationOpen(false)}
                    >
                      View all orders →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* VIEW STORE */}

            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="ad-icon-btn"
              aria-label="View store"
            >
              <Store size={18} />
            </a>
          </div>
        </header>

        {/* ROUTES */}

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

            <Route path="subscribers" element={<Subscribers />} />

            <Route path="settings" element={<StoreSettings />} />

            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </div>
      </div>

      {/* MOBILE TABBAR */}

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
