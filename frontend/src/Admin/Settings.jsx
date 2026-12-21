// Admin → Settings: UPI discount, Cash on Delivery, delivery days, shipping and
// contact details. Saved in the database and used by the shop straight away;
// backend/.env only holds the starting values.
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, RotateCcw, Save, Undo2 } from "lucide-react";
import { api } from "../api/client";
import { PageHead } from "./shared";
import { rupees } from "../utils/format";

const SAMPLE_ORDER = 999;

const dayText = (min, max) => `${Number(min) === Number(max) ? max : `${min}–${max}`} ${Number(max) === 1 ? "day" : "days"}`;

// The same sums as the server (backend/config/store.js → priceOrder), for one sample order with no coupon.
function preview(form, razorpay) {
  const subtotal = SAMPLE_ORDER;
  const fee = Number(form.shippingFee) || 0;
  const freeAbove = Number(form.freeShippingAbove) || 0;
  const shipping = fee > 0 && !(freeAbove > 0 && subtotal >= freeAbove) ? fee : 0;
  const totalFor = (percent) => subtotal - Math.round((subtotal * (Number(percent) || 0)) / 100) + shipping;
  const upi = totalFor(form.upiDiscountPercent);
  const cod = totalFor(form.codDiscountPercent);
  const advance = razorpay && Number(form.codAdvance) > 0 ? Math.min(Number(form.codAdvance), cod) : 0;
  return { subtotal, shipping, upi, cod, advance };
}

