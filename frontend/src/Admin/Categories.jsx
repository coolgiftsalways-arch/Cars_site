import { useState } from "react";
import { api, assetUrl } from "../api/client";
import { PageHead } from "./shared";
import { useApi } from "./useApi";

const EMPTY = { name: "", slug: "", description: "", vehicleType: "universal", sortOrder: 0, active: true };

export default function Categories() {
  const { data, error: loadError, reload } = useApi("/categories/admin/all");
  const [editing, setEditing] = useState(null); // null = closed, {} = new
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const open = (category) => {
    setError("");
    setFile(null);
    setEditing(category ? { ...EMPTY, ...category } : { ...EMPTY });
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const body = new FormData();
    ["name", "slug", "description", "vehicleType", "sortOrder"].forEach((key) => body.append(key, String(editing[key] ?? "")));
    body.append("active", String(editing.active));
    if (file) body.append("image", file);
    try {
      await api(editing._id ? `/categories/${editing._id}` : "/categories", { method: editing._id ? "PATCH" : "POST", body });
      setEditing(null);
      reload();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  const remove = async (category) => {
    if (!window.confirm(`Delete "${category.name}"?`)) return;
    try {
      await api(`/categories/${category._id}`, { method: "DELETE" });
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const set = (field) => (e) => setEditing({ ...editing, [field]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  return (
    <>
      <PageHead title="Categories" subtitle="Groups shoppers can browse by.">
        <button type="button" className="ad-btn" onClick={() => open(null)}>
          Add category
        </button>
      </PageHead>
      {(error || loadError) && !editing && <p className="ad-alert">{error || loadError}</p>}

      {editing && (
        <form className="ad-card ad-form ad-narrow" onSubmit={save}>
          <h2>{editing._id ? `Edit ${editing.name}` : "New category"}</h2>
          <label>
            Name
            <input required value={editing.name} onChange={set("name")} />
          </label>
          <div className="ad-row-2">
            <label>
              Vehicle
              <select value={editing.vehicleType} onChange={set("vehicleType")}>
                <option value="bike">Bike</option>
                <option value="car">Car</option>
                <option value="cycle">Cycle</option>
                <option value="universal">Universal</option>
                <option value="gadget">Gadget (Shop only)</option>
              </select>
            </label>
            <label>
              Sort order
              <input type="number" value={editing.sortOrder} onChange={set("sortOrder")} />
            </label>
          </div>
          <label>
            Description
            <textarea rows={3} value={editing.description} onChange={set("description")} />
          </label>
          <label>
            URL slug (blank = from the name)
            <input value={editing.slug} onChange={set("slug")} />
          </label>
          <label>
            Image
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => setFile(e.target.files[0] || null)} />
          </label>
          <label className="ad-check">
            <input type="checkbox" checked={editing.active} onChange={set("active")} /> Visible in the store
          </label>
          {error && <p className="ad-alert">{error}</p>}
          <div className="ad-row">
            <button className="ad-btn" disabled={busy}>
              {busy ? "Saving…" : "Save"}
            </button>
            <button type="button" className="ad-btn ad-btn-ghost" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="ad-card ad-table-wrap">
        <table className="ad-table ad-table-cards">
          <thead>
            <tr>
              <th />
              <th>Name</th>
              <th>Vehicle</th>
              <th>Products</th>
              <th>Visible</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(data?.items || []).map((category) => (
              <tr key={category._id}>
                <td data-label="">{category.image ? <img src={assetUrl(category.image)} alt="" className="ad-thumb" /> : <span className="ad-thumb ad-thumb-empty" />}</td>
                <td data-label="Name">
                  {category.name}
                  <small>/{category.slug}</small>
                </td>
                <td data-label="Vehicle">{category.vehicleType}</td>
                <td data-label="Products">{category.productCount}</td>
                <td data-label="Visible">{category.active ? "Yes" : "Hidden"}</td>
                <td data-label="" className="ad-actions">
                  <button type="button" className="ad-link" onClick={() => open(category)}>
                    Edit
                  </button>
                  <button type="button" className="ad-link-danger" onClick={() => remove(category)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && !data.items.length && <p className="ad-muted ad-pad">No categories yet.</p>}
      </div>
    </>
  );
}
