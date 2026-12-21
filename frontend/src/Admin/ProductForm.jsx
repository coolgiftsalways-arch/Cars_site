import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, X } from "lucide-react";
import { api, assetUrl } from "../api/client";
import { PageHead } from "./shared";

const EMPTY = {
  name: "",
  slug: "",
  sku: "",
  brand: "",
  shortDescription: "",
  description: "",
  category: "",
  vehicleType: "", // must be chosen: decides which shop page shows it
  price: "",
  compareAtPrice: "",
  stock: "",
  colors: "",
  features: "",
  tags: "",
  featured: false,
  status: "active",
  images: [],
  videos: [],
};

// Current photos or videos with move left / right and remove buttons.
function MediaList({ field, items, onMove, onRemove }) {
  if (!items.length) return null;
  return (
    <div className="ad-images">
      {items.map((src, index) => (
        <figure key={src}>
          {field === "videos" ? <video src={assetUrl(src)} muted controls preload="metadata" /> : <img src={assetUrl(src)} alt="" />}
          {index === 0 && field === "images" && <figcaption>Main</figcaption>}
          <div>
            <button type="button" disabled={index === 0} onClick={() => onMove(field, index, -1)} aria-label="Move left">
              <ArrowLeft size={14} />
            </button>
            <button type="button" disabled={index === items.length - 1} onClick={() => onMove(field, index, 1)} aria-label="Move right">
              <ArrowRight size={14} />
            </button>
            <button type="button" onClick={() => onRemove(field, src)} aria-label="Remove">
              <X size={14} />
            </button>
          </div>
        </figure>
      ))}
    </div>
  );
}

const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const sizeText = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);

// Files picked but not saved yet: shown straight away, each with a remove button.
function PendingList({ kind, items, onRemove }) {
  if (!items.length) return null;
  return (
    <div className="ad-images ad-pending">
      {items.map((item) => {
        const tooBig = kind === "videos" && item.file.size > MAX_VIDEO_BYTES;
        return (
          <figure key={item.url} className={tooBig ? "is-bad" : ""} title={item.file.name}>
            {kind === "videos" ? <video src={item.url} muted controls preload="metadata" /> : <img src={item.url} alt="" />}
            <figcaption className="ad-new-badge">{tooBig ? "Too big" : "New"}</figcaption>
            <span className="ad-pending-size">{sizeText(item.file.size)}</span>
            <div>
              <button type="button" onClick={() => onRemove(item)} aria-label={`Remove ${item.file.name}`}>
                <X size={14} />
              </button>
            </div>
          </figure>
        );
      })}
    </div>
  );
}

// A fresh form on every visit (also after saving, which comes back to a blank "Add product").
export default function ProductForm() {
  const location = useLocation();
  return <ProductFormPage key={location.key} />;
}

