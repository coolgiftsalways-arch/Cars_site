import { Link } from "react-router-dom";
import { PageHead, StatusPill } from "./shared";
import { useApi } from "./useApi";
import { formatDate, rupees } from "../utils/format";

export default function Dashboard() {
  const stats = useApi("/orders/admin/stats");
  const recent = useApi("/orders/admin", { limit: 8 });
  const products = useApi("/products/admin/all", { limit: 100 });

  const by = stats.data?.byStatus || {};
  const lowStock = (products.data?.items || []).filter((p) => p.status === "active" && p.stock <= 5);

  const tiles = [
    { label: "Revenue · last 30 days", value: rupees(stats.data?.last30Days.revenue) },
    { label: "Orders · last 30 days", value: stats.data?.last30Days.orders ?? "–" },
    { label: "New (to process)", value: by.pending || 0, to: "/admin/orders?status=pending" },
    { label: "Processing", value: by.processing || 0, to: "/admin/orders?status=processing" },
    { label: "Shipped / out for delivery", value: (by.shipped || 0) + (by.out_for_delivery || 0), to: "/admin/orders?status=shipped" },
    { label: "Awaiting payment", value: by.awaiting_payment || 0, to: "/admin/orders?status=awaiting_payment" },
  ];

  return (
    <>
      <PageHead title="Dashboard" />
      {stats.error && <p className="ad-alert">{stats.error}</p>}
      <div className="ad-tiles">
        {tiles.map((tile) =>
          tile.to ? (
            <Link key={tile.label} to={tile.to} className="ad-tile">
              <span>{tile.label}</span>
              <strong>{tile.value}</strong>
            </Link>
          ) : (
            <div key={tile.label} className="ad-tile">
              <span>{tile.label}</span>
              <strong>{tile.value}</strong>
            </div>
          ),
        )}
      </div>

      <div className="ad-two">
        <section className="ad-card">
          <div className="ad-card-head">
            <h2>Latest orders {recent.data?.unseen > 0 && <span className="ad-pill ad-pill-pending">{recent.data.unseen} new</span>}</h2>
            <Link to="/admin/orders">All orders</Link>
          </div>
          <table className="ad-table">
            <tbody>
              {(recent.data?.items || []).map((order) => (
                <tr key={order._id} className={order.seenByAdmin ? "" : "ad-unseen"}>
                  <td>
                    <Link to={`/admin/orders/${order._id}`}>{order.orderNumber}</Link>
                    <small>{formatDate(order.placedAt || order.createdAt, true)}</small>
                  </td>
                  <td>
                    {order.customer.firstName} {order.customer.lastName}
                  </td>
                  <td>{rupees(order.total)}</td>
                  <td>
                    <StatusPill status={order.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {recent.data && !recent.data.items.length && <p className="ad-muted">No orders yet.</p>}
        </section>

        <section className="ad-card">
          <div className="ad-card-head">
            <h2>Low stock</h2>
            <Link to="/admin/products">Products</Link>
          </div>
          {lowStock.length ? (
            <ul className="ad-list">
              {lowStock.map((product) => (
                <li key={product.id}>
                  <Link to={`/admin/products/${product.id}`}>{product.name}</Link>
                  <span className={product.stock === 0 ? "ad-bad" : "ad-warn"}>{product.stock === 0 ? "Sold out" : `${product.stock} left`}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ad-muted">{products.data ? "Everything is well stocked." : "Loading…"}</p>
          )}
        </section>
      </div>
    </>
  );
}
