import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CircleCheck, CircleX } from "lucide-react";
import { api } from "../../api/client";
import { useCart } from "../../context/CartContext";
import { formatDate, rupees } from "../../utils/format";
import { OrderDetails } from "./TrackOrder";
import { trackPurchase } from "../../utils/metaPixel";
import "../../Style/Shop.css";

export default function OrderResult({ success = false }) {
  const [params] = useSearchParams();
  const token = params.get("order") || "";
  const { clear } = useCart();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    api(`/orders/${token}`)
      .then((data) => {
        setOrder(data);
        if (data.placed) clear(); // e.g. returning from Razorpay
      })
      .catch((err) => setError(err.message));
  }, [token, clear]);

  // Meta Pixel: Purchase once the order is really placed (the server reports it too).
  useEffect(() => {
    if (order?.placed) trackPurchase(order);
  }, [order]);

  // Razorpay may say "failed" while the money still arrives a moment later.
  const placed = order?.placed;
  const ok = success || placed;

  return (
    <div className="sf-page sf-result">
      <div className="sf-panel sf-result-card">
        {ok ? <CircleCheck size={52} className="sf-ok-icon" /> : <CircleX size={52} className="sf-bad-icon" />}
        <h1 className="sf-title">{ok ? "Order confirmed!" : "Payment not completed"}</h1>
        {ok && order && (
          <p className="sf-lead">
            Thanks {order.customer.firstName}! Your order <strong>{order.orderNumber}</strong> is placed
            {order.customer.email && ` — a confirmation is on its way to ${order.customer.email}`}.
          </p>
        )}
        {!ok && <p className="sf-lead">No money was taken, or it will be refunded automatically. Your cart is still saved.</p>}
        {order?.estimatedDelivery && ok && (
          <p className="sf-muted">
            Expected delivery {formatDate(order.estimatedDelivery.from)} – {formatDate(order.estimatedDelivery.to)}
          </p>
        )}
        {ok && order?.payment.dueOnDelivery > 0 && <p className="sf-ok">Pay {rupees(order.payment.dueOnDelivery)} in cash on delivery.</p>}
        {error && <p className="sf-alert">{error}</p>}
        <div className="sf-actions sf-center-row">
          {ok ? (
            <>
              <Link to={`/track-order?order=${order?.orderNumber || ""}`} className="sf-btn sf-btn-ghost">
                Track order
              </Link>
              <Link to="/shop" className="sf-btn">
                Continue shopping
              </Link>
            </>
          ) : (
            <>
              <Link to="/cart" className="sf-btn sf-btn-ghost">
                View cart
              </Link>
              <Link to="/checkout" className="sf-btn">
                Try again
              </Link>
            </>
          )}
        </div>
      </div>
      {ok && order && <OrderDetails order={order} />}
    </div>
  );
}