export default function Settings() {
  const [data, setData] = useState(null); // what the server has
  const [form, setForm] = useState(null); // what is on screen
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const take = useCallback((result) => {
    setData(result);
    setForm({ ...result.values });
  }, []);

  useEffect(() => {
    api("/settings")
      .then(take)
      .catch((err) => setError(err.message));
  }, [take]);

  if (!form) {
    return error ? <p className="ad-alert">{error}</p> : <p className="ad-muted">Loading settings…</p>;
  }

  const change = (key, value) => {
    setMessage("");
    setForm((current) => ({ ...current, [key]: value }));
  };
  const changedKeys = Object.keys(form).filter((key) => String(form[key]) !== String(data.values[key]));
  const dirty = changedKeys.length > 0;
  const razorpay = data.razorpayConfigured;

  const save = async (reset = []) => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const values = Object.fromEntries(changedKeys.map((key) => [key, form[key]]));
      take(await api("/settings", { method: "PUT", body: { values, reset } }));
      setMessage(reset.length ? "Back to the .env value." : "Saved. The shop is using these settings now.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // One field. kind: number | text | email | toggle
  const field = (key, label, { kind = "number", hint, placeholder, suffix, min = 0, max } = {}) => {
    const resetLink = data.changed.includes(key) && (
      <button
        type="button"
        className="ad-set-reset"
        onClick={() => save([key])}
        disabled={saving || dirty}
        title={dirty ? "Save or undo your other changes first" : `Go back to the .env value (${String(data.defaults[key]) || "empty"})`}
      >
        <RotateCcw size={11} /> reset
      </button>
    );

    if (kind === "toggle") {
      return (
        <label className="ad-check ad-set-toggle">
          <input type="checkbox" checked={Boolean(form[key])} onChange={(e) => change(key, e.target.checked)} />
          <span>
            <strong>{label}</strong>
            {resetLink}
            {hint && <small>{hint}</small>}
          </span>
        </label>
      );
    }

    return (
      <label>
        <span>
          {label}
          {suffix ? ` (${suffix})` : ""}
          {resetLink}
        </span>
        <input
          type={kind}
          min={kind === "number" ? min : undefined}
          max={kind === "number" ? max : undefined}
          inputMode={kind === "number" ? "numeric" : undefined}
          value={form[key] ?? ""}
          placeholder={placeholder}
          onChange={(e) => change(key, kind === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)}
        />
        {hint && <small className="ad-set-hint">{hint}</small>}
      </label>
    );
  };

  const card = (title, subtitle, children) => (
    <section className="ad-card ad-form ad-set-card">
      <div className="ad-card-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="ad-muted">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );

  const example = preview(form, razorpay);
  const upiFaster = Number(form.upiDeliveryMaxDays) < Number(form.codDeliveryMaxDays);

  return (
    <div className="ad-settings">
      <PageHead title="Settings" subtitle="UPI discount, Cash on Delivery, delivery days, shipping and contact details.">
        {dirty && (
          <button type="button" className="ad-btn ad-btn-ghost" onClick={() => setForm({ ...data.values })} disabled={saving}>
            <Undo2 size={16} /> Undo
          </button>
        )}
        <button type="button" className="ad-btn" onClick={() => save()} disabled={saving || !dirty}>
          <Save size={16} /> {saving ? "Saving…" : dirty ? `Save (${changedKeys.length})` : "Saved"}
        </button>
      </PageHead>

      {message && <p className="ad-ok">{message}</p>}
      {error && <p className="ad-alert">{error}</p>}

      {/* What shoppers will see with the values on screen */}
      <section className="ad-card ad-set-card">
        <div className="ad-card-head">
          <h2>
            What shoppers see{dirty && <em className="ad-set-unsaved">not saved yet</em>}
          </h2>
        </div>
        <ul className="ad-set-preview">
          <li>
            <span>
              UPI, for a {rupees(example.subtotal)} order
              {Number(form.upiDiscountPercent) > 0 && ` (${form.upiDiscountPercent}% off)`}
            </span>
            <strong>{razorpay ? rupees(example.upi) : "Off"}</strong>
          </li>
          <li>
            <span>Cash on Delivery</span>
            <strong>
              {form.codEnabled
                ? example.advance > 0
                  ? `${rupees(example.cod)} (${rupees(example.advance)} now + ${rupees(example.cod - example.advance)} cash)`
                  : rupees(example.cod)
                : "Off"}
            </strong>
          </li>
          <li>
            <span>Delivery</span>
            <strong>
              UPI {dayText(form.upiDeliveryMinDays, form.upiDeliveryMaxDays)}
              {form.codEnabled && ` · COD ${dayText(form.codDeliveryMinDays, form.codDeliveryMaxDays)}`}
            </strong>
          </li>
          <li>
            <span>Shipping</span>
            <strong>
              {Number(form.shippingFee) > 0
                ? `${rupees(form.shippingFee)}${Number(form.freeShippingAbove) > 0 ? `, free above ${rupees(form.freeShippingAbove)}` : ""}`
                : "Free"}
            </strong>
          </li>
        </ul>

        {!razorpay && (
          <p className="ad-set-warn">
            <AlertTriangle size={16} />
            Online payment (Razorpay) isn&apos;t set up on the server, so there is no UPI option, no UPI discount and no COD
            advance. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Hostinger&apos;s environment variables.
          </p>
        )}
        {razorpay && Number(form.upiDiscountPercent) > 0 && (
          <p className="ad-set-good">
            <CheckCircle2 size={16} />
            Product pages show {rupees(example.upi - example.shipping)} as the UPI price for a {rupees(example.subtotal)} product.
          </p>
        )}
      </section>

      {card("UPI / online payment", "Paid through Razorpay: UPI apps, and cards if your Razorpay account allows them.", (
        <div className="ad-set-grid">
          {field("upiDiscountPercent", "UPI discount", {
            suffix: "%",
            max: 90,
            hint: "Off every UPI order. 0 = no discount. Shown as the main price on product pages.",
          })}
          {field("paymentWindowMinutes", "Time to finish a UPI payment", {
            suffix: "minutes",
            min: 16,
            hint: "16 or more. Unpaid orders are released after this.",
          })}
        </div>
      ))}

      {card("Cash on Delivery", null, (
        <>
          {field("codEnabled", "Offer Cash on Delivery", {
            kind: "toggle",
            hint: razorpay
              ? "Switch off to take UPI orders only."
              : "Can't be switched off until Razorpay is set up: shoppers would have no way to pay.",
          })}
          <div className="ad-set-grid">
            {field("codDiscountPercent", "COD discount", { suffix: "%", max: 90, hint: "0 = none." })}
            {field("codAdvance", "COD advance", {
              suffix: "₹",
              hint: razorpay
                ? "Paid online to confirm a COD order; the rest in cash. Cuts fake orders. 0 = none."
                : "Needs Razorpay, so it isn't charged right now.",
            })}
          </div>
        </>
      ))}

      {card("Delivery days", "Promised at checkout and on the policy pages.", (
        <>
          <div className="ad-set-grid">
            {field("upiDeliveryMinDays", "UPI fastest", { suffix: "days" })}
            {field("upiDeliveryMaxDays", "UPI slowest", { suffix: "days" })}
            {field("codDeliveryMinDays", "COD fastest", { suffix: "days" })}
            {field("codDeliveryMaxDays", "COD slowest", { suffix: "days" })}
          </div>
          <small className="ad-set-hint">
            Only promise what your courier can do.
            {upiFaster ? " UPI is faster than COD, so checkout shows COD as slower." : " Make UPI faster than COD to give shoppers another reason to pay by UPI."}
          </small>
        </>
      ))}

      {card("Shipping", null, (
        <div className="ad-set-grid">
          {field("shippingFee", "Shipping charge", { suffix: "₹", hint: "0 = free shipping." })}
          {field("freeShippingAbove", "Free shipping above", { suffix: "₹", hint: "0 = never free (when there is a charge)." })}
          {field("maxQuantityPerItem", "Max quantity per item", { min: 1, max: 100, hint: "How many of one product a shopper can buy." })}
        </div>
      ))}

      {card("Contact details", "Used by the WhatsApp button, the Contact and Track Order pages, and order emails.", (
        <div className="ad-set-grid">
          {field("supportEmail", "Support email", { kind: "email", placeholder: "info@autogadgetsshop.in" })}
          {field("supportPhone", "Support phone", { kind: "text", placeholder: "+91 98765 43210" })}
          {field("whatsapp", "WhatsApp number", {
            kind: "text",
            placeholder: "919876543210",
            hint: "With country code. A 10-digit number gets 91 added.",
          })}
        </div>
      ))}

      <p className="ad-muted ad-set-foot">
        Settings with a “reset” link were changed here; the others still come from backend/.env. Shoppers see changes the
        next time they open a page.
      </p>
    </div>
  );
}
