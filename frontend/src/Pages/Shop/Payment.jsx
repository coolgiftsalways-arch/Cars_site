// The payment screen: a QR code (scan with any UPI app) and a "Pay now"
// button for the Razorpay payment link. It checks every few seconds whether
// the payment has come through.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import QRCode from "qrcode";
import { ExternalLink, LoaderCircle } from "lucide-react";
import { api } from "../../api/client";
import { useCart } from "../../context/CartContext";
import { rupees } from "../../utils/format";
import "../../Style/Shop.css";

const POLL_MS = 3000;

function useCountdown(expiresAt) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!expiresAt) return "";
  const left = Math.max(0, new Date(expiresAt).getTime() - now);
  const minutes = Math.floor(left / 60000);
  const seconds = Math.floor((left % 60000) / 1000);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default function Payment() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { clear } = useCart();
  const [info, setInfo] = useState(location.state || null);
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState(false);
  const stopped = useRef(false);
  const countdown = useCountdown(info?.expiresAt);

  // Poll the order status until it is paid or the window closes.
  useEffect(() => {
    stopped.current = false;
    let timer;
    const check = async () => {
      try {
        const status = await api(`/orders/${orderId}/status`);
        if (stopped.current) return;
        setInfo((current) => ({ ...current, ...status, paymentUrl: status.paymentUrl || current?.paymentUrl }));
        if (status.placed) {
          clear();
          return navigate(`/order-success?order=${orderId}`, { replace: true });
        }
        if (status.status === "expired") return navigate(`/order-failed?order=${orderId}`, { replace: true });
        setError("");
      } catch (err) {
        if (err.status === 404) return setError("We couldn't find this order.");
        setError(err.message);
      }
      timer = setTimeout(check, POLL_MS);
    };
    check();
    return () => {
      stopped.current = true;
      clearTimeout(timer);
    };
  }, [orderId, navigate, clear]);

  useEffect(() => {
    if (!info?.paymentUrl) return;
    QRCode.toDataURL(info.paymentUrl, { width: 280, margin: 1, color: { dark: "#050505", light: "#ffffff" } })
      .then(setQr)
      .catch(() => setQr(""));
  }, [info?.paymentUrl]);

  const changeDetails = async () => {
    setLeaving(true);
    stopped.current = true;
    try {
      const status = await api(`/orders/${orderId}/cancel-payment`, { method: "POST" });
      if (status.placed) {
        clear();
        return navigate(`/order-success?order=${orderId}`, { replace: true });
      }
    } catch {
      /* go back anyway */
    }
    navigate("/checkout", { replace: true });
  };

  if (error && !info) {
    return (
      <div className="sf-page sf-empty">
        <h1 className="sf-title">{error}</h1>
        <Link to="/cart" className="sf-btn">
          Back to cart
        </Link>
      </div>
    );
  }

  const isCod = info?.paymentMethod === "cod";

  return (
    <div className="sf-page sf-pay">
      <div className="sf-panel sf-pay-card">
        <span className="sf-kicker">ORDER {info?.orderNumber || ""}</span>
        <h1 className="sf-title">Pay {info ? rupees(info.payNow) : "…"}</h1>
        {isCod && info.payOnDelivery > 0 && (
          <p className="sf-muted">Confirms your Cash on Delivery order. Pay the remaining {rupees(info.payOnDelivery)} in cash on delivery.</p>
        )}

        {info?.paymentUrl ? (
          <>
            <div className="sf-qr">{qr ? <img src={qr} alt="Scan to pay with any UPI app" width="240" height="240" /> : <LoaderCircle className="sf-spin" />}</div>
            <p className="sf-muted sf-center">Scan with Google Pay, PhonePe, Paytm or any UPI app</p>
            <a className="sf-btn sf-btn-block" href={info.paymentUrl}>
              Pay now <ExternalLink size={16} />
            </a>
          </>
        ) : (
          <div className="sf-qr">
            <LoaderCircle className="sf-spin" />
          </div>
        )}

        <p className="sf-waiting">
          <LoaderCircle size={15} className="sf-spin" /> Waiting for payment{countdown && ` · ${countdown} left`}
        </p>
        {error && <p className="sf-alert">{error}</p>}

        <button type="button" className="sf-link-inline sf-center" onClick={changeDetails} disabled={leaving}>
          Change details or payment method
        </button>
      </div>
    </div>
  );
}
