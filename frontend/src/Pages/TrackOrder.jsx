// Track Order page (design by the frontend team), connected to GET /api/orders/track/:value.
// Works with the order number (AGT-XXXXXXXX) or the courier AWB added in the admin panel.
// Links in order emails open it as /track-order?order=AGT-XXXXXXXX and look it up straight away.
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  Box,
  Check,
  Clock3,
  Copy,
  Home,
  MapPin,
  Package,
  PackageCheck,
  ShoppingBag,
  Truck,
  XCircle,
} from "lucide-react";
import { api, assetUrl } from "../api/client";
import useStoreConfig from "../hooks/useStoreConfig";
import usePageMeta from "../hooks/usePageMeta";
import { formatDate, rupees } from "../utils/format";
import "../Style/TrackOrder.css";

// The steps a placed order goes through, in order.
const STEPS = [
  { status: "pending", title: "Order Placed", icon: Check },
  { status: "processing", title: "Packed", icon: PackageCheck },
  { status: "shipped", title: "Shipped", icon: Truck },
  { status: "out_for_delivery", title: "Out for Delivery", icon: Package },
  { status: "delivered", title: "Delivered", icon: Home },
];
const RANK = Object.fromEntries(STEPS.map((step, index) => [step.status, index]));

const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "";

function stepsFor(order) {
  const reached = RANK[order.status] ?? 0;
  const when = (status) => order.timeline.find((entry) => entry.status === status)?.date;
  return STEPS.map((step, index) => {
    const completed = index <= reached;
    let date = completed ? formatDate(when(step.status) || (index === 0 ? order.placedAt : null), true) : "";
    if (!completed && step.status === "delivered" && order.estimatedDelivery) {
      date = `ETA: ${shortDate(order.estimatedDelivery.from)} – ${shortDate(order.estimatedDelivery.to)}`;
    }
    return { ...step, completed, current: index === reached, date: date || (completed ? "Done" : "Pending") };
  });
}

