import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, assetUrl } from "../../api/client";
import { formatDate, rupees } from "../../utils/format";
import "../../Style/Shop.css";

export function OrderDetails({ order }) {
  return (
    <div className="sf-order">
      <div className="sf-order-grid">
        <div className="sf-panel">
          <h3>Items</h3>
          <ul className="sf-mini-lines">
            {order.items.map((item, index) => (
              <li key={index}>
                {item.image && <img src={assetUrl(item.image)} alt="" loading="lazy" />}
                <span>
                  {item.name}
                  {item.color && ` · ${item.color}`} × {item.quantity}
                </span>
                <span>{rupees(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="sf-summary">
            <div>
              <dt>Subtotal</dt>
              <dd>{rupees(order.subtotal)}</dd>
            </div>
            {order.coupon?.discount > 0 && (
              <div className="sf-summary-good">
                <dt>Coupon {order.coupon.code}</dt>
                <dd>− {rupees(order.coupon.discount)}</dd>
              </div>
            )}
            {order.discount > 0 && (
              <div className="sf-summary-good">
                <dt>{order.payment?.method === "upi" ? `UPI discount (${order.payment.discountPercent}%)` : "Discount"}</dt>
                <dd>− {rupees(order.discount)}</dd>
              </div>
            )}
            <div>
              <dt>Shipping</dt>
              <dd>{order.shippingFee ? rupees(order.shippingFee) : "Free"}</dd>
            </div>
            <div className="sf-summary-total">
              <dt>Total</dt>
              <dd>{rupees(order.total)}</dd>
            </div>
          </dl>
          <p className="sf-muted">
            {order.payment.label} · Ship to {order.shipTo}
          </p>
        </div>

        <div className="sf-panel">
          <h3>Status: {order.statusLabel}</h3>
          {order.tracking.awb && (
            <p>
              {order.tracking.courier} · {order.tracking.awb}{" "}
              {order.tracking.trackingUrl && (
                <a className="sf-link-inline" href={order.tracking.trackingUrl} target="_blank" rel="noreferrer">
                  Track with courier
                </a>
              )}
            </p>
          )}
          <ol className="sf-timeline">
            {order.timeline.map((entry, index) => (
              <li key={index}>
                <strong>{entry.message}</strong>
                <span className="sf-muted">{formatDate(entry.date, true)}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

export default function TrackOrder() {
  const [params, setParams] = useSearchParams();
  const [number, setNumber] = useState(params.get("order") || "");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const lookup = async (value) => {
    if (!value.trim()) return;
    setBusy(true);
    setError("");
    try {
      setOrder(await api(`/orders/track/${encodeURIComponent(value.trim())}`));
    } catch (err) {
      setOrder(null);
      setError(err.message);
    }
    setBusy(false);
  };

  useEffect(() => {
    const initial = params.get("order");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- look up the order from the link once
    if (initial) lookup(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="sf-page">
      <header className="sf-page-head">
        <span className="sf-kicker">TRACK ORDER</span>
        <h1 className="sf-title">Where's my order?</h1>
      </header>
      <form
        className="sf-track"
        onSubmit={(event) => {
          event.preventDefault();
          setParams(number.trim() ? { order: number.trim() } : {});
          lookup(number);
        }}
      >
        <input placeholder="Order number, e.g. AGT-7K3M9QX2" value={number} onChange={(e) => setNumber(e.target.value)} aria-label="Order number" />
        <button className="sf-btn" disabled={busy}>
          {busy ? "Looking…" : "Track"}
        </button>
      </form>
      {error && <p className="sf-alert">{error}</p>}
      {order && (
        <>
          <h2 className="sf-subtitle">
            {order.orderNumber} · placed {formatDate(order.placedAt)}
          </h2>
          <OrderDetails order={order} />
        </>
      )}
    </div>
  );
}
