import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, assetUrl } from "../api/client";
import { PageHead, StatusPill } from "./shared";
import AddressCard from "./AddressCard";
import CourierSections from "./CourierSections";
import { courierLabel } from "./couriers";
import { useApi } from "./useApi";
import { STATUS_LABELS, formatDate, rupees } from "../utils/format";

const NEXT_STATUSES = ["pending", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"];

export default function OrderDetail() {
  const { id } = useParams();
  const { data, error } = useApi(`/orders/admin/${id}`);
  if (error) return <p className="ad-alert">{error}</p>;
  if (!data) return <p className="ad-muted">Loading…</p>;
  return <OrderEditor key={data._id} initial={data} />;
}

function OrderEditor({ initial }) {
  const id = initial._id;
  const [order, setOrder] = useState(initial);
  const [shipping, setShipping] = useState({
    courier: initial.shipping?.courier || "",
    awb: initial.shipping?.awb || "",
    trackingUrl: initial.shipping?.trackingUrl || "",
  });
  const [status, setStatus] = useState(initial.status);
  const [reason, setReason] = useState("");
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ ok: "", error: "" });

  // A fresh copy of the order from the server (after saving, or from the Shipway / Shiprocket buttons).
  const apply = (updated) => {
    setOrder((previous) => ({ ...updated, parcel: updated.parcel ?? previous.parcel }));
    setStatus(updated.status);
    setShipping({
      courier: updated.shipping?.courier || "",
      awb: updated.shipping?.awb || "",
      trackingUrl: updated.shipping?.trackingUrl || "",
    });
  };

  const run = async (label, request) => {
    setBusy(true);
    setMessage({ ok: "", error: "" });
    let ok = false;
    try {
      const updated = await request();
      if (updated?._id) apply(updated);
      setMessage({ ok: label, error: "" });
      ok = true;
    } catch (error) {
      setMessage({ ok: "", error: error.message });
    }
    setBusy(false);
    return ok;
  };

  const save = () =>
    run("Order updated.", () =>
      api(`/orders/admin/${id}`, {
        method: "PATCH",
        body: { ...shipping, ...(status !== order.status ? { status, reason, notify } : {}) },
      }),
    );

  const placed = NEXT_STATUSES.includes(order.status);
  // Tracking number made by Shipway / Shiprocket (can't be typed over here).
  const shipwayAwb = Boolean(courierLabel(order.shipping?.provider) && order.shipping.awb && !order.shipping.testMode);
  const advance = order.payment.method === "cod" && order.payment.advancePaidAt ? order.payment.advance : 0;

  return (
    <>
      <PageHead title={order.orderNumber}>
        <StatusPill status={order.status} />
        <Link to="/admin/orders" className="ad-btn ad-btn-ghost">
          Back to orders
        </Link>
      </PageHead>

      {order.attention && <p className="ad-alert">{order.attention}</p>}
      {message.error && <p className="ad-alert">{message.error}</p>}
      {message.ok && <p className="ad-ok">{message.ok}</p>}

      <div className="ad-two">
        <div className="ad-stack">
          <section className="ad-card">
            <h2>Items</h2>
            <ul className="ad-list">
              {order.items.map((item, index) => (
                <li key={index}>
                  {item.image && <img src={assetUrl(item.image)} alt="" className="ad-thumb" />}
                  <span className="ad-grow">
                    {item.name}
                    {item.color && ` · ${item.color}`} × {item.quantity}
                    {item.sku && <small>SKU {item.sku}</small>}
                  </span>
                  <span>{rupees(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="ad-dl">
              <dt>Subtotal</dt>
              <dd>{rupees(order.subtotal)}</dd>
              {order.coupon?.discount > 0 && (
                <>
                  <dt>Coupon {order.coupon.code}</dt>
                  <dd>− {rupees(order.coupon.discount)}</dd>
                </>
              )}
              {order.discount > 0 && (
                <>
                  <dt>{order.payment.method === "upi" ? "UPI" : "COD"} discount ({order.payment.discountPercent}%)</dt>
                  <dd>− {rupees(order.discount)}</dd>
                </>
              )}
              <dt>Shipping</dt>
              <dd>{order.shippingFee ? rupees(order.shippingFee) : "Free"}</dd>
              <dt>
                <strong>Total</strong>
              </dt>
              <dd>
                <strong>{rupees(order.total)}</strong>
              </dd>
            </dl>
          </section>

          <section className="ad-card">
            <h2>Payment</h2>
            <dl className="ad-dl">
              <dt>Method</dt>
              <dd>{order.payment.method === "upi" ? "Online (Razorpay)" : "Cash on Delivery"}</dd>
              <dt>Status</dt>
              <dd>{order.payment.status}</dd>
              {advance > 0 && (
                <>
                  <dt>Advance paid online</dt>
                  <dd>{rupees(advance)}</dd>
                  <dt>Collect in cash</dt>
                  <dd>{rupees(order.total - advance)}</dd>
                </>
              )}
              {order.payment.paymentId && (
                <>
                  <dt>Razorpay payment</dt>
                  <dd>{order.payment.paymentId}</dd>
                </>
              )}
              {order.payment.paidAt && (
                <>
                  <dt>Paid</dt>
                  <dd>{formatDate(order.payment.paidAt, true)}</dd>
                </>
              )}
            </dl>
            <div className="ad-row">
              {order.payment.linkId && ["awaiting_payment", "expired"].includes(order.status) && (
                <button type="button" className="ad-btn ad-btn-ghost" disabled={busy} onClick={() => run("Checked with Razorpay.", () => api(`/orders/admin/${id}/sync-payment`, { method: "POST" }))}>
                  Check payment with Razorpay
                </button>
              )}
              {order.payment.method === "upi" && ["paid", "refunded"].includes(order.payment.status) && (
                <button
                  type="button"
                  className="ad-btn ad-btn-ghost"
                  disabled={busy}
                  onClick={() => {
                    const refunded = order.payment.status !== "refunded";
                    if (refunded && !window.confirm("Mark as refunded? Make the refund itself in the Razorpay dashboard.")) return;
                    run(refunded ? "Marked as refunded." : "Refund mark removed.", () => api(`/orders/admin/${id}`, { method: "PATCH", body: { refunded } }));
                  }}
                >
                  {order.payment.status === "refunded" ? "Undo refund mark" : "Mark as refunded"}
                </button>
              )}
            </div>
          </section>

          <section className="ad-card">
            <h2>Timeline</h2>
            <ol className="ad-timeline">
              {[...order.timeline].reverse().map((entry, index) => (
                <li key={index}>
                  <strong>{entry.message}</strong>
                  <small>{formatDate(entry.at, true)}</small>
                </li>
              ))}
            </ol>
            {order.emails?.length > 0 && (
              <>
                <h3>Emails</h3>
                <ul className="ad-list">
                  {order.emails.map((email, index) => (
                    <li key={index}>
                      <span className="ad-grow">
                        {email.type} → {email.to}
                        <small>{formatDate(email.at, true)}</small>
                      </span>
                      <span className={email.ok ? "ad-good" : "ad-bad"}>{email.ok ? "Sent" : email.error || "Failed"}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>

        <div className="ad-stack">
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
            <p>
              <a href={`mailto:${order.customer.email}`}>{order.customer.email}</a>
            </p>
            <AddressCard
              order={order}
              busy={busy}
              onSave={(body) => run("Delivery address updated.", () => api(`/orders/admin/${id}`, { method: "PATCH", body }))}
            />
            <p className="ad-muted">
              Placed {formatDate(order.placedAt || order.createdAt, true)} · {order.source}
            </p>
          </section>

          {placed && <CourierSections order={order} onUpdated={apply} />}

          {placed ? (
            <section className="ad-card ad-form">
              <h2>Update order</h2>
              <label>
                Status
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  {NEXT_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {STATUS_LABELS[value]}
                    </option>
                  ))}
                </select>
              </label>
              {status === "cancelled" && status !== order.status && (
                <label>
                  Reason (optional)
                  <input value={reason} onChange={(e) => setReason(e.target.value)} />
                </label>
              )}
              {!shipwayAwb && <p className="ad-muted ad-small">Shipping without Shipway / Shiprocket? Type the courier and tracking number here.</p>}
              <label>
                Courier
                <input value={shipping.courier} placeholder="e.g. Delhivery" onChange={(e) => setShipping({ ...shipping, courier: e.target.value })} />
              </label>
              <label>
                Tracking number (AWB)
                <input
                  value={shipping.awb}
                  disabled={Boolean(shipwayAwb)}
                  title={shipwayAwb ? `Made by ${courierLabel(order.shipping.provider)}` : undefined}
                  onChange={(e) => setShipping({ ...shipping, awb: e.target.value })}
                />
              </label>
              <label>
                Tracking link
                <input value={shipping.trackingUrl} placeholder="https://" onChange={(e) => setShipping({ ...shipping, trackingUrl: e.target.value })} />
              </label>
              {status !== order.status && ["shipped", "out_for_delivery", "delivered", "cancelled"].includes(status) && (
                <label className="ad-check">
                  <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Email the customer
                </label>
              )}
              <button type="button" className="ad-btn" disabled={busy} onClick={save}>
                {busy ? "Saving…" : "Save"}
              </button>
              <button
                type="button"
                className="ad-btn ad-btn-ghost"
                disabled={busy}
                onClick={() => run("Confirmation email sent (if email is set up).", () => api(`/orders/admin/${id}/resend-email`, { method: "POST", body: { type: "confirmation" } }))}
              >
                Resend confirmation email
              </button>
            </section>
          ) : (
            <section className="ad-card">
              <h2>Not a placed order</h2>
              <p className="ad-muted">
                This checkout is “{STATUS_LABELS[order.status]}”. It becomes a real order once the customer pays. Unpaid checkouts are released automatically.
              </p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
