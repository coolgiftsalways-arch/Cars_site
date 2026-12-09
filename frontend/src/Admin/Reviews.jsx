// Admin → Reviews: approve reviews from the product pages, hide or edit them,
// reply publicly, and add reviews customers sent on WhatsApp, Instagram or a call.
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, EyeOff, ImagePlus, MessageSquareReply, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { api, assetUrl } from "../api/client";
import Stars from "../components/Stars";
import { formatDate } from "../utils/format";
import { Pager, PageHead } from "./shared";
import { useApi } from "./useApi";

const TABS = [
  { value: "", label: "All" },
  { value: "pending", label: "Waiting for approval" },
  { value: "approved", label: "Published" },
  { value: "hidden", label: "Hidden" },
];

const SOURCES = {
  website: "Product page",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  call: "Phone call",
  email: "Email",
  other: "Other",
};

const STATUS_CHIP = {
  pending: ["ad-chip-warn", "Waiting"],
  approved: ["ad-chip-ok", "Published"],
  hidden: ["ad-chip-off", "Hidden"],
};

const MAX_PHOTOS = 4;

// Products for the dropdowns (loaded once).
function useProductOptions() {
  const [products, setProducts] = useState([]);
  useEffect(() => {
    api("/products/admin/all", { query: { limit: 1000 } })
      .then((data) => setProducts(data.items || []))
      .catch(() => setProducts([]));
  }, []);
  return products;
}

// ---------- add / edit review ----------

