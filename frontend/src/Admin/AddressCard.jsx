// The customer's full delivery address with Copy / WhatsApp confirm / Edit.
// Used on the order page and in the quick view (eye icon) on the Orders list.
import { useState } from "react";
import { Check, Copy, MapPin, MessageCircle, Pencil } from "lucide-react";
import useStoreConfig from "../hooks/useStoreConfig";
import { courierLabel } from "./couriers";

// The full delivery address as lines (name, street, area, city…, phone).
const addressLines = (order) => {
  const a = order.shippingAddress || {};
  return [
    `${order.customer.firstName} ${order.customer.lastName}`.trim(),
    a.line1,
    a.line2,
    `${a.city}, ${a.state} – ${a.pincode}`,
    `Phone: ${order.customer.phone}`,
  ].filter(Boolean);
};

// WhatsApp the customer to confirm the order and address (cuts returned COD parcels).
function confirmLink(order, storeName) {
  const a = order.shippingAddress;
  const items = order.items.map((item) => `${item.name}${item.quantity > 1 ? ` x${item.quantity}` : ""}`).join(", ");
  const pay = order.payment.method === "cod" ? `₹${order.total} Cash on Delivery` : `₹${order.total} (paid online)`;
  const text = [
    `Hi ${order.customer.firstName}, this is ${storeName}.`,
    `Please confirm your order ${order.orderNumber}:`,
    `• ${items}`,
    `• ${pay}`,
    `• Delivery to: ${[a.line1, a.line2, a.city, a.state].filter(Boolean).join(", ")} – ${a.pincode}`,
    "",
    "Reply YES to confirm, or send the correct full address (house no., street, area, landmark).",
  ].join("\n");
  return `https://wa.me/91${order.customer.phone}?text=${encodeURIComponent(text)}`;
}

export default function AddressCard({ order, busy, onSave }) {
  const config = useStoreConfig();
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState(null);
  const a = order.shippingAddress;
  const ship = order.shipping || {};
  const provider = courierLabel(ship.provider);
  const locked = Boolean(provider && ship.awb && !ship.testMode && order.status !== "cancelled");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(addressLines(order).join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt("Copy the address:", addressLines(order).join(", "));
    }
  };

  const start = () => {
    setForm({ ...a, phone: order.customer.phone });
    setEditing(true);
  };
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const save = async () => {
    const { phone, ...address } = form;
    if (await onSave({ address, phone })) setEditing(false);
  };

  return (
    <>
      <h3>
        <MapPin size={15} /> Ship to
      </h3>
      {!editing ? (
        <>
          <p className="ad-address ad-address-full">
            <strong>
              {order.customer.firstName} {order.customer.lastName}
            </strong>
            <br />
            {a.line1}
            {a.line2 && (
              <>
                <br />
                {a.line2}
              </>
            )}
            <br />
            {a.city}, {a.state}
            <br />
            PIN <strong>{a.pincode}</strong>
            <br />
            Phone {order.customer.phone}
            {order.customer.email && (
              <>
                <br />
                {order.customer.email}
              </>
            )}
          </p>
          <div className="ad-row">
            <button type="button" className="ad-btn ad-btn-ghost ad-btn-sm" onClick={copy}>
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy address"}
            </button>
            <a className="ad-btn ad-btn-ghost ad-btn-sm" href={confirmLink(order, config?.storeName || "AutoGadgete")} target="_blank" rel="noreferrer">
              <MessageCircle size={14} /> Confirm on WhatsApp
            </a>
            {!locked && (
              <button type="button" className="ad-btn ad-btn-ghost ad-btn-sm" onClick={start}>
                <Pencil size={14} /> Edit
              </button>
            )}
          </div>
          {locked && <p className="ad-muted ad-small">Booked with a courier — change the address in the {provider} panel.</p>}
        </>
      ) : (
        <div className="ad-form">
          <label>
            Address (house no., street)
            <input value={form.line1} onChange={set("line1")} />
          </label>
          <label>
            Area / landmark
            <input value={form.line2} onChange={set("line2")} />
          </label>
          <div className="ad-row-2">
            <label>
              City
              <input value={form.city} onChange={set("city")} />
            </label>
            <label>
              PIN code
              <input value={form.pincode} inputMode="numeric" maxLength={6} onChange={set("pincode")} />
            </label>
          </div>
          <div className="ad-row-2">
            <label>
              State
              <select value={form.state} onChange={set("state")}>
                {(config?.states?.length ? config.states : [form.state]).map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Mobile
              <input value={form.phone} inputMode="numeric" maxLength={10} onChange={set("phone")} />
            </label>
          </div>
          <div className="ad-row">
            <button type="button" className="ad-btn" disabled={busy} onClick={save}>
              {busy ? "Saving…" : "Save address"}
            </button>
            <button type="button" className="ad-btn ad-btn-ghost" disabled={busy} onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}
