import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Pager, PageHead, StatusPill } from "./shared";
import { useApi } from "./useApi";
import { STATUS_LABELS, formatDate, rupees } from "../utils/format";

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

// Where the shipment is: Shipway status / AWB, or the courier typed in by hand.
function ShipwayTag({ shipping = {} }) {
  if (shipping.provider === "shipway") {
    if (shipping.testMode) return <small className="ad-ship-tag is-test">Shipway TEST</small>;
    if (shipping.awb) {
      return (
        <small className="ad-ship-tag" title={shipping.providerStatus || ""}>
          Shipway · {shipping.courier ? `${shipping.courier} · ` : ""}
          {shipping.awb}
        </small>
      );
    }
    if (shipping.pushedAt) return <small className="ad-ship-tag is-wait">In Shipway · courier not booked</small>;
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

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const search = params.get("search") || "";
  const page = Number(params.get("page")) || 1;
  const [query, setQuery] = useState(search);

  const { data, error, loading } = useApi("/orders/admin", { status, search, page, unpaid: status ? undefined : "false" });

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
              </tr>
            ))}
          </tbody>
        </table>
        {data && !data.items.length && <p className="ad-muted ad-pad">No orders found.</p>}
        {loading && !data && <p className="ad-muted ad-pad">Loading…</p>}
      </div>
      <Pager data={data} page={page} onPage={(p) => update({ page: String(p) })} />
    </>
  );
}
