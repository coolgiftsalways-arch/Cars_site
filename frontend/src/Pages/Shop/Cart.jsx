import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";
import { api } from "../../api/client";
import { ProductImage } from "../../components/ProductCard";
import { useCart } from "../../context/CartContext";
import { rupees } from "../../utils/format";
import useQuote from "./useQuote";
import "../../Style/Shop.css";

// Coupon field for the cart / checkout summary.
export function CouponBox({ quote }) {
  const { couponCode, setCouponCode } = useCart();
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const coupon = quote?.coupon;

  if (couponCode) {
    return (
      <div className={`sf-coupon ${coupon && !coupon.valid ? "is-bad" : "is-on"}`}>
        <div>
          <strong>{couponCode}</strong>
          <small>
            {!coupon
              ? "Checking…"
              : !coupon.valid
                ? coupon.error
                : coupon.paymentMethod === "upi"
                  ? "Applied · works when you pay by UPI"
                  : coupon.paymentMethod === "cod"
                    ? "Applied · works with Cash on Delivery"
                    : coupon.description || "Applied"}
          </small>
        </div>
        <button type="button" className="sf-link-inline" onClick={() => setCouponCode("")}>
          Remove
        </button>
      </div>
    );
  }
  // Collapsed by default: an empty coupon box sends shoppers off to hunt for codes.
  if (!open) {
    return (
      <button type="button" className="sf-link-inline sf-coupon-toggle" onClick={() => setOpen(true)}>
        Have a coupon code?
      </button>
    );
  }
  return (
    <div className="sf-coupon-form">
      <input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value.toUpperCase())}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            setCouponCode(draft);
          }
        }}
        placeholder="Coupon code"
        aria-label="Coupon code"
        maxLength={20}
      />
      <button type="button" className="sf-btn sf-btn-ghost" disabled={!draft.trim()} onClick={() => setCouponCode(draft)}>
        Apply
      </button>
    </div>
  );
}

export function Summary({ quote, method }) {
  const option = method ? quote.options[method] : null;
  return (
    <dl className="sf-summary">
      <div>
        <dt>Subtotal ({quote.itemCount} item{quote.itemCount === 1 ? "" : "s"})</dt>
        <dd>{rupees(quote.subtotal)}</dd>
      </div>
      {(option || quote.options.upi).couponDiscount > 0 && (
        <div className="sf-summary-good">
          <dt>Coupon {quote.coupon?.code}</dt>
          <dd>− {rupees((option || quote.options.upi).couponDiscount)}</dd>
        </div>
      )}
      {option?.discount > 0 && (
        <div className="sf-summary-good">
          <dt>{method === "upi" ? "UPI" : "COD"} discount ({option.discountPercent}%)</dt>
          <dd>− {rupees(option.discount)}</dd>
        </div>
      )}
      <div>
        <dt>Shipping</dt>
        <dd>{(option || quote.options.cod).shippingFee ? rupees((option || quote.options.cod).shippingFee) : "Free"}</dd>
      </div>
      <div className="sf-summary-total">
        <dt>Total</dt>
        <dd>{rupees(option ? option.total : quote.subtotal - quote.options.upi.couponDiscount + quote.options.cod.shippingFee)}</dd>
      </div>
      {option && method === "cod" && option.advance > 0 && (
        <>
          <div>
            <dt>Pay now to confirm</dt>
            <dd>{rupees(option.payNow)}</dd>
          </div>
          <div>
            <dt>Pay on delivery</dt>
            <dd>{rupees(option.payOnDelivery)}</dd>
          </div>
        </>
      )}
    </dl>
  );
}

