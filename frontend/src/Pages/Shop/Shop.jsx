import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import ProductCard from "../../components/ProductCard";
import { api } from "../../api/client";
import { VEHICLES } from "../../utils/format";
import "../../Style/Shop.css";

const SORTS = [
  { value: "", label: "Recommended" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const vehicle = params.get("vehicle") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "";
  const search = params.get("search") || "";
  const page = Number(params.get("page")) || 1;

  const [categories, setCategories] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState(search);
  const searchRef = useRef(null);

  // Keep the search box in step with the URL.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery(search);
  }, [search]);
  useEffect(() => {
    if (params.get("focus") === "search") searchRef.current?.focus();
  }, [params]);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    next.delete("focus");
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  useEffect(() => {
    api("/categories", { query: { vehicleType: vehicle } })
      .then((data) => setCategories(data.items))
      .catch(() => setCategories([]));
  }, [vehicle]);

  useEffect(() => {
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset before a new request
    setError("");
    api("/products", { query: { vehicleType: vehicle, category, sort, search, page, limit: 12 }, signal: controller.signal })
      .then(setResult)
      .catch((err) => err.name !== "AbortError" && setError(err.message));
    return () => controller.abort();
  }, [vehicle, category, sort, search, page]);

  const title = VEHICLES.find((v) => v.value === vehicle && v.value)?.label || "All gear";

  return (
    <div className="sf-page">
      <header className="sf-page-head">
        <span className="sf-kicker">SHOP / {title.toUpperCase()}</span>
        <h1 className="sf-title">{search ? `“${search}”` : title}</h1>
      </header>

      <div className="sf-filters">
        <div className="sf-tabs" role="tablist" aria-label="Vehicle">
          {VEHICLES.map((v) => (
            <button
              key={v.label}
              type="button"
              role="tab"
              aria-selected={vehicle === v.value}
              className={vehicle === v.value ? "active" : ""}
              onClick={() => update({ vehicle: v.value, category: "" })}
            >
              {v.label}
            </button>
          ))}
        </div>

        <form
          className="sf-search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            update({ search: query.trim() });
          }}
        >
          <Search size={17} />
          <input ref={searchRef} type="search" placeholder="Search products" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search products" />
        </form>

        <select className="sf-select" value={category} onChange={(e) => update({ category: e.target.value })} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>

        <select className="sf-select" value={sort} onChange={(e) => update({ sort: e.target.value })} aria-label="Sort">
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="sf-alert">{error}</p>}

      {!result && !error ? (
        <div className="sf-grid">{Array.from({ length: 8 }, (_, i) => <div key={i} className="sf-card sf-skeleton" />)}</div>
      ) : result?.items.length ? (
        <>
          <p className="sf-muted sf-count">{result.total} product{result.total === 1 ? "" : "s"}</p>
          <div className="sf-grid pc-grid">
            {result.items.map((product, index) => (
              <ProductCard key={product.id} product={product} index={(page - 1) * 12 + index} />
            ))}
          </div>
          {result.pages > 1 && (
            <div className="sf-pager">
              <button type="button" className="sf-btn sf-btn-ghost" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>
                Previous
              </button>
              <span>
                Page {page} of {result.pages}
              </span>
              <button type="button" className="sf-btn sf-btn-ghost" disabled={page >= result.pages} onClick={() => update({ page: page + 1 })}>
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        result && (
          <div className="sf-empty">
            <p>No products match these filters.</p>
            <button type="button" className="sf-btn sf-btn-ghost" onClick={() => setParams({})}>
              Clear filters
            </button>
          </div>
        )
      )}
    </div>
  );
}
