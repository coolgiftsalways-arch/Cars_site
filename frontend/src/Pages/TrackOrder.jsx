import { useState } from "react";
import {
  Package,
  Truck,
  Search,
  ShoppingBag,
  ArrowUpRight,
  Check,
  Copy,
  MapPin,
  Box,
  Clock3,
} from "lucide-react";
import "../Style/TrackOrder.css";

const demoOrder = {
  orderId: "AG12876",
  date: "02 Dec 2026",
  status: "In Transit",
  product: "Angry Eyes Dual Color LED Tail Light",
  image: "/Products/angry-eyes.png",
  quantity: 1,
  price: "₹1,299",
  steps: [
    {
      title: "Order Placed",
      date: "02 Dec, 11:24 AM",
      completed: true,
      icon: <Check size={22} />,
    },
    {
      title: "Packed",
      date: "02 Dec, 02:10 PM",
      completed: true,
      icon: <Check size={22} />,
    },
    {
      title: "In Transit",
      date: "03 Dec, 08:45 AM",
      completed: true,
      icon: <Truck size={22} />,
    },
    {
      title: "Out for Delivery",
      date: "ETA: 04 Dec",
      completed: false,
      icon: <Package size={22} />,
    },
  ],
};

function TrackOrder() {
  const [trackType, setTrackType] = useState("order");
  const [trackingId, setTrackingId] = useState("");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e) => {
    e.preventDefault();

    if (!trackingId.trim()) {
      setError("Please enter your tracking details.");
      return;
    }

    setError("");
    setLoading(true);
    setOrder(null);

    try {
      // Replace this URL with your actual backend tracking API.
      const response = await fetch(
        `/api/orders/track?${trackType === "order" ? "orderId" : "awb"}=${encodeURIComponent(trackingId.trim())}`,
      );

      if (!response.ok) {
        throw new Error("Order not found. Please check your details.");
      }

      const data = await response.json();

      // Your API should return an order object matching the demoOrder structure.
      setOrder(data.order || data);
    } catch (err) {
      setError(err.message || "Unable to track your order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const copyOrderId = async () => {
    if (!order?.orderId) return;

    try {
      await navigator.clipboard.writeText(order.orderId);
    } catch {
      setError("Unable to copy the Order ID.");
    }
  };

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

        <div className="track-hero-art">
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
              placeholder={
                trackType === "order"
                  ? "Enter your Order ID (e.g. AG12345)"
                  : "Enter your AWB / Courier ID"
              }
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "TRACKING..." : "TRACK ORDER"}
            <ArrowUpRight size={22} />
          </button>
        </form>

        {error && <p className="track-error">{error}</p>}
      </section>

      {/* ORDER RESULT */}
      {order && (
        <section className="track-result">
          <div className="track-result-header">
            <div>
              <div className="track-order-id">
                Order ID: {order.orderId || trackingId}
                <button onClick={copyOrderId} title="Copy Order ID">
                  <Copy size={17} />
                </button>
              </div>

              <p>Placed on: {order.date || "Order date unavailable"}</p>
            </div>

            <div className="track-status">
              <Truck size={19} />
              {order.status || "Processing"}
            </div>
          </div>

          {/* TIMELINE */}
          <div className="track-timeline">
            {(order.steps || []).map((step, index) => (
              <div
                className={`track-step ${step.completed ? "completed" : ""}`}
                key={index}
              >
                <div className="track-step-icon">
                  {step.icon || <Clock3 size={20} />}
                </div>

                <h4>{step.title}</h4>
                <p>{step.date}</p>
              </div>
            ))}
          </div>

          {/* PRODUCT */}
          <div className="track-product">
            <div className="track-product-image">
              <img
                src={order.image || "/Products/placeholder.png"}
                alt={order.product || "Ordered product"}
              />
            </div>

            <div className="track-product-info">
              <h3>{order.product}</h3>
              <p>
                Qty: {order.quantity || 1}
                <span>|</span>
                {order.price || ""}
              </p>
            </div>

            <button
              className="track-details-btn"
              onClick={() => {
                window.location.href = `/account/orders/${encodeURIComponent(
                  order.orderId,
                )}`;
              }}
            >
              View Order Details
              <ArrowUpRight size={19} />
            </button>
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

        <a href="/contact">
          CONTACT US <ArrowUpRight size={18} />
        </a>
      </section>
    </main>
  );
}

export default TrackOrder;