function ReviewModal({ review, products, onClose, onSaved }) {
  const editing = Boolean(review?.id);
  const [form, setForm] = useState(() => ({
    product: review?.product?.id || "",
    name: review?.name || "",
    city: review?.city || "",
    rating: review?.rating || 5,
    title: review?.title || "",
    comment: review?.comment || "",
    source: review?.source || "whatsapp",
    verifiedPurchase: editing ? review.verifiedPurchase : true,
    reply: review?.reply || "",
  }));
  const [kept, setKept] = useState(review?.images || []);
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = (field) => (event) =>
    setForm({ ...form, [field]: event.target.type === "checkbox" ? event.target.checked : event.target.value });

  const room = MAX_PHOTOS - kept.length - files.length;

  const addFiles = (event) => {
    const picked = [...event.target.files].slice(0, Math.max(0, room));
    const tooBig = picked.find((file) => file.size > 5 * 1024 * 1024);
    if (tooBig) setError(`"${tooBig.name}" is over 5 MB.`);
    else setFiles([...files, ...picked]);
    event.target.value = "";
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.product) return setError("Please choose the product.");
    setBusy(true);
    setError("");
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, String(value)));
    if (editing) body.append("keepImages", JSON.stringify(kept));
    files.forEach((file) => body.append("images", file));
    try {
      await api(editing ? `/reviews/${review.id}` : "/reviews", { method: editing ? "PATCH" : "POST", body });
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="ad-modal-backdrop" onMouseDown={onClose}>
      <form
        className="ad-modal ad-form"
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={submit}
      >
        <div className="ad-modal-head">
          <div>
            <span className="ad-kicker">{editing ? "Edit review" : "From WhatsApp, Instagram or a call"}</span>
            <h2 id="review-modal-title">{editing ? "Edit review" : "Add review"}</h2>
          </div>
          <button type="button" className="ad-icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <label>
          Product *
          <select required value={form.product} onChange={set("product")}>
            <option value="">Choose a product</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
                {product.status === "draft" ? " (draft)" : ""}
              </option>
            ))}
          </select>
        </label>

        <div className="ad-row-2">
          <label>
            Customer name *
            <input required maxLength={80} value={form.name} onChange={set("name")} placeholder="e.g. Rahul S." />
          </label>
          <label>
            City
            <input maxLength={60} value={form.city} onChange={set("city")} placeholder="e.g. Pune" />
          </label>
        </div>

        <div className="ad-row-2">
          <div className="ad-field">
            <span>Rating *</span>
            <div className="ad-rating-pick" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={form.rating === n}
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  className={n <= form.rating ? "is-on" : ""}
                  onClick={() => setForm({ ...form, rating: n })}
                >
                  <Star size={22} fill={n <= form.rating ? "currentColor" : "none"} />
                </button>
              ))}
              <em>{form.rating}/5</em>
            </div>
          </div>
          <label>
            Received via
            <select value={form.source} onChange={set("source")}>
              {Object.entries(SOURCES)
                .filter(([value]) => value !== "website" || form.source === "website")
                .map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
        </div>

        <label>
          Headline
          <input maxLength={120} value={form.title} onChange={set("title")} placeholder="e.g. Perfect fit on my Activa" />
        </label>

        <label>
          What they said
          <textarea rows={4} maxLength={2000} value={form.comment} onChange={set("comment")} placeholder="Paste their message here" />
        </label>

        <label className="ad-check">
          <input type="checkbox" checked={form.verifiedPurchase} onChange={set("verifiedPurchase")} />
          Verified buyer (they ordered from you)
        </label>

        <div className="ad-field">
          <span>
            Photos (up to {MAX_PHOTOS}) <small className="ad-muted">JPG, PNG or WebP, 5 MB each</small>
          </span>
          <div className="ad-photo-grid">
            {kept.map((url) => (
              <figure key={url}>
                <img src={assetUrl(url)} alt="" />
                <button type="button" aria-label="Remove photo" onClick={() => setKept(kept.filter((u) => u !== url))}>
                  <X size={14} />
                </button>
              </figure>
            ))}
            {previews.map((url, index) => (
              <figure key={url}>
                <img src={url} alt="" />
                <button type="button" aria-label="Remove photo" onClick={() => setFiles(files.filter((_, i) => i !== index))}>
                  <X size={14} />
                </button>
              </figure>
            ))}
            {room > 0 && (
              <label className="ad-photo-add">
                <ImagePlus size={22} />
                <span>Add</span>
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={addFiles} />
              </label>
            )}
          </div>
        </div>

        <label>
          Your public reply (optional)
          <textarea rows={2} maxLength={1000} value={form.reply} onChange={set("reply")} placeholder="Thank you Rahul! Ride safe 🙌" />
        </label>

        {error && <p className="ad-alert">{error}</p>}

        <div className="ad-modal-foot">
          <button type="button" className="ad-btn ad-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="ad-btn" disabled={busy}>
            {busy ? "Saving…" : editing ? "Save changes" : "Add review"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ---------- one review ----------

function ReviewCard({ review, onChange, onEdit, onError }) {
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState(review.reply);
  const [busy, setBusy] = useState(false);
  const [chipClass, chipLabel] = STATUS_CHIP[review.status] || STATUS_CHIP.approved;

  const patch = async (body, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      await api(`/reviews/${review.id}`, { method: "PATCH", body });
      setReplying(false);
      onChange();
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete ${review.name}'s review? This can't be undone.`)) return;
    try {
      await api(`/reviews/${review.id}`, { method: "DELETE" });
      onChange();
    } catch (err) {
      onError(err.message);
    }
  };

  return (
    <article className={`ad-card ad-rv ${review.status === "pending" ? "is-pending" : ""}`}>
      <div className="ad-rv-product">
        {review.product?.image ? (
          <img src={assetUrl(review.product.image)} alt="" className="ad-thumb" />
        ) : (
          <span className="ad-thumb ad-thumb-empty" />
        )}
        <div>
          {review.product ? (
            <a href={`/product/${review.product.slug}`} target="_blank" rel="noreferrer">
              {review.product.name}
            </a>
          ) : (
            <span className="ad-muted">Deleted product</span>
          )}
          <div className="ad-rv-chips">
            <span className={`ad-chip ${chipClass}`}>{chipLabel}</span>
            <span className="ad-chip">{SOURCES[review.source] || review.source}</span>
            {review.verifiedPurchase && <span className="ad-chip ad-chip-ok">Verified buyer</span>}
          </div>
        </div>
      </div>

      <div className="ad-rv-body">
        <div className="ad-rv-rating">
          <Stars value={review.rating} size={16} />
          <strong>{review.rating}.0</strong>
        </div>
        {review.title && <h3>{review.title}</h3>}
        {review.comment ? <p>{review.comment}</p> : <p className="ad-muted">No written comment.</p>}

        {review.images.length > 0 && (
          <div className="ad-rv-photos">
            {review.images.map((url) => (
              <a key={url} href={assetUrl(url)} target="_blank" rel="noreferrer">
                <img src={assetUrl(url)} alt="Customer photo" loading="lazy" />
              </a>
            ))}
          </div>
        )}

        <small className="ad-muted">
          <strong className="ad-rv-name">{review.name}</strong>
          {review.city && ` · ${review.city}`}
          {review.email && ` · ${review.email}`} · {formatDate(review.createdAt, true)}
        </small>

        {review.reply && !replying && (
          <div className="ad-rv-reply">
            <span>Your reply</span>
            <p>{review.reply}</p>
          </div>
        )}

        {replying && (
          <div className="ad-rv-reply-form ad-form">
            <textarea rows={2} maxLength={1000} autoFocus value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write a public reply…" />
            <div>
              <button type="button" className="ad-btn ad-btn-sm" disabled={busy} onClick={() => patch({ reply })}>
                {busy ? "Saving…" : "Post reply"}
              </button>
              <button type="button" className="ad-btn ad-btn-ghost ad-btn-sm" onClick={() => setReplying(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="ad-rv-actions">
        {review.status !== "approved" && (
          <button type="button" className="ad-btn ad-btn-sm" disabled={busy} onClick={() => patch({ status: "approved" })}>
            <Check size={15} /> Approve
          </button>
        )}
        {review.status !== "hidden" && (
          <button type="button" className="ad-btn ad-btn-ghost ad-btn-sm" disabled={busy} onClick={() => patch({ status: "hidden" })}>
            <EyeOff size={15} /> Hide
          </button>
        )}
        <button type="button" className="ad-btn ad-btn-ghost ad-btn-sm" onClick={() => setReplying(true)}>
          <MessageSquareReply size={15} /> {review.reply ? "Edit reply" : "Reply"}
        </button>
        <button type="button" className="ad-btn ad-btn-ghost ad-btn-sm" onClick={onEdit}>
          <Pencil size={15} /> Edit
        </button>
        <button type="button" className="ad-icon-btn ad-icon-danger" aria-label="Delete review" onClick={remove}>
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}

// ---------- page ----------

export default function Reviews() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page")) || 1;
  const status = params.get("status") || "";
  const rating = params.get("rating") || "";
  const product = params.get("product") || "";
  const search = params.get("search") || "";
  const [query, setQuery] = useState(search);
  const [modal, setModal] = useState(null); // null | {} (new) | review (edit)
  const [error, setError] = useState("");
  const products = useProductOptions();
  const { data, error: loadError, reload } = useApi("/reviews", { page, status, rating, product, search });
  const summary = data?.summary;

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  const approveAll = async () => {
    if (!window.confirm(`Publish all ${summary.pending} waiting reviews?`)) return;
    try {
      await api("/reviews/approve-all", { method: "POST" });
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <PageHead title="Reviews" subtitle="Approve reviews from your product pages, or add ones customers sent on WhatsApp, Instagram or a call.">
        {summary?.pending > 0 && (
          <button type="button" className="ad-btn ad-btn-ghost" onClick={approveAll}>
            <Check size={16} /> Approve all ({summary.pending})
          </button>
        )}
        <button type="button" className="ad-btn" onClick={() => setModal({})}>
          <Plus size={16} /> Add review
        </button>
      </PageHead>

      <div className="ad-tiles">
        <button type="button" className={`ad-tile ad-tile-btn ${summary?.pending ? "is-hot" : ""}`} onClick={() => update({ status: "pending" })}>
          <span>Waiting for approval</span>
          <strong>{summary?.pending ?? "—"}</strong>
          <small className="ad-muted">{summary?.pending ? "Not on the shop yet" : "All caught up"}</small>
        </button>
        <button type="button" className="ad-tile ad-tile-btn" onClick={() => update({ status: "approved" })}>
          <span>Published</span>
          <strong>{summary?.approved ?? "—"}</strong>
          <small className="ad-muted">Shown on product pages</small>
        </button>
        <div className="ad-tile is-accent">
          <span>Average rating</span>
          <strong>{summary ? (summary.average ? `${summary.average.toFixed(1)} ★` : "—") : "—"}</strong>
          <small className="ad-muted">From published reviews</small>
        </div>
        <button type="button" className="ad-tile ad-tile-btn" onClick={() => update({ status: "hidden" })}>
          <span>Hidden</span>
          <strong>{summary?.hidden ?? "—"}</strong>
          <small className="ad-muted">Kept, but not shown</small>
        </button>
      </div>

      <div className="ad-rv-bar">
        <div className="ad-ac-tabs" role="tablist">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={status === tab.value}
              className={`ad-btn ad-btn-sm ${status === tab.value ? "" : "ad-btn-ghost"}`}
              onClick={() => update({ status: tab.value })}
            >
              {tab.label}
              {tab.value && summary ? ` (${summary[tab.value]})` : ""}
            </button>
          ))}
        </div>
        <div className="ad-rv-filters">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              update({ search: query.trim() });
            }}
          >
            <input className="ad-input" placeholder="Search name, city, text" value={query} onChange={(e) => setQuery(e.target.value)} />
          </form>
          <select className="ad-input" value={product} onChange={(e) => update({ product: e.target.value })}>
            <option value="">All products</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select className="ad-input" value={rating} onChange={(e) => update({ rating: e.target.value })}>
            <option value="">All ratings</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {"★".repeat(n)} ({n})
              </option>
            ))}
          </select>
        </div>
      </div>

      {(error || loadError) && <p className="ad-alert">{error || loadError}</p>}

      <div className="ad-stack">
        {(data?.items || []).map((review) => (
          <ReviewCard key={review.id} review={review} onChange={reload} onEdit={() => setModal(review)} onError={setError} />
        ))}
        {data && !data.items.length && (
          <div className="ad-card ad-empty ad-pad">
            <Star size={28} />
            <strong>{status === "pending" ? "Nothing waiting for approval" : "No reviews here yet"}</strong>
            <p className="ad-muted">Got a nice message on WhatsApp or Instagram? Add it as a review with photos.</p>
            <button type="button" className="ad-btn ad-btn-sm" onClick={() => setModal({})}>
              <Plus size={15} /> Add review
            </button>
          </div>
        )}
      </div>

      <Pager data={data} page={page} onPage={(p) => update({ page: String(p) })} />

      {modal && (
        <ReviewModal
          review={modal}
          products={products}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            reload();
          }}
        />
      )}
    </>
  );
}