function TrackOrder() {
  usePageMeta("Track Your Order", "Check the delivery status of your AutoGadgete order.");
  const [params, setParams] = useSearchParams();
  const config = useStoreConfig();
  const [trackType, setTrackType] = useState("order");
  const [trackingId, setTrackingId] = useState(params.get("order") || "");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const lookup = async (value) => {
    const wanted = value.trim();
    if (!wanted) {
      setError("Please enter your tracking details.");
      return;
    }
    setError("");
    setLoading(true);
    setOrder(null);
    try {
      setOrder(await api(`/orders/track/${encodeURIComponent(wanted)}`));
    } catch (err) {
      setError(err.message || "Unable to track your order. Please try again.");
    }
    setLoading(false);
  };

  // Opened from an order email: look the order up straight away.
  useEffect(() => {
    const initial = params.get("order");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- look up the order from the link once
    if (initial) lookup(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTrack = (event) => {
    event.preventDefault();
    if (trackType === "order") setParams(trackingId.trim() ? { order: trackingId.trim() } : {});
    lookup(trackingId);
  };

  const copyOrderId = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Unable to copy the Order ID.");
    }
  };

  const support = config?.support || {};
  const helpLink = support.whatsapp
    ? `https://wa.me/${support.whatsapp}?text=${encodeURIComponent(
        `Hi! I need help with my order${order ? ` ${order.orderNumber}` : ""}.`,
      )}`
    : support.email
      ? `mailto:${support.email}${order ? `?subject=${encodeURIComponent(`Order ${order.orderNumber}`)}` : ""}`
      : support.phone
        ? `tel:${support.phone}`
        : "";

  const cancelled = order?.status === "cancelled";
  const steps = order && !cancelled ? stepsFor(order) : [];
  const itemCount = order ? order.items.reduce((sum, item) => sum + item.quantity, 0) : 0;

  return (
    <main className="track-page">
      {/* HERO */}
      <section className="track-hero">
        <div className="track-hero-content">
          <div className="track-eyebrow">
            <span></span>
            ORDER UPDATES
          </div>

          <h1>
            TRACK YOUR
            <span>ORDER.</span>
          </h1>

          <p>
            Enter your order details to get real-time updates
            <br />
            on your shipment.
          </p>
        </div>

        <div className="track-hero-art" aria-hidden="true">
          <div className="track-orbit"></div>

          <div className="track-package">
            <div className="package-ribbon"></div>
            <div className="package-logo">
              <span>//</span> AUTOGADGETE.
            </div>
            <div className="package-label">AG • DELIVERY</div>
          </div>

          <div className="track-location-pin">
            <MapPin size={34} fill="currentColor" />
          </div>
        </div>
      </section>

      {/* TRACKING FORM */}
      <section className="track-search-card">
        <div className="track-tabs">
          <button
            type="button"
            className={trackType === "order" ? "active" : ""}
            onClick={() => {
              setTrackType("order");
              setError("");
            }}
          >
            <Package size={23} />
            Track by Order ID
          </button>

          <button
            type="button"
            className={trackType === "awb" ? "active" : ""}
            onClick={() => {
              setTrackType("awb");
              setError("");
            }}
          >
            <Truck size={23} />
            Track by AWB / Courier ID
          </button>
        </div>

        <form className="track-form" onSubmit={handleTrack}>
          <div className="track-input-wrap">
            <Box size={23} />

            <input
              type="text"
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              aria-label={trackType === "order" ? "Order ID" : "AWB / Courier ID"}
              placeholder={
                trackType === "order" ? "Enter your Order ID (e.g. AGT-7K3M9QX2)" : "Enter your AWB / Courier ID"
              }
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "TRACKING..." : "TRACK ORDER"}
            <ArrowUpRight size={22} />
          </button>
        </form>

        {error && <p className="track-error">{error}</p>}
        {!error && !order && (
          <p className="track-hint">
            Your Order ID is in your order confirmation email and on the thank-you page (it starts with AGT-).
          </p>
        )}
      </section>

      {/* ORDER RESULT */}
      {order && (
        <section className="track-result">
          <div className="track-result-header">
            <div>
              <div className="track-order-id">
                Order ID: {order.orderNumber}
                <button type="button" onClick={copyOrderId} title="Copy Order ID" aria-label="Copy Order ID">
                  {copied ? <Check size={17} /> : <Copy size={17} />}
                </button>
              </div>

              <p>
                Placed on: {formatDate(order.placedAt, true)} · Ship to {order.shipTo}
              </p>
            </div>

            <div className={`track-status ${cancelled ? "is-cancelled" : ""}`}>
              {cancelled ? <XCircle size={19} /> : <Truck size={19} />}
              {order.statusLabel}
            </div>
          </div>

          {/* TIMELINE */}
          {cancelled ? (
            <p className="track-cancelled">
              This order was cancelled.
              {order.timeline[0]?.message ? ` ${order.timeline[0].message}` : ""}
            </p>
          ) : (
            <div className="track-timeline" style={{ "--track-steps": steps.length }}>
              {steps.map((step) => {
                const Icon = step.completed ? step.icon : Clock3;
                return (
                  <div
                    className={`track-step ${step.completed ? "completed" : ""} ${step.current ? "current" : ""}`}
                    key={step.status}
                  >
                    <div className="track-step-icon">
                      <Icon size={20} />
                    </div>
                    <h4>{step.title}</h4>
                    <p>{step.date}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* COURIER */}
          {order.tracking.awb && (
            <div className="track-courier">
              <Truck size={20} />
              <span>
                {order.tracking.courier || "Courier"} · AWB <strong>{order.tracking.awb}</strong>
                {order.tracking.status && <small> · {order.tracking.status}</small>}
              </span>
              {order.tracking.trackingUrl && (
                <a href={order.tracking.trackingUrl} target="_blank" rel="noreferrer">
                  Track on courier site <ArrowUpRight size={16} />
                </a>
              )}
            </div>
          )}

          {/* COURIER SCANS (from Shipway) */}
          {order.courierEvents?.length > 0 && (
            <ol className="track-scans">
              {order.courierEvents.slice(0, 6).map((event, index) => (
                <li key={index}>
                  <strong>{event.message}</strong>
                  <span>
                    {event.date}
                    {event.location ? ` · ${event.location}` : ""}
                  </span>
                </li>
              ))}
            </ol>
          )}

          {/* PRODUCTS */}
          {order.items.map((item, index) => (
            <div className="track-product" key={`${item.slug}-${index}`}>
              <div className="track-product-image">
                {item.image ? <img src={assetUrl(item.image)} alt={item.name} loading="lazy" /> : <Package size={34} />}
              </div>

              <div className="track-product-info">
                <h3>{item.name}</h3>
                <p>
                  {item.color && (
                    <>
                      {item.color}
                      <span>|</span>
                    </>
                  )}
                  Qty: {item.quantity}
                  <span>|</span>
                  {rupees(item.price * item.quantity)}
                </p>
              </div>

              {item.slug && (
                <Link className="track-details-btn" to={`/product/${item.slug}`}>
                  View Product
                  <ArrowUpRight size={19} />
                </Link>
              )}
            </div>
          ))}

          <div className="track-total">
            <span>
              {itemCount} item{itemCount === 1 ? "" : "s"} · {order.payment.label}
              {order.payment.dueOnDelivery > 0 && ` · ${rupees(order.payment.dueOnDelivery)} to pay on delivery`}
            </span>
            <strong>Total {rupees(order.total)}</strong>
          </div>
        </section>
      )}

      {/* BOTTOM SUPPORT */}
      <section className="track-support">
        <div className="support-icon">
          <ShoppingBag size={25} />
        </div>

        <div>
          <h3>Need help with your order?</h3>
          <p>Our team is here to help you with your delivery.</p>
        </div>

        {helpLink && (
          <a href={helpLink} target="_blank" rel="noreferrer">
            CONTACT US <ArrowUpRight size={18} />
          </a>
        )}
      </section>
    </main>
  );
}

export default TrackOrder;
