// Admin → order → Shipway / Shiprocket: send the order to the courier service, book a courier
// (AWB + label + pickup), pick up a courier booked in their dashboard, and refresh tracking.
// Works the same way as the GADGETÉ (coolgadgets) store.
import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Printer, RefreshCw, Send, Truck } from "lucide-react";
import { api } from "../api/client";
import { COURIER_SERVICES } from "./couriers";

const PARCEL_FIELDS = [
  ["weightKg", "Weight (kg)", "0.01"],
  ["lengthCm", "Length (cm)", "0.5"],
  ["breadthCm", "Breadth (cm)", "0.5"],
  ["heightCm", "Height (cm)", "0.5"],
];

const parcelFrom = (p = {}) => ({
  weightKg: p.weightKg ?? "",
  lengthCm: p.lengthCm ?? "",
  breadthCm: p.breadthCm ?? "",
  heightCm: p.heightCm ?? "",
});

const priceText = (c) => (c.charge ? ` — ₹${c.charge}${c.rtoCharge ? ` (RTO ₹${c.rtoCharge})` : ""}` : "");

// A section for each courier service — or, once the order is with one of them, only that one.
export default function CourierSections({ order, onUpdated }) {
  const ship = order.shipping || {};
  const active =
    COURIER_SERVICES.some((s) => s.key === ship.provider) && (ship.pushedAt || ship.awb) && ship.testMode !== "mock" ? ship.provider : null;
  return COURIER_SERVICES.filter((s) => !active || s.key === active).map((service) => (
    <CourierSection key={service.key} order={order} onUpdated={onUpdated} provider={service} />
  ));
}

