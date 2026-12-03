import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Pager, PageHead, StatusPill } from "./shared";
import { useApi } from "./useApi";
import { STATUS_LABELS, formatDate, rupees } from "../utils/format";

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
          <input className="ad-input" placeholder="Order no., name, phone, email" value={query} onChange={(e) => setQuery(e.target.value)} />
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
                    {order.customer.phone} · {order.shippingAddress.city}
                  </small>
                </td>
                <td data-label="Items">{order.items.reduce((sum, item) => sum + item.quantity, 0)}</td>
                <td data-label="Total">{rupees(order.total)}</td>
                <td data-label="Payment">
                  {order.payment.method === "upi" ? "Online" : "COD"}
                  <small>{order.payment.status}</small>
                </td>
                <td data-label="Status">
                  <StatusPill status={order.status} />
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
