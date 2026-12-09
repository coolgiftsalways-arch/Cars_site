
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Clock3,
  IndianRupee,
  PackageCheck,
  Plus,
  ShoppingBag,
  TicketPercent,
  Truck,
  Wallet,
  Bell,
  CheckCheck,
} from "lucide-react";

import useStoreConfig, { upiPercentOf } from "../hooks/useStoreConfig";
import { PageHead, StatusPill } from "./shared";
import { useApi } from "./useApi";
import { formatDate, rupees } from "../utils/format";
import { api } from "../api/client";

export default function Dashboard() {
  const stats = useApi("/orders/admin/stats");
  const recent = useApi("/orders/admin", { limit: 8 });
  const products = useApi("/products/admin/all", { limit: 100 });

  const config = useStoreConfig();
  const upiPercent = upiPercentOf(config);

  const [markingSeen, setMarkingSeen] = useState(false);
  const [notificationError, setNotificationError] = useState("");

  const unseen = recent.data?.unseen || 0;
  const orders = recent.data?.items || [];
  const by = stats.data?.byStatus || {};

  const lowStock = (products.data?.items || []).filter(
    (p) => p.status === "active" && p.stock <= 5
  );

  const refreshOrders = useCallback(async () => {
    await recent.reload();
  }, [recent.reload]);

  // Refresh order count every 10 seconds.
  useEffect(() => {
    const interval = setInterval(() => {
      refreshOrders();
    }, 10000);

    return () => clearInterval(interval);
  }, [refreshOrders]);

  // Mark all unread orders as seen.
  const handleSeenAll = async () => {
    if (!unseen || markingSeen) return;

    setMarkingSeen(true);
    setNotificationError("");

    try {
      await api("/orders/admin/notifications/seen", {
        method: "PATCH",
      });

      await refreshOrders();
    } catch (error) {
      setNotificationError(error.message || "Unable to mark orders as seen.");
    } finally {
      setMarkingSeen(false);
    }
  };

  const tiles = [
    {
      label: "Revenue · 30 days",
      value: stats.data
        ? rupees(stats.data.last30Days.revenue)
        : "–",
      icon: IndianRupee,
      accent: true,
    },
    {
      label: "Orders · 30 days",
      value: stats.data?.last30Days.orders ?? "–",
      icon: ShoppingBag,
    },
    {
      label: "New · to process",
      value: by.pending || 0,
      to: "/admin/orders?status=pending",
      icon: Clock3,
      hot: by.pending > 0,
    },
    {
      label: "Processing",
      value: by.processing || 0,
      to: "/admin/orders?status=processing",
      icon: PackageCheck,
    },
    {
      label: "Shipped / on the way",
      value: (by.shipped || 0) + (by.out_for_delivery || 0),
      to: "/admin/orders?status=shipped",
      icon: Truck,
    },
    {
      label: "Awaiting payment",
      value: by.awaiting_payment || 0,
      to: "/admin/orders?status=awaiting_payment",
      icon: Wallet,
    },
  ];

  return (
    <>
      <PageHead
        title="Dashboard"
        subtitle="Your store at a glance."
      >
        <Link to="/admin/coupons" className="ad-btn ad-btn-ghost">
          <TicketPercent size={16} />
          Coupons
        </Link>

        <Link to="/admin/products/new" className="ad-btn">
          <Plus size={16} />
          Add product
        </Link>
      </PageHead>

      {config && (
        <div className={`ad-offer ${upiPercent ? "" : "is-off"}`}>
          <TicketPercent size={20} />

          <div>
            <strong>
              {upiPercent
                ? `UPI offer is live: ${upiPercent}% off every online payment`
                : "No UPI discount is running"}
            </strong>

            <span>
              Change it with UPI_DISCOUNT_PERCENT in backend/.env
              (then restart the backend). Coupons stack on top:
              the coupon comes off first.
            </span>
          </div>
        </div>
      )}

      {stats.error && <p className="ad-alert">{stats.error}</p>}
      {recent.error && <p className="ad-alert">{recent.error}</p>}

      <div className="ad-tiles">
        {tiles.map((tile) =>
          tile.to ? (
            <Link
              key={tile.label}
              to={tile.to}
              className={`ad-tile ${tile.hot ? "is-hot" : ""}`}
            >
              <tile.icon size={18} />
              <span>{tile.label}</span>
              <strong>{tile.value}</strong>
            </Link>
          ) : (
            <div
              key={tile.label}
              className={`ad-tile ${tile.accent ? "is-accent" : ""}`}
            >
              <tile.icon size={18} />
              <span>{tile.label}</span>
              <strong>{tile.value}</strong>
            </div>
          )
        )}
      </div>

      {unseen > 0 && (
        <div
          className="ad-offer"
          style={{ marginTop: 20 }}
        >
          <Bell size={20} />

          <div>
            <strong>
              You have {unseen} new {unseen === 1 ? "order" : "orders"}!
            </strong>
            <span>Check your latest orders below.</span>
          </div>
        </div>
      )}

      <div className="ad-two">
        <section className="ad-card">
          <div className="ad-card-head">
            <h2>
              Latest orders

              {unseen > 0 && (
                <span className="ad-pill ad-pill-pending">
                  {unseen} new
                </span>
              )}
            </h2>

            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              {unseen > 0 && (
                <button
                  type="button"
                  className="ad-btn ad-btn-ghost"
                  onClick={handleSeenAll}
                  disabled={markingSeen}
                >
                  <CheckCheck size={16} />
                  {markingSeen ? "Updating..." : "Seen All"}
                </button>
              )}

              <Link to="/admin/orders">All orders</Link>
            </div>
          </div>

          {notificationError && (
            <p className="ad-alert">{notificationError}</p>
          )}

          <table className="ad-table ad-table-cards">
            <tbody>
              {orders.map((order) => (
                <tr
                  key={order._id}
                  className={order.seenByAdmin ? "" : "ad-unseen"}
                >
                  <td data-label="Order">
                    <Link to={`/admin/orders/${order._id}`}>
                      {order.orderNumber}
                    </Link>

                    <small>
                      {formatDate(
                        order.placedAt || order.createdAt,
                        true
                      )}
                    </small>
                  </td>

                  <td data-label="Customer">
                    {order.customer.firstName}{" "}
                    {order.customer.lastName}
                  </td>

                  <td data-label="Total">
                    {rupees(order.total)}
                  </td>

                  <td data-label="Status">
                    <StatusPill status={order.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {recent.data && orders.length === 0 && (
            <p className="ad-muted">No orders yet.</p>
          )}
        </section>

        <section className="ad-card">
          <div className="ad-card-head">
            <h2>Low stock</h2>
            <Link to="/admin/products">Products</Link>
          </div>

          {lowStock.length > 0 ? (
            <ul className="ad-list">
              {lowStock.map((product) => (
                <li key={product.id}>
                  <Link to={`/admin/products/${product.id}`}>
                    {product.name}
                  </Link>

                  <span
                    className={
                      product.stock === 0 ? "ad-bad" : "ad-warn"
                    }
                  >
                    {product.stock === 0
                      ? "Sold out"
                      : `${product.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ad-muted">
              {products.data
                ? "Everything is well stocked."
                : "Loading…"}
            </p>
          )}
        </section>
      </div>
    </>
  );
}
