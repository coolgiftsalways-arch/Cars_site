import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ExternalLink, Eye, X } from "lucide-react";
import { api, assetUrl } from "../api/client";
import AddressCard from "./AddressCard";
import CourierSections from "./CourierSections";
import { courierLabel } from "./couriers";
import { Pager, PageHead, StatusPill } from "./shared";
import { useApi } from "./useApi";
import { STATUS_LABELS, formatDate, rupees } from "../utils/format";

const PLACED = ["pending", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"];

// Full delivery address in the list (street, area, city, state, PIN).
function ShipTo({ order }) {
  const a = order.shippingAddress || {};
  return (
    <>
      <span>{[a.line1, a.line2].filter(Boolean).join(", ") || "—"}</span>
      <small>
        {a.city}, {a.state} – <strong>{a.pincode}</strong>
      </small>
    </>
  );
}

// Where the shipment is: Shipway / Shiprocket status / AWB, or the courier typed in by hand.
function ShipwayTag({ shipping = {} }) {
  const service = courierLabel(shipping.provider);
  if (service) {
    if (shipping.testMode) return <small className="ad-ship-tag is-test">{service} TEST</small>;
    if (shipping.awb) {
      return (
        <small className="ad-ship-tag" title={shipping.providerStatus || ""}>
          {service} · {shipping.courier ? `${shipping.courier} · ` : ""}
          {shipping.awb}
        </small>
      );
    }
    if (shipping.pushedAt) return <small className="ad-ship-tag is-wait">In {service} · courier not booked</small>;
  }
  if (shipping.awb) {
    return (
      <small className="ad-ship-tag">
        {shipping.courier || "Courier"} · {shipping.awb}
      </small>
    );
  }
  return null;
}

// Eye icon → side panel: full delivery address + Shipway / Shiprocket buttons, without leaving the list.
function OrderQuickView({ id, onClose, onChanged }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let live = true;
    api(`/orders/admin/${id}`)
      .then((data) => live && setOrder(data))
      .catch((err) => live && setError(err.message));
    return () => {
      live = false;
    };
  }, [id]);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // A fresh copy from the server (after the address is saved or a courier button is used).
  const apply = (updated) => {
    if (!updated?._id) return;
    setOrder((previous) => ({ ...updated, parcel: updated.parcel ?? previous?.parcel }));
    onChanged();
  };

  const saveAddress = async (body) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      apply(await api(`/orders/admin/${id}`, { method: "PATCH", body }));
      setMessage("Delivery address updated.");
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const advance = order?.payment.method === "cod" && order.payment.advancePaidAt ? order.payment.advance : 0;

  return (
    <div className="ad-drawer-backdrop" onClick={onClose}>
      <aside className="ad-drawer" role="dialog" aria-modal="true" aria-label="Order details" onClick={(event) => event.stopPropagation()}>
        <div className="ad-drawer-head">
          <div>
            <small className="ad-muted">Order details</small>
            <h2>{order?.orderNumber || "Loading…"}</h2>
            {order && <small className="ad-muted">{formatDate(order.placedAt || order.createdAt, true)}</small>}
          </div>
          {order && <StatusPill status={order.status} />}
          <button type="button" className="ad-icon-btn" aria-label="Close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {error && <p className="ad-alert">{error}</p>}
        {message && <p className="ad-ok">{message}</p>}
        {!order && !error && <p className="ad-muted">Loading…</p>}

        {order && (
          <div className="ad-stack">
            {order.attention && <p className="ad-alert">{order.attention}</p>}

            <section className="ad-card">
              <h2>Customer</h2>
              <p>
                <strong>
                  {order.customer.firstName} {order.customer.lastName}
                </strong>
              </p>
              <p>
                <a href={`tel:+91${order.customer.phone}`}>{order.customer.phone}</a> ·{" "}
                <a href={`https://wa.me/91${order.customer.phone}`} target="_blank" rel="noreferrer">
                  WhatsApp
                </a>
              </p>
              <AddressCard order={order} busy={busy} onSave={saveAddress} />
            </section>

            <section className="ad-card">
              <h2>Items</h2>
              <ul className="ad-list">
                {order.items.map((item, index) => (
                  <li key={index}>
                    {item.image && <img src={assetUrl(item.image)} alt="" className="ad-thumb" />}
                    <span className="ad-grow">
                      {item.name}
                      {item.color && ` · ${item.color}`} × {item.quantity}
                    </span>
                    <span>{rupees(item.price * item.quantity)}</span>
                  </li>
                ))}
              </ul>
              <dl className="ad-dl">
                <dt>Total</dt>
                <dd>
                  <strong>{rupees(order.total)}</strong>
                </dd>
                <dt>Payment</dt>
                <dd>
                  {order.payment.method === "upi" ? "Online" : "Cash on Delivery"} · {order.payment.status}
                </dd>
                {advance > 0 && (
                  <>
                    <dt>Collect in cash</dt>
                    <dd>{rupees(order.total - advance)}</dd>
                  </>
                )}
              </dl>
            </section>

            {PLACED.includes(order.status) && <CourierSections order={order} onUpdated={apply} />}

            <Link to={`/admin/orders/${order._id}`} className="ad-btn ad-btn-ghost">
              <ExternalLink size={15} /> Open full order (status, timeline, emails)
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const search = params.get("search") || "";
  const page = Number(params.get("page")) || 1;
  const [query, setQuery] = useState(search);
  const [viewing, setViewing] = useState(null);

  const { data, error, loading, reload } = useApi("/orders/admin", { status, search, page, unpaid: status ? undefined : "false" });

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  return (
    <>
      <PageHead title="Orders" subtitle="New orders are highlighted. Open one to update its status.">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ search: query.trim() });
          }}
        >
          <input className="ad-input" placeholder="Order no., name, phone, city, PIN, AWB" value={query} onChange={(e) => setQuery(e.target.value)} />
        </form>
        <select className="ad-input" value={status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">All placed orders</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </PageHead>

      {error && <p className="ad-alert">{error}</p>}
      <div className="ad-card ad-table-wrap">
        <table className="ad-table ad-table-cards">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Ship to</th>
              <th>Items</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Status</th>
              <th aria-label="Details" />
            </tr>
          </thead>
          <tbody>
            {(data?.items || []).map((order) => (
              <tr key={order._id} className={order.seenByAdmin ? "" : "ad-unseen"}>
                <td data-label="Order">
                  <Link to={`/admin/orders/${order._id}`}>{order.orderNumber}</Link>
                  <small>{formatDate(order.placedAt || order.createdAt, true)}</small>
                </td>
                <td data-label="Customer">
                  {order.customer.firstName} {order.customer.lastName}
                  <small>
                    <a href={`tel:+91${order.customer.phone}`}>{order.customer.phone}</a>
                  </small>
                </td>
                <td data-label="Ship to" className="ad-order-address">
                  <ShipTo order={order} />
                </td>
                <td data-label="Items">{order.items.reduce((sum, item) => sum + item.quantity, 0)}</td>
                <td data-label="Total">{rupees(order.total)}</td>
                <td data-label="Payment">
                  {order.payment.method === "upi" ? "Online" : "COD"}
                  <small>{order.payment.status}</small>
                </td>
                <td data-label="Status">
                  <StatusPill status={order.status} />
                  <ShipwayTag shipping={order.shipping} />
                  {order.attention && <small className="ad-bad">Needs attention</small>}
                </td>
                <td data-label="Details" className="ad-view-cell">
                  <button
                    type="button"
                    className="ad-icon-btn"
                    title="Full address & shipping"
                    aria-label={`View ${order.orderNumber}`}
                    onClick={() => setViewing(order._id)}
                  >
                    <Eye size={17} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && !data.items.length && <p className="ad-muted ad-pad">No orders found.</p>}
        {loading && !data && <p className="ad-muted ad-pad">Loading…</p>}
      </div>
      <Pager data={data} page={page} onPage={(p) => update({ page: String(p) })} />
      {viewing && <OrderQuickView id={viewing} onClose={() => setViewing(null)} onChanged={reload} />}
    </>
  );
}
