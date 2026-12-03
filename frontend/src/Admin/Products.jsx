import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { api, assetUrl } from "../api/client";
import { Pager, PageHead } from "./shared";
import { useApi } from "./useApi";
import { rupees } from "../utils/format";

export default function Products() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page")) || 1;
  const search = params.get("search") || "";
  const status = params.get("status") || "";
  const [query, setQuery] = useState(search);
  const [error, setError] = useState("");
  const { data, error: loadError, reload } = useApi("/products/admin/all", { page, search, status });

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  const remove = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? Old orders keep their copy of it.`)) return;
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
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ search: query.trim() });
          }}
        >
          <input className="ad-input" placeholder="Search products" value={query} onChange={(e) => setQuery(e.target.value)} />
        </form>
        <select className="ad-input" value={status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">All</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
        </select>
        <Link to="/admin/products/new" className="ad-btn">
          <Plus size={16} /> Add product
        </Link>
      </PageHead>

      {(error || loadError) && <p className="ad-alert">{error || loadError}</p>}
      <div className="ad-card ad-table-wrap">
        <table className="ad-table ad-table-cards">
          <thead>
            <tr>
              <th />
              <th>Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(data?.items || []).map((product) => (
              <tr key={product.id}>
                <td data-label="">{product.images[0] ? <img src={assetUrl(product.images[0])} alt="" className="ad-thumb" /> : <span className="ad-thumb ad-thumb-empty" />}</td>
                <td data-label="Product">
                  <Link to={`/admin/products/${product.id}`}>{product.name}</Link>
                  <small>
                    {product.vehicleType}
                    {product.featured && " · Featured"}
                    {product.sku && ` · ${product.sku}`}
                  </small>
                </td>
                <td data-label="Category">{product.category?.name || "—"}</td>
                <td data-label="Price">
                  {rupees(product.price)}
                  {product.compareAtPrice > 0 && <small>MRP {rupees(product.compareAtPrice)}</small>}
                </td>
                <td data-label="Stock" className={product.stock === 0 ? "ad-bad" : product.stock <= 5 ? "ad-warn" : ""}>{product.stock}</td>
                <td data-label="Status">
                  <span className={`ad-pill ${product.status === "active" ? "ad-pill-delivered" : "ad-pill-expired"}`}>{product.status}</span>
                </td>
                <td data-label="" className="ad-actions">
                  <Link to={`/admin/products/${product.id}`}>Edit</Link>
                  <button type="button" className="ad-link-danger" onClick={() => remove(product)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && !data.items.length && <p className="ad-muted ad-pad">No products yet. Add your first one.</p>}
      </div>
      <Pager data={data} page={page} onPage={(p) => update({ page: String(p) })} />
    </>
  );
}
