

import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import QRCode from "qrcode";
import { ExternalLink, LoaderCircle, ShieldCheck, Smartphone } from "lucide-react";
import { api } from "../../api/client";
import { useCart } from "../../context/CartContext";
import { rupees } from "../../utils/format";
import { openRazorpay } from "../../utils/razorpayCheckout";
import "../../Style/Shop.css";

const POLL_MS = 3000;

// Two ways to pay, chosen on the server (RAZORPAY_FLOW):
// - Pop-up (default): Razorpay's payment window opens on this page straight away,
//   with the customer's details already filled in. If it is closed, the Pay
//   button opens it again.
// - Payment link: a QR code and a Pay button that opens Razorpay's own page.
//   Phones skip this screen: the shopper goes straight to Razorpay to pick a UPI
//   app, and Razorpay sends them back to the order result page afterwards.
const PHONE_QUERY = "(max-width: 600px)";
const isPhone = () => typeof window !== "undefined" && Boolean(window.matchMedia?.(PHONE_QUERY).matches);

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
  const [qr, setQr] = useState({ url: "", image: "" });
  const [phone] = useState(isPhone);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState(false);

  const stopped = useRef(false);
  const countdown = useCountdown(info?.expiresAt);

  // Pop-up payment window: idle → open → closed (not paid) or confirming (paid).
  const [windowState, setWindowState] = useState("idle");
  const rzp = useRef(null);
  const popup = info?.checkout || null;

  // Check payment status every 3 seconds.
  useEffect(() => {
    stopped.current = false;

    let timer;

    const check = async () => {
      try {
        const status = await api(`/orders/${orderId}/status`);

        if (stopped.current) return;

        setInfo((current) => ({
          ...current,
          ...status,
          paymentUrl: status.paymentUrl || current?.paymentUrl,
        }));

        if (status.placed) {
          clear();
          return navigate(`/order-success?order=${orderId}`, {
            replace: true,
          });
        }

        if (status.status === "expired") {
          return navigate(`/order-failed?order=${orderId}`, {
            replace: true,
          });
        }

        setError("");
      } catch (err) {
        if (err.status === 404) {
          return setError("We couldn't find this order.");
        }

        setError(err.message);
      }

      if (!stopped.current) {
        timer = setTimeout(check, POLL_MS);
      }
    };

    check();

    return () => {
      stopped.current = true;
      clearTimeout(timer);
    };
  }, [orderId, navigate, clear]);

  // Opens Razorpay's payment window (pop-up flow).
  const openWindow = async () => {
    if (!popup || windowState === "open" || windowState === "confirming") return;
    setWindowState("open");
    setError("");
    const secondsLeft = info?.expiresAt ? (new Date(info.expiresAt).getTime() - Date.now()) / 1000 : 0;
    try {
      rzp.current = await openRazorpay(popup, {
        secondsLeft,
        image: `${window.location.origin}/apple-touch-icon.png`,
        onClose: () => setWindowState((state) => (state === "confirming" ? state : "closed")),
        onPaid: async (response) => {
          setWindowState("confirming");
          try {
            const result = await api("/payments/verify", { method: "POST", body: response });
            if (result.placed) {
              stopped.current = true;
              clear();
              navigate(`/order-success?order=${orderId}`, { replace: true });
            }
          } catch {
            // The status check below keeps looking for the payment.
          }
        },
      });
    } catch (err) {
      setWindowState("closed");
      setError(err.message);
    }
  };

  // Open the payment window as soon as the order is ready (once per visit to this page).
  const autoOpenedWindow = useRef(false);
  useEffect(() => {
    if (!popup?.orderId || autoOpenedWindow.current) return;
    autoOpenedWindow.current = true;
    openWindow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popup?.orderId]);

  // Leaving the page (e.g. paid and moved on): close the window if it is still up.
  useEffect(() => () => rzp.current?.close?.(), []);

  // Generate QR code for desktop (phones go to Razorpay instead).
  useEffect(() => {
    const url = info?.paymentUrl;
    if (!url || phone) return undefined;

    let cancelled = false;

    QRCode.toDataURL(url, {
      width: 280,
      margin: 1,
      color: {
        dark: "#050505",
        light: "#ffffff",
      },
    })
      .then((image) => {
        if (!cancelled) setQr({ url, image });
      })
      .catch(() => {
        if (!cancelled) setQr({ url, image: "" });
      });

    return () => {
      cancelled = true;
    };
  }, [info?.paymentUrl, phone]);

  const qrImage = qr.url === info?.paymentUrl ? qr.image : "";

  // Phones: open Razorpay right away, once per order, so the back button
  // returns to this page (with its Pay button) instead of looping.
  const autoOpened = useRef(false);
  useEffect(() => {
    const url = location.state?.paymentUrl;
    if (!phone || !url || autoOpened.current) return;
    const key = `ag_pay_opened_${orderId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      return; // no storage: keep the Pay button rather than risk a loop
    }
    autoOpened.current = true;
    window.location.assign(url);
  }, [phone, location.state, orderId]);

  // Change order details or payment method.
  const changeDetails = async () => {
    setLeaving(true);
    stopped.current = true;

    try {
      const status = await api(
        `/orders/${orderId}/cancel-payment`,
        { method: "POST" }
      );

      if (status.placed) {
        clear();

        return navigate(`/order-success?order=${orderId}`, {
          replace: true,
        });
      }
    } catch {
      // Continue to checkout.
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

        {/* ORDER NUMBER */}
        <span className="sf-kicker">
          ORDER {info?.orderNumber || ""}
        </span>

        {/* PAYMENT AMOUNT */}
        <h1 className="sf-title">
          Pay {info ? rupees(info.payNow) : "…"}
        </h1>

        {isCod && info.payOnDelivery > 0 && (
          <p className="sf-muted">
            Confirms your Cash on Delivery order.
            Pay the remaining {rupees(info.payOnDelivery)}
            {" "}in cash on delivery.
          </p>
        )}

        {popup ? (
          <div className="sf-pay-popup">
            {windowState === "confirming" ? (
              <p className="sf-pay-confirming" role="status">
                <LoaderCircle size={20} className="sf-spin" />
                Payment received. Confirming your order…
              </p>
            ) : (
              <>
                {windowState === "closed" && (
                  <p className="sf-pay-retry" role="status">
                    Payment not finished yet. Tap the button below to pay.
                  </p>
                )}

                {/* Opens Razorpay's payment window (again) */}
                <button
                  type="button"
                  className="sf-btn sf-btn-block sf-pay-now"
                  onClick={openWindow}
                  disabled={windowState === "open"}
                >
                  {windowState === "open" ? "Payment window open…" : `Pay ${rupees(info.payNow)} now`}
                </button>

                <p className="sf-pay-apps">
                  <Smartphone size={16} />
                  Google Pay · PhonePe · Paytm · any UPI app
                </p>
              </>
            )}

            <p className="sf-pay-secure">
              <ShieldCheck size={15} />
              Secure payment by Razorpay
            </p>
          </div>
        ) : info?.paymentUrl ? (
          <>

            {/* QR CODE - DESKTOP ONLY */}
            <div className="sf-qr-section">

              <div className="sf-qr">
                {qrImage ? (
                  <img
                    src={qrImage}
                    alt="Scan to pay with any UPI app"
                    loading="lazy"
                    width="240"
                    height="240"
                  />
                ) : (
                  <LoaderCircle className="sf-spin" />
                )}
              </div>

              <p className="sf-muted sf-center">
                Scan with Google Pay, PhonePe, Paytm or any UPI app
              </p>

            </div>

            {/* PAY NOW BUTTON - DESKTOP AND MOBILE */}
            <a
              className="sf-btn sf-btn-block"
              href={info.paymentUrl}
              target={phone ? undefined : "_blank"}
              rel="noopener noreferrer"
            >
              Pay now
              {!phone && <ExternalLink size={16} />}
            </a>

          </>
        ) : (
          <div className="sf-qr sf-qr-loading">
            <LoaderCircle className="sf-spin" />
          </div>
        )}

        {/* PAYMENT COUNTDOWN */}
        <p className="sf-waiting">
          <LoaderCircle size={15} className="sf-spin" />

          Waiting for payment
          {countdown && ` · ${countdown} left`}
        </p>

        {/* ERROR */}
        {error && (
          <p className="sf-alert">
            {error}
          </p>
        )}

        {/* CHANGE PAYMENT METHOD */}
        <button
          type="button"
          className="sf-link-inline sf-center"
          onClick={changeDetails}
          disabled={leaving}
        >
          {leaving
            ? "Please wait..."
            : "Change details or payment method"}
        </button>

      </div>
    </div>
  );
}