export default function Cart() {
  const { items, setQuantity, remove, replaceItems, setCouponCode } = useCart();
  const { quote, problems, clearProblems, error, loading } = useQuote();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const restoreToken = params.get("restore") || "";
  const [restoreError, setRestoreError] = useState("");

  // "/cart?restore=…" — the link the store sends to shoppers who left their cart.
  useEffect(() => {
    if (!restoreToken) return;
    api(`/carts/restore/${encodeURIComponent(restoreToken)}`)
      .then((saved) => {
        replaceItems(saved.items);
        if (saved.couponCode) setCouponCode(saved.couponCode);
      })
      .catch((err) => setRestoreError(err.message))
      .finally(() => setParams({}, { replace: true }));
  }, [restoreToken, replaceItems, setCouponCode, setParams]);

  if (restoreToken) {
    return (
      <div className="sf-page sf-empty">
        <h1 className="sf-title">Restoring your cart…</h1>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="sf-page sf-empty">
        <h1 className="sf-title">Your cart is empty.</h1>
        {restoreError && <p className="sf-alert">{restoreError}</p>}
        <Link to="/shop" className="sf-btn">
          Start shopping
        </Link>
      </div>
    );
  }

  const upiPercent = quote?.options.upi.enabled ? quote.options.upi.discountPercent : 0;

  return (
    <div className="sf-page">
      <header className="sf-page-head">
        <span className="sf-kicker">YOUR CART</span>
        <h1 className="sf-title">Cart</h1>
      </header>

      {problems.length > 0 && (
        <div className="sf-alert" role="status">
          {problems.map((p) => (
            <p key={p.message}>{p.message}</p>
          ))}
          <button type="button" className="sf-link-inline" onClick={clearProblems}>
            OK
          </button>
        </div>
      )}
      {error && <p className="sf-alert">{error}</p>}

      <div className="sf-cart">
        <ul className="sf-lines">
          {(quote?.items || []).map((line) => (
            <li key={line.key || line.productId} className="sf-line">
              <Link to={`/product/${line.slug}`} className="sf-line-img">
                <ProductImage product={{ name: line.name, images: line.image ? [line.image] : [] }} />
              </Link>
              <div className="sf-line-info">
                <Link to={`/product/${line.slug}`}>{line.name}</Link>
                {line.color && <span className="sf-muted">Colour: {line.color}</span>}
                <span className="sf-price">
                  {rupees(line.price)}
                  {line.compareAtPrice > 0 && <s>{rupees(line.compareAtPrice)}</s>}
                </span>
              </div>
              <div className="sf-qty">
                <button type="button" onClick={() => setQuantity(line.key, line.quantity - 1)} aria-label="Less">
                  <Minus size={15} />
                </button>
                <span>{line.quantity}</span>
                <button type="button" disabled={line.quantity >= line.maxQuantity} onClick={() => setQuantity(line.key, line.quantity + 1)} aria-label="More">
                  <Plus size={15} />
                </button>
              </div>
              <strong className="sf-line-total">{rupees(line.lineTotal)}</strong>
              <button type="button" className="sf-icon-btn" onClick={() => remove(line.key)} aria-label={`Remove ${line.name}`}>
                <Trash2 size={17} />
              </button>
            </li>
          ))}
          {!quote && loading && <li className="sf-line sf-skeleton" style={{ height: 110 }} />}
        </ul>

        {quote && (
          <aside className="sf-panel sf-sticky">
            <CouponBox quote={quote} />
            <Summary quote={quote} />
            {upiPercent > 0 && (
              <p className="sf-upi-offer">
                Pay by UPI and get <strong>{upiPercent}% off</strong>: {rupees(quote.options.upi.total)} instead of{" "}
                {rupees(quote.subtotal - quote.options.upi.couponDiscount + quote.options.upi.shippingFee)}
              </p>
            )}
            <button type="button" className="sf-btn sf-btn-block" disabled={loading || !quote.items.length} onClick={() => navigate("/checkout")}>
              Checkout
            </button>
            <Link to="/shop" className="sf-link-inline sf-center">
              Continue shopping
            </Link>
          </aside>
        )}
      </div>
    </div>
  );
}
