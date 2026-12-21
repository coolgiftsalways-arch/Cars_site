// Admin → Products: everything in the store, in shop order.
// Drag ⠿ (or type a Sr no) to change the order products appear in the shop.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Eye, GripVertical, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { api, assetUrl } from "../api/client";
import { PageHead } from "./shared";
import { useApi } from "./useApi";
import { rupees } from "../utils/format";

const LOW_STOCK = 5;
const PAGE_OF = { bike: "Bikes page", car: "Cars page", cycle: "Cycles page", universal: "All pages", gadget: "Shop only" };

// Rows only move up and down while dragging.
const lockToVertical = ({ transform }) => ({ ...transform, x: 0 });

// One draggable row. children gets the props for the drag handle.
function SortableRow({ id, disabled, children }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    position: "relative",
    zIndex: isDragging ? 5 : undefined,
  };
  return (
    <tr ref={setNodeRef} style={style} className={isDragging ? "is-dragging" : undefined}>
      {children({ handleRef: setActivatorNodeRef, handleProps: { ...attributes, ...listeners } })}
    </tr>
  );
}

function stockPill(stock) {
  if (stock <= 0) return ["Out of stock", "bad"];
  return [`${stock} unit${stock === 1 ? "" : "s"}`, stock <= LOW_STOCK ? "warn" : "ok"];
}

