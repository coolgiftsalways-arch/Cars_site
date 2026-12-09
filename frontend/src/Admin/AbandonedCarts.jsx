// Admin → Abandoned carts: shoppers who typed their mobile number at checkout
// but didn't order. Send a WhatsApp reminder with a link that refills their cart.
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { MessageCircle, Phone } from "lucide-react";
import { api, assetUrl } from "../api/client";
import useStoreConfig from "../hooks/useStoreConfig";
import { formatDate, rupees } from "../utils/format";
import { Pager, PageHead } from "./shared";
import { useApi } from "./useApi";

const TABS = [
  { value: "open", label: "To follow up" },
  { value: "contacted", label: "Contacted" },
  { value: "dismissed", label: "Dismissed" },
  { value: "recovered", label: "Recovered" },
];

const OFFER_KEY = "ag_abandoned_offer";

function timeAgo(value) {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 60) return `${Math.max(1, minutes)} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

function whatsappLink(cart, { storeName, offer }) {
  const names = cart.items.map((item) => item.name);
  const list = names.length > 2 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more` : names.join(" and ");
  const link = `${window.location.origin}/cart?restore=${cart.restoreToken}`;
  const lines = [
    `Hi${cart.firstName ? ` ${cart.firstName}` : ""}! 👋`,
    `You left ${list} in your cart at ${storeName}.`,
    offer ? `Use code *${offer}* at checkout for an extra discount. 🎁` : "",
    `Your cart is saved here: ${link}`,
    "Any questions? Just reply to this message.",
  ].filter(Boolean);
  return `https://wa.me/91${cart.phone}?text=${encodeURIComponent(lines.join("\n\n"))}`;
}

