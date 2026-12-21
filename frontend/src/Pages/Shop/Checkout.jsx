import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Banknote, Lock, Smartphone } from "lucide-react";
import { api } from "../../api/client";
import { useCart } from "../../context/CartContext";
import { randomKey, rupees } from "../../utils/format";
import { trackInitiateCheckout } from "../../utils/metaPixel";
import { CouponBox, Summary } from "./Cart";
import useQuote from "./useQuote";
import { BUSINESS } from "../../data/business";
import { stateForPin } from "../../utils/pinState";
import { getPayChoice, setPayChoice } from "../../utils/payChoice";
import { loadRazorpay } from "../../utils/razorpayCheckout";
import "../../Style/Shop.css";

const SAVED_KEY = "ag_checkout_details";

const loadSaved = () => {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY) || "null");
  } catch {
    return null;
  }
};

const EMPTY = { firstName: "", lastName: "", email: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" };

export default function Checkout() {
  const navigate = useNavigate();
  const { items, clear, couponCode } = useCart();
  const { quote, error: quoteError, loading } = useQuote();
  const [config, setConfig] = useState(null);
  const [form, setForm] = useState(() => ({ ...EMPTY, ...(loadSaved() || {}) }));
  // Starts with the card picked on the product page (UPI or Cash on Delivery), if any.
  const [chosenMethod, chooseMethod] = useState(getPayChoice);
  const setMethod = (value) => {
    chooseMethod(value);
    setPayChoice(value);
  };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const autoState = useRef("");
  // Same key for retries of this checkout, so a double click can't create two orders.
  const checkoutKey = useMemo(() => randomKey(), []);

  useEffect(() => {
    api("/payments/config").then(setConfig).catch(() => setConfig(null));
    // Get Razorpay's payment window ready now, so it opens at once after "Pay".
    loadRazorpay().catch(() => {});
  }, []);

  // Abandoned cart: once a valid mobile number is typed, save the cart so the
  // store can follow up if the shopper leaves without ordering.
  const captureTimer = useRef(null);
  const lastCapture = useRef("");
  const mobile = form.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  useEffect(() => {
    if (busy || !items.length || !/^[6-9]\d{9}$/.test(mobile)) return undefined;
    const body = {
      items,
      couponCode,
      customer: { firstName: form.firstName, lastName: form.lastName, email: form.email, phone: mobile },
      shippingAddress: { city: form.city, state: form.state, pincode: form.pincode },
    };
    const signature = JSON.stringify(body);
    if (signature === lastCapture.current) return undefined;
    captureTimer.current = setTimeout(() => {
      lastCapture.current = signature;
      api("/carts/abandoned", { method: "POST", body }).catch(() => {});
    }, 1500);
    return () => clearTimeout(captureTimer.current);
  }, [busy, items, couponCode, mobile, form.firstName, form.lastName, form.email, form.city, form.state, form.pincode]);

  // Until the shopper picks one, default to the first available method (online first).
  const method =
    (quote?.options[chosenMethod]?.enabled && chosenMethod) ||
    (quote?.options.upi.enabled ? "upi" : quote?.options.cod.enabled ? "cod" : "");

  // Meta Pixel: InitiateCheckout once, when the prices are known.
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || !quote || !items.length) return;
    checkoutTracked.current = true;
    trackInitiateCheckout(items, quote.options.upi?.total || quote.options.cod?.total || 0);
  }, [quote, items]);

  if (!items.length) {
    return (
      <div className="sf-page sf-empty">
        <h1 className="sf-title">Your cart is empty.</h1>
        <Link to="/shop" className="sf-btn">
          Start shopping
        </Link>
      </div>
    );
  }

  const set = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  // Typing the PIN fills in the State, unless the shopper already picked a different one.
  const setPincode = (event) => {
    const pincode = event.target.value.replace(/\D/g, "").slice(0, 6);
    const guess = stateForPin(pincode);
    const keepState = form.state && form.state !== autoState.current;
    if (guess && !keepState) autoState.current = guess;
    setForm({ ...form, pincode, state: guess && !keepState ? guess : form.state });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!method) return setError("Please choose a payment method.");
    clearTimeout(captureTimer.current);
    setBusy(true);
    setError("");
    try {
      try {
        const { email, phone, firstName, lastName, line1, line2, city, state, pincode } = form;
        localStorage.setItem(SAVED_KEY, JSON.stringify({ email, phone, firstName, lastName, line1, line2, city, state, pincode }));
      } catch {
        /* private mode */
      }

      const order = await api("/orders/checkout", {
        method: "POST",
        body: {
          items,
          paymentMethod: method,
          expectedTotal: quote.options[method].total,
          couponCode: quote.coupon?.valid ? quote.coupon.code : undefined,
          checkoutKey,
          tracking: metaTracking(),
          customer: { firstName: form.firstName, lastName: form.lastName, email: form.email, phone: form.phone },
          shippingAddress: { line1: form.line1, line2: form.line2, city: form.city, state: form.state, pincode: form.pincode },
        },
      });

      if (order.checkout || order.paymentUrl) {
        navigate(`/pay/${order.orderId}`, { state: order });
      } else {
        clear();
        navigate(`/order-success?order=${order.orderId}`);
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const upi = quote?.options.upi;
  const cod = quote?.options.cod;

  return (
    <div className="sf-page">
      <header className="sf-page-head">
        <span className="sf-kicker">CHECKOUT</span>
        <h1 className="sf-title">Delivery & payment</h1>
      </header>

      <form className="sf-cart" onSubmit={submit}>
        <div className="sf-form sf-checkout-form">
          <fieldset>
            <legend>Contact</legend>
            <label>
              Mobile number
              <input required type="tel" inputMode="numeric" autoComplete="tel" placeholder="10-digit mobile" value={form.phone} onChange={set("phone")} />
            </label>
            <div className="sf-row sf-row-pair">
              <label>
                First name
                <input required autoComplete="given-name" value={form.firstName} onChange={set("firstName")} />
              </label>
              <label>
                Last name
                <input required autoComplete="family-name" value={form.lastName} onChange={set("lastName")} />
              </label>
            </div>
            <label>
              Email
              <input required type="email" autoComplete="email" placeholder="For your order updates" value={form.email} onChange={set("email")} />
            </label>
          </fieldset>

          <fieldset>
            <legend>Delivery address</legend>
            <div className="sf-row sf-row-pair">
              <label>
                PIN code
                <input required inputMode="numeric" maxLength={6} pattern="[0-9]{6}" title="6-digit PIN code" autoComplete="postal-code" value={form.pincode} onChange={setPincode} />
              </label>
              <label>
                State
                <select required autoComplete="address-level1" value={form.state} onChange={set("state")}>
                  <option value="">Select</option>
                  {(config?.states || []).map((state) => (
                    <option key={state}>{state}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              House / flat, street
              <input required autoComplete="address-line1" value={form.line1} onChange={set("line1")} />
            </label>
            <label>
              Area, landmark (optional)
              <input autoComplete="address-line2" value={form.line2} onChange={set("line2")} />
            </label>
            <label>
              City / town
              <input required autoComplete="address-level2" value={form.city} onChange={set("city")} />
            </label>
          </fieldset>

          <fieldset>
            <legend>Payment</legend>
            {quote ? (
              <div className="sf-methods">
                {upi.enabled && (
                  <label className={`sf-method ${method === "upi" ? "active" : ""}`}>
                    <input type="radio" name="method" value="upi" checked={method === "upi"} onChange={() => setMethod("upi")} />
                    <Smartphone size={22} />
                    <span>
                      {cod.enabled && <span className="sf-method-kicker">Recommended</span>}
                      <strong>
                        Pay by UPI — {rupees(upi.total)}
                        {upi.discount > 0 && <em className="sf-method-tag">{upi.discountPercent}% OFF · save {rupees(upi.discount)}</em>}
                      </strong>
                      <small>
                        Google Pay, PhonePe, Paytm or any UPI app · delivery in {upi.delivery.minDays}–{upi.delivery.maxDays} days
                      </small>
                    </span>
                  </label>
                )}
                {cod.enabled && (
                  <label className={`sf-method ${method === "cod" ? "active" : ""}`}>
                    <input type="radio" name="method" value="cod" checked={method === "cod"} onChange={() => setMethod("cod")} />
                    <Banknote size={22} />
                    <span>
                      <strong>Cash on Delivery — {rupees(cod.total)}</strong>
                      <small>
                        {cod.advance > 0
                          ? `Pay ${rupees(cod.advance)} now to confirm, ${rupees(cod.payOnDelivery)} in cash on delivery`
                          : "Pay in cash when it arrives"}
                        {cod.discountPercent > 0 && ` · ${cod.discountPercent}% off`} · delivery in {cod.delivery.minDays}–{cod.delivery.maxDays} days
                      </small>
                      {upi.enabled && cod.total > upi.total && (
                        <small className="sf-method-cost">
                          {rupees(cod.total - upi.total)} more than UPI
                          {cod.delivery.maxDays > upi.delivery.maxDays && " · slower delivery"}
                        </small>
                      )}
                    </span>
                  </label>
                )}
                {!upi.enabled && !cod.enabled && <p className="sf-alert">Payments are not available right now.</p>}
              </div>
            ) : (
              <div className="sf-skeleton" style={{ height: 80 }} />
            )}
          </fieldset>
        </div>

        <aside className="sf-panel sf-sticky">
          <h3>Order summary</h3>
          {quote && (
            <ul className="sf-mini-lines">
              {quote.items.map((line) => (
                <li key={line.key || line.productId}>
                  <span>
                    {line.name}
                    {line.color && ` · ${line.color}`} × {line.quantity}
                  </span>
                  <span>{rupees(line.lineTotal)}</span>
                </li>
              ))}
            </ul>
          )}
          {quote && <CouponBox quote={quote} />}
          {quote?.coupon?.valid && method && !quote.options[method].couponApplies && (
            <p className="sf-alert">
              Coupon {quote.coupon.code} only works with {quote.coupon.paymentMethod === "upi" ? "UPI / online payment" : "Cash on Delivery"}.
              Switch the payment method above or remove the coupon.
            </p>
          )}
          {quote && <Summary quote={quote} method={method} />}
          {(error || quoteError) && <p className="sf-alert">{error || quoteError}</p>}
          <button
            className="sf-btn sf-btn-block"
            disabled={busy || loading || !quote || !method || Boolean(quote?.coupon?.valid && !quote.options[method]?.couponApplies)}
          >
            {busy
              ? "Please wait…"
              : method === "upi"
                ? `Pay ${rupees(upi.payNow)}`
                : method === "cod" && cod.advance > 0
                  ? `Pay ${rupees(cod.payNow)} & place order`
                  : "Place order"}
          </button>
          {method === "upi" && <p className="sf-pay-note">Next: pick Google Pay, PhonePe or any UPI app.</p>}
          <p className="sf-pay-trust">
            <Lock size={14} />
            {method === "cod" && !cod?.advance ? "Pay in cash when it arrives" : "Secure payment by Razorpay"} ·{" "}
            {BUSINESS.returnDays}-day returns · {BUSINESS.warrantyMonths}-month warranty
          </p>
          <Link to="/cart" className="sf-link-inline sf-center">
            Back to cart
          </Link>
        </aside>
      </form>
    </div>
  );
}

// Meta's browser cookies (set by the pixel), so the server can match the order
// to the ad click when it reports the Purchase (Conversions API).
function metaTracking() {
  const cookie = (name) =>
    typeof document === "undefined"
      ? ""
      : decodeURIComponent(
          (document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`)) || [])[1] || "",
        );
  return {
    fbp: cookie("_fbp"),
    fbc: cookie("_fbc"),
    pageUrl: typeof window !== "undefined" ? window.location.href.split("#")[0] : "",
  };
}