export default function Products() {
  const [params, setParams] = useSearchParams();
  const search = params.get("search") || "";
  const status = params.get("status") || "";
  const [query, setQuery] = useState(search);
  const [error, setError] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [pending, setPending] = useState(null); // new order shown while it saves
  const noteTimer = useRef(null);
  useEffect(() => () => clearTimeout(noteTimer.current), []);

  // All products, in shop order (filters are applied here so Sr no stays the real shop position).
  const { data, error: loadError, reload } = useApi("/products/admin/all", { limit: 1000 });
  const all = useMemo(() => pending || data?.items || [], [pending, data]);
  const positionOf = useMemo(() => new Map(all.map((p, index) => [p.id, index + 1])), [all]);

  const shown = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter((p) => {
      if (status && p.status !== status) return false;
      const hay = [p.name, p.slug, p.sku, p.brand, p.category?.name, p.vehicleType, ...(p.tags || [])].join(" ").toLowerCase();
      return words.every((word) => hay.includes(word));
    });
  }, [all, search, status]);
  const locked = Boolean(search || status);

  const counts = useMemo(
    () => ({
      total: all.length,
      active: all.filter((p) => p.status === "active").length,
      low: all.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK).length,
      out: all.filter((p) => p.stock <= 0).length,
    }),
    [all],
  );

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const saveOrder = async (next) => {
    setPending(next); // show it straight away
    setError("");
    setOrderNote("Saving order…");
    clearTimeout(noteTimer.current);
    try {
      await api("/products/admin/order", { method: "PUT", body: { ids: next.map((p) => p.id) } });
      await reload();
      setOrderNote("✓ Order saved. The shop now shows products in this order.");
      noteTimer.current = setTimeout(() => setOrderNote(""), 3500);
    } catch (err) {
      setOrderNote("");
      setError(`Couldn't save the order: ${err.message}`);
      await reload();
    }
    setPending(null);
  };

  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const from = all.findIndex((p) => p.id === active.id);
    const to = all.findIndex((p) => p.id === over.id);
    if (from >= 0 && to >= 0) saveOrder(arrayMove(all, from, to));
  };

  // Sr no typed in the table: move the product to that place.
  const savePosition = (product, value) => {
    const wanted = Number.parseInt(value, 10);
    const from = all.findIndex((p) => p.id === product.id);
    if (!Number.isFinite(wanted) || from < 0) return;
    const to = Math.min(Math.max(wanted, 1), all.length) - 1;
    if (to !== from) saveOrder(arrayMove(all, from, to));
  };

  const remove = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? Old orders keep their copy of it.`)) return;
    setError("");
    try {
      await api(`/products/${product.id}`, { method: "DELETE" });
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <PageHead title="Products" subtitle="Everything listed in your store.">
        <Link to="/admin/products/new" className="ad-btn">
          <Plus size={16} /> Add product
        </Link>
      </PageHead>

      {data && (
        <div className="ad-prod-stats">
          <button type="button" className={!status ? "is-on" : ""} onClick={() => update({ status: "" })}>
            <strong>{counts.total}</strong> All products
          </button>
          <button type="button" className={status === "active" ? "is-on" : ""} onClick={() => update({ status: "active" })}>
            <strong>{counts.active}</strong> Active
          </button>
          <button type="button" className={status === "draft" ? "is-on" : ""} onClick={() => update({ status: "draft" })}>
            <strong>{counts.total - counts.active}</strong> Drafts
          </button>
          <span className={counts.low ? "is-warn" : ""}>
            <strong>{counts.low}</strong> Low stock
          </span>
          <span className={counts.out ? "is-bad" : ""}>
            <strong>{counts.out}</strong> Out of stock
          </span>
        </div>
      )}

      <div className="ad-prod-tools">
        <form
          className="ad-search"
          onSubmit={(e) => {
            e.preventDefault();
            update({ search: query.trim() });
          }}
        >
          <Search size={16} />
          <input
            placeholder="Search name, SKU, category…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!e.target.value) update({ search: "" });
            }}
          />
        </form>
        <select className="ad-input" value={status} onChange={(e) => update({ status: e.target.value })} aria-label="Status">
          <option value="">All status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {(error || loadError) && <p className="ad-alert">{error || loadError}</p>}

      <div className="ad-card ad-table-wrap ad-prod-card">
        <p className={`ad-prod-hint ${orderNote.startsWith("✓") ? "is-ok" : ""}`}>
          {orderNote ||
            (locked
              ? "Clear the search and filters to drag products into a new order (typing a Sr no still works)."
              : "Drag ⠿ to change the order products appear in your shop, or type a Sr no.")}
        </p>
        <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[lockToVertical]} onDragEnd={onDragEnd}>
          <table className="ad-table ad-prod-table">
            <thead>
              <tr>
                <th colSpan={2}>Sr no · Product</th>
                <th>SKU / Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th className="ad-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              <SortableContext items={shown.map((p) => p.id)} strategy={verticalListSortingStrategy}>
                {shown.map((product) => {
                  const position = positionOf.get(product.id);
                  const [stockText, stockTone] = stockPill(product.stock);
                  return (
                    <SortableRow key={product.id} id={product.id} disabled={locked || Boolean(pending)}>
                      {({ handleRef, handleProps }) => (
                        <>
                          <td className="ad-prod-order">
                            <button
                              type="button"
                              ref={handleRef}
                              {...handleProps}
                              className="ad-drag"
                              disabled={locked}
                              title={locked ? "Clear search and filters to drag" : "Drag to reorder"}
                              aria-label={`Drag to move ${product.name}`}
                            >
                              <GripVertical size={18} />
                            </button>
                            <input
                              key={`${product.id}-${position}`}
                              className="ad-srno"
                              type="number"
                              min={1}
                              max={all.length}
                              defaultValue={position}
                              aria-label={`Sr no for ${product.name}`}
                              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                              onBlur={(e) => savePosition(product, e.target.value)}
                            />
                          </td>
                          <td className="ad-prod-main">
                            <Link to={`/admin/products/${product.id}`} className="ad-prod-name">
                              {product.images[0] ? (
                                <img src={assetUrl(product.images[0])} alt="" className="ad-thumb" />
                              ) : (
                                <span className="ad-thumb ad-thumb-empty" />
                              )}
                              <span>
                                <strong>
                                  {product.name}
                                  {product.featured && <Star size={13} className="ad-star" aria-label="Featured" />}
                                </strong>
                                <small>/{product.slug}</small>
                              </span>
                            </Link>
                          </td>
                          <td className="ad-prod-sku" data-label="SKU / Category">
                            <span>{product.sku || "—"}</span>
                            <small>{product.category?.name || "No category"}</small>
                            <span className={`ad-page-tag ad-page-${product.vehicleType}`} title="Which shop page shows it">
                              {PAGE_OF[product.vehicleType] || product.vehicleType}
                            </span>
                          </td>
                          <td className="ad-prod-price" data-label="Price">
                            <strong>{rupees(product.price)}</strong>
                            {product.compareAtPrice > 0 && <s>{rupees(product.compareAtPrice)}</s>}
                          </td>
                          <td data-label="Stock">
                            <span className={`ad-chip ad-chip-${stockTone}`}>{stockText}</span>
                          </td>
                          <td data-label="Status">
                            <span className={`ad-chip ${product.status === "active" ? "ad-chip-ok" : "ad-chip-off"}`}>
                              {product.status === "active" ? "Active" : "Draft"}
                            </span>
                          </td>
                          <td className="ad-prod-actions">
                            {product.status === "active" ? (
                              <a href={`/product/${product.slug}`} target="_blank" rel="noreferrer" className="ad-icon-btn" title="View in store" aria-label={`View ${product.name} in store`}>
                                <Eye size={16} />
                              </a>
                            ) : (
                              <span className="ad-icon-btn is-disabled" title="Drafts aren't in the store">
                                <Eye size={16} />
                              </span>
                            )}
                            <Link to={`/admin/products/${product.id}`} className="ad-icon-btn" title="Edit" aria-label={`Edit ${product.name}`}>
                              <Pencil size={16} />
                            </Link>
                            <button type="button" className="ad-icon-btn ad-icon-danger" onClick={() => remove(product)} title="Delete" aria-label={`Delete ${product.name}`}>
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </>
                      )}
                    </SortableRow>
                  );
                })}
              </SortableContext>
            </tbody>
          </table>
        </DndContext>
        {data && !all.length && <p className="ad-muted ad-pad">No products yet. Add your first one.</p>}
        {data && all.length > 0 && !shown.length && <p className="ad-muted ad-pad">No products match that search.</p>}
        {!data && !loadError && <p className="ad-muted ad-pad">Loading…</p>}
      </div>
    </>
  );
}