function CourierSection({ order, onUpdated, provider: P }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const ship = order.shipping || {};
  const shippable = ["pending", "processing", "shipped"].includes(order.status);
  const isMine = ship.provider === P.key;
  const otherAwb = Boolean(ship.awb && !isMine);
  const sent = Boolean(isMine && ship.pushedAt && ship.testMode !== "mock");
  const canSend = shippable && !otherAwb && !ship.awb && !sent;
  const waitingForCourier = sent && !ship.awb && shippable;
  // Booked from here but the manifest / pickup step failed: offer to finish it.
  const unfinished = Boolean(isMine && ship.awb && !ship.pickupDate && ship.labelUrl && ship.lastError && shippable);

  // Parcel (weight + box) — from the order or the store defaults, editable here.
  const savedParcel = order.parcel || {};
  const parcelKey = PARCEL_FIELDS.map(([key]) => savedParcel[key]).join("|");
  const [parcel, setParcel] = useState(() => parcelFrom(savedParcel));
  const [parcelFor, setParcelFor] = useState(`${order._id}|${parcelKey}`);
  if (parcelFor !== `${order._id}|${parcelKey}`) {
    setParcelFor(`${order._id}|${parcelKey}`);
    setParcel(parcelFrom(savedParcel));
  }
  const parcelReady = PARCEL_FIELDS.every(([key]) => Number(parcel[key]) > 0);
  const boxKg = parcelReady ? (parcel.lengthCm * parcel.breadthCm * parcel.heightCm) / 5000 : 0;
  const chargedKg = parcelReady ? Math.max(Number(parcel.weightKg), boxKg) : 0;
  const parcelBody = useCallback(
    () => (parcelReady ? Object.fromEntries(PARCEL_FIELDS.map(([key]) => [key, Number(parcel[key])])) : null),
    [parcelReady, parcel],
  );
  const parcelLine = `${parcel.weightKg} kg · ${parcel.lengthCm}×${parcel.breadthCm}×${parcel.heightCm} cm`;

  // Optional: book the courier from here instead of the courier service's dashboard.
  const [showBooking, setShowBooking] = useState(false);
  const [courierInfo, setCourierInfo] = useState(null);
  const [courierError, setCourierError] = useState("");
  const [loadingCouriers, setLoadingCouriers] = useState(false);
  const [carrierId, setCarrierId] = useState("auto");
  const [resending, setResending] = useState(false);

  const call = async (kind, path, body) => {
    setBusy(kind);
    setError("");
    setNote("");
    try {
      const result = await api(`/orders/admin/${order._id}/${path}`, { method: "POST", ...(body ? { body } : {}) });
      onUpdated(result.order);
      return result;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setBusy("");
    }
  };

  const needParcel = () => {
    if (parcelReady) return false;
    setError("Please fill in the parcel weight and box size first.");
    return true;
  };

  const send = () => {
    if (needParcel()) return;
    if (
      !window.confirm(
        `Send this order to ${P.name}?\n\nParcel: ${parcelLine}\n\nIt is only ADDED to your ${P.name} account — no courier is booked, nothing is charged and no pickup is scheduled. You book the courier in ${P.name} (or below).`,
      )
    )
      return;
    call("send", `${P.base}send`, { parcel: parcelBody() });
  };

  const sendAgain = async () => {
    if (needParcel()) return;
    if (
      !window.confirm(
        `Send this order to ${P.name} again?\n\nParcel: ${parcelLine}\n\nOnly do this if you cancelled or deleted it in ${P.name} — otherwise it may appear there twice.`,
      )
    )
      return;
    const result = await call("send", `${P.base}send`, { resend: true, parcel: parcelBody() });
    if (result) {
      setResending(false);
      setNote(`Sent to ${P.name} again.`);
    }
  };

  const sync = async (silent = false) => {
    const result = await call("sync", `${P.base}sync`);
    if (result?.removed) setNote(`This order was cancelled or deleted in ${P.name} — you can send it again.`);
    else if (result && !silent) setNote(result.linked ? "Tracking number found and linked." : `No courier booked in ${P.name} yet.`);
  };

  // Opening an order that's waiting in the courier service checks whether a courier was booked there.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one quiet check when the order opens
    if (waitingForCourier) sync(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order._id]);

  const loadCouriers = useCallback(async () => {
    setLoadingCouriers(true);
    setCourierError("");
    try {
      const p = parcelBody();
      const query = p ? `?${new URLSearchParams(Object.entries(p).map(([k, v]) => [k, String(v)]))}` : "";
      const result = await api(`/orders/admin/${order._id}/${P.base}couriers${query}`);
      setCourierInfo(result);
      setCarrierId(result.couriers?.[0]?.id || "auto");
    } catch (err) {
      setCourierError(err.message);
    } finally {
      setLoadingCouriers(false);
    }
  }, [order._id, P.base, parcelBody]);

  const live = courierInfo?.mode === "live";
  const picked = courierInfo?.couriers?.find((c) => c.id === carrierId);

  const book = () => {
    if (needParcel()) return;
    const courierLine = picked ? `\nCourier: ${picked.name}${priceText(picked)}` : `\nCourier: ${P.name} recommended`;
    if (!window.confirm(`Book the courier from here?${courierLine}\nParcel: ${parcelLine}\n\nThis charges your ${P.name} wallet, makes the label and schedules a pickup.`)) return;
    call("ship", `${P.base}ship`, { carrierId: live ? carrierId : "", parcel: parcelBody() });
  };

  const row = (label, value) =>
    value ? (
      <>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </>
    ) : null;

  return (
    <section className="ad-card ad-ship">
      <h2>
        <Truck size={18} /> {P.name}
      </h2>

      {isMine && ship.testMode && (
        <p className="ad-ship-test">
          {ship.testMode === "mock" ? `TEST — nothing was sent to ${P.name} (${P.modeVar}=mock).` : `TEST — added in ${P.name} only (${P.modeVar}=create_only).`}
        </p>
      )}
      {otherAwb && <p className="ad-muted">This order has a tracking number ({ship.awb}) that wasn't made by {P.name}.</p>}
      {!otherAwb && !sent && !ship.awb && (
        <p className="ad-muted">
          {shippable ? `Not sent to ${P.name} yet.` : `Only Pending, Processing or Shipped orders can be sent to ${P.name}.`}
        </p>
      )}

      {waitingForCourier && (
        <div className="ad-ship-waiting">
          <strong>✓ In your {P.name} account</strong>
          {ship[P.orderNoField] && (
            <span>
              {P.name} order no.: <b>{ship[P.orderNoField]}</b>
            </span>
          )}
          <span>Book the courier in {P.where}. The tracking number appears here by itself — or click Check now.</span>
        </div>
      )}

      {isMine && (ship.awb || ship.providerStatus) && (
        <dl className="ad-dl">
          {row("Status", ship.providerStatus)}
          {row("Courier", ship.courier)}
          {row("AWB", ship.awb)}
          {row("Pickup", ship.pickupDate)}
          {row("Expected", ship.etd)}
        </dl>
      )}

      {note && <p className="ad-ok">{note}</p>}
      {ship.lastError && !error && (!sent || unfinished) && <p className="ad-alert">{ship.lastError}</p>}
      {error && <p className="ad-alert">{error}</p>}

      {(canSend || (resending && waitingForCourier) || (showBooking && !ship.awb)) && (
        <div className="ad-ship-parcel">
          <div className="ad-ship-parcel-head">
            <strong>Parcel</strong>
            <span>{savedParcel.source === "order" ? "Saved for this order" : "From the store defaults — check it"}</span>
          </div>
          <div className="ad-ship-parcel-grid">
            {PARCEL_FIELDS.map(([key, label, step]) => (
              <label key={key}>
                {label}
                <input
                  className="ad-input"
                  type="number"
                  min="0"
                  step={step}
                  value={parcel[key]}
                  onChange={(event) => {
                    setParcel({ ...parcel, [key]: event.target.value }); // prices update on "Refresh prices"
                  }}
                />
              </label>
            ))}
          </div>
          {parcelReady && (
            <p className="ad-muted ad-small">
              Box weight {boxKg.toFixed(2)} kg · courier charges <strong>{chargedKg.toFixed(2)} kg</strong> (the higher of the two)
            </p>
          )}
        </div>
      )}

      <div className="ad-row">
        {canSend && (
          <button type="button" className="ad-btn" disabled={Boolean(busy)} onClick={send}>
            <Send size={15} /> {busy === "send" ? "Sending…" : `Send to ${P.name}`}
          </button>
        )}
        {waitingForCourier && (
          <>
            <a className="ad-btn ad-btn-ghost" href={P.dashboard} target="_blank" rel="noreferrer">
              <ExternalLink size={15} /> Open {P.name}
            </a>
            <button type="button" className="ad-btn" disabled={Boolean(busy)} onClick={() => sync(false)}>
              {busy === "sync" ? "Checking…" : "Check now"}
            </button>
            {!resending ? (
              <button type="button" className="ad-btn ad-btn-ghost" disabled={Boolean(busy)} onClick={() => setResending(true)}>
                Send again
              </button>
            ) : (
              <>
                <button type="button" className="ad-btn" disabled={Boolean(busy)} onClick={sendAgain}>
                  {busy === "send" ? "Sending…" : "Confirm & send again"}
                </button>
                <button type="button" className="ad-btn ad-btn-ghost" disabled={Boolean(busy)} onClick={() => setResending(false)}>
                  Cancel
                </button>
              </>
            )}
          </>
        )}
        {unfinished && (
          <button type="button" className="ad-btn" disabled={Boolean(busy)} onClick={() => call("ship", `${P.base}ship`, {})}>
            {busy === "ship" ? "Retrying…" : "Finish pickup"}
          </button>
        )}
        {ship.awb && isMine && ship.testMode !== "mock" && (
          <button type="button" className="ad-btn ad-btn-ghost" disabled={Boolean(busy)} onClick={() => call("track", "tracking")}>
            <RefreshCw size={15} /> {busy === "track" ? "Refreshing…" : "Refresh tracking"}
          </button>
        )}
        {ship.labelUrl && (
          <a className="ad-btn ad-btn-ghost" href={ship.labelUrl} target="_blank" rel="noreferrer">
            <Printer size={15} /> Print label
          </a>
        )}
        {ship.trackingUrl && (
          <a className="ad-btn ad-btn-ghost" href={ship.trackingUrl} target="_blank" rel="noreferrer">
            <ExternalLink size={15} /> Track
          </a>
        )}
      </div>

      {/* Optional: book the courier from the admin panel instead of the courier service's dashboard */}
      {shippable && !otherAwb && !ship.awb && (
        <div className="ad-ship-book">
          {!showBooking ? (
            <button
              type="button"
              className="ad-link-btn"
              onClick={() => {
                setShowBooking(true);
                if (!courierInfo) loadCouriers();
              }}
            >
              Or book the courier from here (with prices) →
            </button>
          ) : (
            <div className="ad-form">
              {loadingCouriers && <p className="ad-muted">Checking couriers for PIN {order.shippingAddress?.pincode}…</p>}
              {courierError && (
                <p className="ad-alert">
                  {courierError}{" "}
                  <button type="button" className="ad-link-btn" onClick={loadCouriers}>
                    Retry
                  </button>
                </p>
              )}
              {courierInfo && !live && <p className="ad-muted">Booking a courier works only with {P.modeVar}=live.</p>}
              {courierInfo?.notes?.map((text) => (
                <p key={text} className="ad-muted ad-small">
                  {text}
                </p>
              ))}
              {live && !loadingCouriers && (
                <>
                  {courierInfo.warehouse && (
                    <p className="ad-muted">
                      Pickup from: <strong>{courierInfo.warehouse.title || `Warehouse ${courierInfo.warehouse.id}`}</strong>
                      {courierInfo.warehouse.pincode ? ` · ${courierInfo.warehouse.city || ""} ${courierInfo.warehouse.pincode}` : ""}
                    </p>
                  )}
                  <label>
                    Courier
                    <select value={carrierId} onChange={(event) => setCarrierId(event.target.value)}>
                      {courierInfo.couriers.map((c, index) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                          {priceText(c)}
                          {index === 0 && c.charge ? " · cheapest" : ""}
                        </option>
                      ))}
                      <option value="auto">Let {P.name} choose (recommended courier)</option>
                    </select>
                  </label>
                  <div className="ad-row">
                    <button type="button" className="ad-btn" disabled={Boolean(busy)} onClick={book}>
                      <Truck size={15} /> {busy === "ship" ? "Booking…" : "Book courier + pickup"}
                    </button>
                    <button type="button" className="ad-btn ad-btn-ghost" onClick={loadCouriers}>
                      Refresh prices
                    </button>
                    <button type="button" className="ad-link-btn" onClick={() => setShowBooking(false)}>
                      Close
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {ship.events?.length > 0 && (
        <>
          <h3>Courier scans</h3>
          <ol className="ad-timeline">
            {ship.events.slice(0, 8).map((event, index) => (
              <li key={index}>
                <strong>{event.status}</strong>
                <small>
                  {event.date}
                  {event.location ? ` · ${event.location}` : ""}
                </small>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