export default function AbandonedCarts() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "open";
  const search = params.get("search") || "";
  const page = Number(params.get("page")) || 1;
  const [query, setQuery] = useState(search);
  const [offer, setOfferState] = useState(() => localStorage.getItem(OFFER_KEY) || "");
  const [error, setError] = useState("");
  const config = useStoreConfig();
  const { data, error: loadError, reload } = useApi("/carts/admin", { status, search, page });
  const summary = data?.summary;
  const storeName = config?.storeName || "our store";

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  const setOffer = (value) => {
    const clean = value
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "")
      .slice(0, 20);
    setOfferState(clean);
    if (clean) localStorage.setItem(OFFER_KEY, clean);
    else localStorage.removeItem(OFFER_KEY);
  };

  const setStatus = async (cart, next) => {
    try {
      await api(`/carts/admin/${cart._id}`, { method: "PATCH", body: { status: next } });
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (cart) => {
    if (!window.confirm(`Delete the saved cart of ${cart.phone}?`)) return;
    try {
      await api(`/carts/admin/${cart._id}`, { method: "DELETE" });
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const settings = data?.settings;

  return (
    <>
      <PageHead
        title="Abandoned carts"
        subtitle={`People who reached checkout in the last ${settings?.lookbackDays || 30} days but didn't order. Tap WhatsApp to send a friendly reminder with a link that refills their cart.`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ search: query.trim() });
          }}
        >
          <input className="ad-input" placeholder="Name, phone, email, city" value={query} onChange={(e) => setQuery(e.target.value)} />
        </form>
      </PageHead>

      <div className="ad-tiles">
        <div className="ad-tile is-hot">
          <span>To follow up</span>
          <strong>{summary?.open.count ?? "—"}</strong>
          <small className="ad-muted">Shoppers who didn&apos;t order</small>
        </div>
        <div className="ad-tile">
          <span>Left in carts</span>
          <strong>{summary ? rupees(summary.open.value + summary.contacted.value) : "—"}</strong>
          <small className="ad-muted">Sales you can still win</small>
        </div>
        <div className="ad-tile">
          <span>Contacted</span>
          <strong>{summary?.contacted.count ?? "—"}</strong>
          <small className="ad-muted">Already messaged</small>
        </div>
        <div className="ad-tile is-accent">
          <span>Recovered</span>
          <strong>{summary ? rupees(summary.recovered.value) : "—"}</strong>
          <small className="ad-muted">{summary?.recovered.count ?? 0} shoppers came back and ordered</small>
        </div>
      </div>

      <div className="ad-ac-bar">
        <div className="ad-ac-tabs" role="tablist">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={status === tab.value}
              className={`ad-btn ad-btn-sm ${status === tab.value ? "" : "ad-btn-ghost"}`}
              onClick={() => update({ status: tab.value === "open" ? "" : tab.value })}
            >
              {tab.label} ({summary?.[tab.value].count ?? 0})
            </button>
          ))}
        </div>
        <label className="ad-ac-offer">
          <span className="ad-muted">Offer code in message</span>
          <input className="ad-input" placeholder="Optional, e.g. COMEBACK10" value={offer} onChange={(e) => setOffer(e.target.value)} />
        </label>
      </div>

      {(error || loadError) && <p className="ad-alert">{error || loadError}</p>}

      <div className="ad-card ad-table-wrap">
        <table className="ad-table ad-table-cards">
          <thead>
            <tr>
              <th>Shopper</th>
              <th>Cart</th>
              <th>Value</th>
              <th>When</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(data?.items || []).map((cart) => (
              <tr key={cart._id}>
                <td data-label="Shopper">
                  <strong>{`${cart.firstName} ${cart.lastName}`.trim() || "Guest"}</strong>
                  <div className="ad-small">
                    <a href={`tel:+91${cart.phone}`}>+91 {cart.phone}</a>
                    {cart.email && <> · {cart.email}</>}
                  </div>
                  {(cart.city || cart.pincode) && (
                    <div className="ad-small ad-muted">{[cart.city, cart.state, cart.pincode].filter(Boolean).join(", ")}</div>
                  )}
                </td>
                <td data-label="Cart">
                  <ul className="ad-ac-items">
                    {cart.items.map((item, index) => (
                      <li key={index}>
                        {item.image ? (
                          <img src={assetUrl(item.image)} alt="" className="ad-thumb" />
                        ) : (
                          <span className="ad-thumb ad-thumb-empty" />
                        )}
                        <span>
                          {item.slug ? (
                            <a href={`/product/${item.slug}`} target="_blank" rel="noreferrer">
                              {item.name}
                            </a>
                          ) : (
                            item.name
                          )}
                          <small className="ad-muted">
                            {item.color && `${item.color} · `}× {item.quantity}
                          </small>
                        </span>
                      </li>
                    ))}
                  </ul>
                  {cart.couponCode && <small className="ad-muted">Coupon: {cart.couponCode}</small>}
                </td>
                <td data-label="Value">
                  <strong>{rupees(status === "recovered" ? cart.recoveredTotal : cart.subtotal)}</strong>
                </td>
                <td data-label="When">
                  {status === "recovered" ? (
                    <>
                      Ordered {timeAgo(cart.recoveredAt)}
                      {cart.recoveredOrder && (
                        <div className="ad-small">
                          <Link to={`/admin/orders/${cart.recoveredOrder._id}`}>{cart.recoveredOrder.orderNumber}</Link>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {timeAgo(cart.lastActivityAt)}
                      <div className="ad-small ad-muted">{formatDate(cart.lastActivityAt, true)}</div>
                      {cart.contactCount > 0 && (
                        <div className="ad-small ad-muted">
                          Messaged {cart.contactCount}× · last {timeAgo(cart.contactedAt)}
                        </div>
                      )}
                    </>
                  )}
                </td>
                <td data-label="">
                  <div className="ad-ac-actions">
                    {status !== "recovered" && (
                      <>
                        <a
                          className="ad-btn ad-btn-sm ad-ac-wa"
                          href={whatsappLink(cart, { storeName, offer })}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setStatus(cart, "contacted")}
                        >
                          <MessageCircle size={15} /> WhatsApp
                        </a>
                        <a
                          className="ad-btn ad-btn-ghost ad-btn-sm"
                          href={`tel:+91${cart.phone}`}
                          onClick={() => setStatus(cart, "contacted")}
                        >
                          <Phone size={15} /> Call
                        </a>
                        {status === "open" && (
                          <button type="button" className="ad-link" onClick={() => setStatus(cart, "contacted")}>
                            Mark contacted
                          </button>
                        )}
                        {status === "dismissed" ? (
                          <button type="button" className="ad-link" onClick={() => setStatus(cart, "open")}>
                            Move back to follow up
                          </button>
                        ) : (
                          <button type="button" className="ad-link" onClick={() => setStatus(cart, "dismissed")}>
                            Dismiss
                          </button>
                        )}
                      </>
                    )}
                    <button type="button" className="ad-link-danger" onClick={() => remove(cart)}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && !data.items.length && (
          <div className="ad-empty ad-pad">
            <strong>{status === "open" ? "Nobody to follow up right now" : "Nothing here yet"}</strong>
            <p className="ad-muted">
              Shoppers who type their mobile number at checkout but don&apos;t order show up here after{" "}
              {settings?.abandonAfterMinutes || 15} minutes.
            </p>
          </div>
        )}
      </div>
      <Pager data={data} page={page} onPage={(p) => update({ page: String(p) })} />
    </>
  );
}
