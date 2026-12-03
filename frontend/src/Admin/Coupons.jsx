// Admin → Coupons: discount codes shoppers type at checkout.
import { useState } from "react";
import { Copy, Pencil, Plus, Power, Trash2, X } from "lucide-react";
import { api } from "../api/client";
import { PageHead } from "./shared";
import { useApi } from "./useApi";
import { formatDate, rupees } from "../utils/format";

const EMPTY = {
  code: "",
  description: "",
  type: "percent",
  value: "",
  maxDiscount: "",
  minOrder: "",
  paymentMethod: "any",
  usageLimit: "",
  perCustomerLimit: "",
  startsAt: "",
  expiresAt: "",
  active: true,
};

// Date → value for <input type="datetime-local"> (local time).
const toLocalInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const toForm = (coupon) => ({
  ...EMPTY,
  ...coupon,
  maxDiscount: coupon.maxDiscount || "",
  minOrder: coupon.minOrder || "",
  usageLimit: coupon.usageLimit || "",
  perCustomerLimit: coupon.perCustomerLimit || "",
  startsAt: toLocalInput(coupon.startsAt),
  expiresAt: toLocalInput(coupon.expiresAt),
});

const offerText = (coupon) =>
  coupon.type === "percent"
    ? `${coupon.value}% off${coupon.maxDiscount ? ` (up to ${rupees(coupon.maxDiscount)})` : ""}`
    : `${rupees(coupon.value)} off`;

function couponState(coupon) {
  const now = Date.now();
  if (!coupon.active) return ["Paused", "expired"];
  if (coupon.expiresAt && new Date(coupon.expiresAt) < now) return ["Expired", "cancelled"];
  if (coupon.startsAt && new Date(coupon.startsAt) > now) return ["Scheduled", "processing"];
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return ["Used up", "cancelled"];
  return ["Live", "delivered"];
}

function CouponForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const editing = Boolean(initial._id);
  const set = (field) => (event) =>
    setForm({ ...form, [field]: event.target.type === "checkbox" ? event.target.checked : event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const body = {
      ...form,
      code: form.code.trim().toUpperCase(),
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : "",
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : "",
    };
    ["_id", "usedCount", "createdAt", "updatedAt", "__v"].forEach((key) => delete body[key]);
    try {
      await api(editing ? `/coupons/${initial._id}` : "/coupons", { method: editing ? "PATCH" : "POST", body });
      onSaved(editing ? `Coupon ${body.code} saved.` : `Coupon ${body.code} created.`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form className="ad-card ad-form ad-coupon-form" onSubmit={submit}>
      <div className="ad-card-head">
        <h2>{editing ? `Edit ${initial.code}` : "New coupon"}</h2>
        <button type="button" className="ad-icon-btn" onClick={onCancel} aria-label="Close">
          <X size={18} />
        </button>
      </div>

      <div className="ad-row-2">
        <label>
          Code
          <input
            required
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s+/g, "") })}
            placeholder="e.g. RIDE10"
            maxLength={20}
            pattern="[A-Za-z0-9_\-]{3,20}"
            title="3–20 letters, numbers, - or _"
          />
        </label>
        <label>
          Shown to shoppers (optional)
          <input value={form.description} onChange={set("description")} placeholder="10% off your first order" maxLength={120} />
        </label>
      </div>

      <div className="ad-row-3">
        <label>
          Discount type
          <select value={form.type} onChange={set("type")}>
            <option value="percent">Percentage (%)</option>
            <option value="flat">Flat amount (₹)</option>
          </select>
        </label>
        <label>
          {form.type === "percent" ? "Percent off" : "Rupees off"}
          <input required type="number" min={1} max={form.type === "percent" ? 100 : undefined} value={form.value} onChange={set("value")} />
        </label>
        {form.type === "percent" ? (
          <label>
            Max discount ₹ (optional)
            <input type="number" min={0} value={form.maxDiscount} onChange={set("maxDiscount")} placeholder="No cap" />
          </label>
        ) : (
          <span />
        )}
      </div>

      <div className="ad-row-3">
        <label>
          Minimum order ₹
          <input type="number" min={0} value={form.minOrder} onChange={set("minOrder")} placeholder="None" />
        </label>
        <label>
          Works with
          <select value={form.paymentMethod} onChange={set("paymentMethod")}>
            <option value="any">Any payment</option>
            <option value="upi">UPI / online only</option>
            <option value="cod">Cash on Delivery only</option>
          </select>
        </label>
        <span />
      </div>

      <div className="ad-row-3">
        <label>
          Total uses
          <input type="number" min={0} value={form.usageLimit} onChange={set("usageLimit")} placeholder="Unlimited" />
        </label>
        <label>
          Uses per customer
          <input type="number" min={0} value={form.perCustomerLimit} onChange={set("perCustomerLimit")} placeholder="Unlimited" />
        </label>
        <span />
      </div>

      <div className="ad-row-2">
        <label>
          Starts (optional)
          <input type="datetime-local" value={form.startsAt} onChange={set("startsAt")} />
        </label>
        <label>
          Expires (optional)
          <input type="datetime-local" value={form.expiresAt} onChange={set("expiresAt")} />
        </label>
      </div>

      <label className="ad-check">
        <input type="checkbox" checked={form.active} onChange={set("active")} /> Active (shoppers can use it)
      </label>
      <p className="ad-muted">
        The coupon comes off first; the UPI discount is then taken off what is left. "Per customer" is checked by mobile number.
      </p>

      {error && <p className="ad-alert">{error}</p>}
      <div className="ad-row">
        <button className="ad-btn" disabled={busy}>
          {busy ? "Saving…" : editing ? "Save coupon" : "Create coupon"}
        </button>
        <button type="button" className="ad-btn ad-btn-ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function Coupons() {
  const { data, error: loadError, reload } = useApi("/coupons");
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const coupons = data?.coupons || [];

  const saved = (text) => {
    setEditing(null);
    setMessage(text);
    reload();
  };

  const toggle = async (coupon) => {
    setError("");
    try {
      await api(`/coupons/${coupon._id}`, { method: "PATCH", body: { active: !coupon.active } });
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (coupon) => {
    if (!window.confirm(`Delete coupon ${coupon.code}? Orders that used it keep their discount.`)) return;
    setError("");
    try {
      await api(`/coupons/${coupon._id}`, { method: "DELETE" });
      setMessage(`Coupon ${coupon.code} deleted.`);
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const copy = (code) => {
    navigator.clipboard?.writeText(code).then(() => setMessage(`Copied ${code}.`), () => {});
  };

  return (
    <>
      <PageHead title="Coupons" subtitle="Discount codes shoppers enter at checkout.">
        {!editing && (
          <button
            type="button"
            className="ad-btn"
            onClick={() => {
              setMessage("");
              setEditing(EMPTY);
            }}
          >
            <Plus size={16} /> New coupon
          </button>
        )}
      </PageHead>

      {message && <p className="ad-ok">{message}</p>}
      {(error || loadError) && <p className="ad-alert">{error || loadError}</p>}

      {editing && <CouponForm key={editing._id || "new"} initial={editing} onSaved={saved} onCancel={() => setEditing(null)} />}

      {data && !coupons.length && !editing && (
        <div className="ad-card ad-empty">
          <h2>No coupons yet</h2>
          <p className="ad-muted">Create a code like RIDE10 for 10% off, or FLAT200 for ₹200 off orders above ₹1,999.</p>
          <button type="button" className="ad-btn" onClick={() => setEditing(EMPTY)}>
            <Plus size={16} /> Create your first coupon
          </button>
        </div>
      )}

      <div className="ad-coupon-grid">
        {coupons.map((coupon) => {
          const [label, tone] = couponState(coupon);
          return (
            <article key={coupon._id} className={`ad-card ad-coupon ${coupon.active ? "" : "is-off"}`}>
              <div className="ad-coupon-top">
                <button type="button" className="ad-coupon-code" onClick={() => copy(coupon.code)} title="Copy code">
                  {coupon.code} <Copy size={13} />
                </button>
                <span className={`ad-pill ad-pill-${tone}`}>{label}</span>
              </div>
              <strong className="ad-coupon-offer">{offerText(coupon)}</strong>
              {coupon.description && <p className="ad-muted">{coupon.description}</p>}
              <ul className="ad-coupon-rules">
                {coupon.minOrder > 0 && <li>Orders above {rupees(coupon.minOrder)}</li>}
                {coupon.paymentMethod !== "any" && <li>{coupon.paymentMethod === "upi" ? "UPI / online only" : "Cash on Delivery only"}</li>}
                {coupon.perCustomerLimit > 0 && <li>{coupon.perCustomerLimit}× per customer</li>}
                {coupon.expiresAt && <li>Ends {formatDate(coupon.expiresAt, true)}</li>}
                {label === "Scheduled" && <li>Starts {formatDate(coupon.startsAt, true)}</li>}
              </ul>
              <div className="ad-coupon-usage">
                <span>
                  Used <strong>{coupon.usedCount}</strong>
                  {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}
                </span>
                {coupon.usageLimit > 0 && (
                  <i>
                    <b style={{ width: `${Math.min(100, (coupon.usedCount / coupon.usageLimit) * 100)}%` }} />
                  </i>
                )}
              </div>
              <div className="ad-coupon-actions">
                <button
                  type="button"
                  className="ad-btn ad-btn-ghost ad-btn-sm"
                  onClick={() => {
                    setMessage("");
                    setEditing(toForm(coupon));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <Pencil size={14} /> Edit
                </button>
                <button type="button" className="ad-btn ad-btn-ghost ad-btn-sm" onClick={() => toggle(coupon)}>
                  <Power size={14} /> {coupon.active ? "Pause" : "Resume"}
                </button>
                <button type="button" className="ad-icon-btn ad-icon-danger" onClick={() => remove(coupon)} aria-label={`Delete ${coupon.code}`}>
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