function ProductFormPage() {
  const { id } = useParams();
  const location = useLocation();
  const justSaved = location.state?.justSaved; // { id, name, slug, status, created }
  const isNew = !id;
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  // Picked files with a preview URL each: [{ file, url }].
  const [files, setFiles] = useState([]);
  const [videoFiles, setVideoFiles] = useState([]);
  const pendingRef = useRef([]);
  useEffect(() => {
    pendingRef.current = [...files, ...videoFiles];
  }, [files, videoFiles]);
  // Free the preview URLs when leaving the page.
  useEffect(() => () => pendingRef.current.forEach((item) => URL.revokeObjectURL(item.url)), []);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/categories/admin/all")
      .then((data) => setCategories(data.items))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    if (isNew) return;
    api(`/products/admin/${id}`)
      .then((product) => {
        setForm({
          ...EMPTY,
          ...product,
          category: product.category?.id || "",
          compareAtPrice: product.compareAtPrice || "",
          colors: product.colors.join(", "),
          features: product.features.join("\n"),
          tags: product.tags.join(", "),
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const set = (field) => (event) =>
    setForm({ ...form, [field]: event.target.type === "checkbox" ? event.target.checked : event.target.value });

  // Reorder / remove items in form.images or form.videos.
  const move = (field, index, by) => {
    const list = [...form[field]];
    const [item] = list.splice(index, 1);
    list.splice(index + by, 0, item);
    setForm({ ...form, [field]: list });
  };
  const removeMedia = (field, src) => setForm({ ...form, [field]: form[field].filter((item) => item !== src) });

  // Add picked files to the list (picking again adds more instead of replacing).
  const pick = (setList) => (event) => {
    const picked = [...event.target.files].map((file) => ({ file, url: URL.createObjectURL(file) }));
    setList((list) => [...list, ...picked]);
    event.target.value = ""; // lets the same file be picked again after removing it
  };
  const unpick = (setList) => (item) => {
    URL.revokeObjectURL(item.url);
    setList((list) => list.filter((entry) => entry !== item));
  };
  const clearPicked = () => {
    [...files, ...videoFiles].forEach((item) => URL.revokeObjectURL(item.url));
    setFiles([]);
    setVideoFiles([]);
  };

  const tooBigVideo = videoFiles.find((item) => item.file.size > MAX_VIDEO_BYTES)?.file;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");

    const body = new FormData();
    const fields = {
      ...form,
      slug: form.slug || "",
      price: String(form.price || 0),
      compareAtPrice: String(form.compareAtPrice || 0),
      stock: String(form.stock || 0),
      featured: String(form.featured),
      // Features: one per line.
      features: form.features
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .join("\n"),
      images: form.images.join("\n"), // images to keep, in order
      videos: form.videos.join("\n"), // videos to keep, in order
    };
    if (!fields.slug) delete fields.slug;
    ["id", "inStock", "rating", "numReviews"].forEach((key) => delete fields[key]);
    Object.entries(fields).forEach(([key, value]) => body.append(key, value));
    files.forEach((item) => body.append("images", item.file));
    videoFiles.forEach((item) => body.append("videos", item.file));

    try {
      const product = await api(isNew ? "/products" : `/products/${id}`, { method: isNew ? "POST" : "PATCH", body });
      clearPicked();
      // Back to a blank form, ready for the next product.
      navigate("/admin/products/new", {
        state: {
          justSaved: { id: product.id, name: product.name, slug: product.slug, status: product.status, created: isNew },
        },
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  if (loading) return <p className="ad-muted">Loading…</p>;

  return (
    <>
      <PageHead title={isNew ? "Add product" : form.name || "Edit product"}>
        {!isNew && form.status === "active" && (
          <a href={`/product/${form.slug}`} target="_blank" rel="noreferrer" className="ad-btn ad-btn-ghost">
            View in store
          </a>
        )}
        <Link to="/admin/products" className="ad-btn ad-btn-ghost">
          Back
        </Link>
      </PageHead>

      {justSaved && isNew && (
        <div className="ad-ok ad-saved-banner">
          <CheckCircle2 size={18} />
          <span>
            <strong>{justSaved.name}</strong> {justSaved.created ? "added" : "updated"}. The form is clear: add the next product below.
          </span>
          <span className="ad-saved-links">
            <Link to={`/admin/products/${justSaved.id}`}>Edit it</Link>
            {justSaved.status === "active" && (
              <a href={`/product/${justSaved.slug}`} target="_blank" rel="noreferrer">
                View in store
              </a>
            )}
            <Link to="/admin/products">All products</Link>
          </span>
        </div>
      )}

      <form className="ad-two" onSubmit={submit}>
        <div className="ad-stack">
          <section className="ad-card ad-form">
            <label>
              Name
              <input required value={form.name} onChange={set("name")} />
            </label>
            <label>
              Short description (shown on cards and at the top of the page)
              <input value={form.shortDescription} maxLength={300} onChange={set("shortDescription")} />
            </label>
            <label>
              Full description
              <textarea rows={7} value={form.description} onChange={set("description")} />
            </label>
            <label>
              Features (one per line)
              <textarea rows={4} value={form.features} onChange={set("features")} />
            </label>
          </section>

          <section className="ad-card ad-form">
            <h2>Images</h2>
            <MediaList field="images" items={form.images} onMove={move} onRemove={removeMedia} />
            <label>
              Add images (JPG, PNG, WebP · max 5 MB each · up to 8 at a time)
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={pick(setFiles)} />
            </label>
            <PendingList kind="images" items={files} onRemove={unpick(setFiles)} />
            {files.length > 0 && <p className="ad-muted">{files.length} new image(s) will upload when you save.</p>}
          </section>

          <section className="ad-card ad-form">
            <h2>Videos</h2>
            <MediaList field="videos" items={form.videos} onMove={move} onRemove={removeMedia} />
            <label>
              Add videos (MP4, WebM or MOV · max 100 MB each · up to 3 at a time)
              <input type="file" accept="video/mp4,video/webm,video/quicktime" multiple onChange={pick(setVideoFiles)} />
            </label>
            <PendingList kind="videos" items={videoFiles} onRemove={unpick(setVideoFiles)} />
            {videoFiles.length > 0 && (
              <p className={tooBigVideo ? "ad-alert" : "ad-muted"}>
                {tooBigVideo
                  ? `"${tooBigVideo.name}" is over 100 MB. Remove it, then compress it (e.g. with HandBrake) or pick a shorter clip.`
                  : `${videoFiles.length} new video(s) will upload when you save. Big videos can take a minute.`}
              </p>
            )}
            <p className="ad-muted">Videos show in the product gallery after the photos. Short clips (under 30 seconds, MP4) load fastest.</p>
          </section>
        </div>

        <div className="ad-stack">
          <section className="ad-card ad-form">
            <div className="ad-row-2">
              <label>
                Price (₹)
                <input required type="number" min="1" step="1" value={form.price} onChange={set("price")} />
              </label>
              <label>
                MRP / compare-at (₹)
                <input type="number" min="0" step="1" value={form.compareAtPrice} onChange={set("compareAtPrice")} />
              </label>
            </div>
            <label>
              Stock
              <input required type="number" min="0" step="1" value={form.stock} onChange={set("stock")} />
            </label>
            <label>
              Status
              <select value={form.status} onChange={set("status")}>
                <option value="active">Active (visible in store)</option>
                <option value="draft">Draft (hidden)</option>
              </select>
            </label>
            <label className="ad-check">
              <input type="checkbox" checked={form.featured} onChange={set("featured")} /> Featured on the home page
            </label>
          </section>

          <section className="ad-card ad-form">
            <label>
              Shows on which page?
              <select required value={form.vehicleType} onChange={set("vehicleType")}>
                <option value="" disabled>
                  Choose…
                </option>
                <option value="bike">Bikes page only</option>
                <option value="car">Cars page only</option>
                <option value="cycle">Cycles page only</option>
                <option value="universal">All pages (Bikes, Cars and Cycles)</option>
                <option value="gadget">Shop page only (not for a vehicle)</option>
              </select>
            </label>
            <p className="ad-muted ad-hint">
              {form.vehicleType === "universal"
                ? "Universal: this product appears on the Bikes, Cars and Cycles pages. Pick one page if it only fits one vehicle."
                : form.vehicleType === "gadget"
                  ? "Shows only in the Shop (and on the home page if featured), not on the Bikes, Cars or Cycles pages. For desk gadgets, gifts and the like."
                : form.vehicleType
                  ? `Appears on the ${form.vehicleType === "bike" ? "Bikes" : form.vehicleType === "car" ? "Cars" : "Cycles"} page (and in the Shop).`
                  : "Motorcycle parts → Bikes page. Car parts → Cars page. Only choose All pages if it fits every vehicle."}
            </p>
            <label>
              Category
              <select value={form.category} onChange={set("category")}>
                <option value="">None</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Colours (comma separated)
              <input value={form.colors} placeholder="Black, Silver" onChange={set("colors")} />
            </label>
            <div className="ad-row-2">
              <label>
                Brand
                <input value={form.brand} onChange={set("brand")} />
              </label>
              <label>
                SKU
                <input value={form.sku} onChange={set("sku")} />
              </label>
            </div>
            <label>
              Tags (comma separated, help search)
              <input value={form.tags} onChange={set("tags")} />
            </label>
            <label>
              URL slug (blank = from the name)
              <input value={form.slug} onChange={set("slug")} />
            </label>
          </section>

          {error && <p className="ad-alert">{error}</p>}
          <button className="ad-btn" disabled={busy || Boolean(tooBigVideo)}>
            {busy ? (videoFiles.length ? "Uploading video…" : "Saving…") : isNew ? "Create product" : "Save changes"}
          </button>
        </div>
      </form>
    </>
  );
}
