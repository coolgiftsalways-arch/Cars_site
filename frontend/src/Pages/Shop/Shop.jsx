import usePageMeta from "../../hooks/usePageMeta";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal } from "lucide-react";

import ProductCard from "../../components/ProductCard";
import { api } from "../../api/client";

import "../../Style/Shop.css";

// ==========================================
// SORT OPTIONS
// ==========================================

const SORTS = [
  // "" = the order set in Admin → Products (drag / Sr no).
  { value: "", label: "Recommended" },
  { value: "newest", label: "Newest First" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
];

export default function Shop() {
  usePageMeta("Shop All", "Browse every bike, car and cycle accessory in one place, with UPI and Cash on Delivery options.");
  const [params, setParams] = useSearchParams();

  const sort = params.get("sort") || "";
  const search = params.get("search") || "";
  const page = Number(params.get("page")) || 1;

  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState(search);

  const searchRef = useRef(null);

  // ==========================================
  // SYNC SEARCH WITH URL
  // ==========================================

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery(search);
  }, [search]);

  useEffect(() => {
    if (params.get("focus") === "search") {
      searchRef.current?.focus();
    }
  }, [params]);

  // ==========================================
  // UPDATE URL FILTERS
  // ==========================================

  const update = (changes) => {
    const next = new URLSearchParams(params);

    next.delete("focus");

    Object.entries(changes).forEach(([key, value]) => {
      if (value !== "" && value !== null && value !== undefined) {
        next.set(key, String(value));
      } else {
        next.delete(key);
      }
    });

    if (!("page" in changes)) {
      next.delete("page");
    }

    setParams(next);
  };

  // ==========================================
  // FETCH PRODUCTS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError("");

    setResult(null);

    api("/products", {
      query: {
        sort,
        search,
        page,
        limit: 12,
      },
      signal: controller.signal,
    })
      .then((data) => {
        setResult(data);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      });

    return () => controller.abort();
  }, [sort, search, page]);

  // ==========================================
  // SEARCH SUBMIT
  // ==========================================

  const handleSearch = (event) => {
    event.preventDefault();

    update({
      search: query.trim(),
    });
  };

  // ==========================================
  // CLEAR FILTERS
  // ==========================================

  const clearFilters = () => {
    setQuery("");
    setParams({});
  };

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div className="sf-page">
      {/* PAGE HEADER */}

      <header className="sf-page-head">
        <span className="sf-kicker">STORE / ALL PRODUCTS</span>

        <h1 className="sf-title">
          {search ? `Results for "${search}"` : "Explore Our Gadgets"}
        </h1>

        <p className="sf-muted">
          Discover smart gadgets, innovative accessories and everyday
          essentials.
        </p>
      </header>

      {/* SEARCH + SORT */}

      <div className="sf-filters">
        {/* SEARCH */}

        <form className="sf-search" role="search" onSubmit={handleSearch}>
          <Search size={17} />

          <input
            ref={searchRef}
            type="search"
            placeholder="Search gadgets and products..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search products"
          />

          {query && (
            <button
              type="button"
              className="sf-search-clear"
              onClick={() => {
                setQuery("");
                update({ search: "" });
              }}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </form>

        {/* SORT FILTER */}

        <div className="sf-sort-control">
          <SlidersHorizontal size={17} />

          <select
            className="sf-select"
            value={sort}
            onChange={(e) => update({ sort: e.target.value })}
            aria-label="Sort products"
          >
            {SORTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ERROR */}

      {error && <p className="sf-alert">{error}</p>}

      {/* LOADING */}

      {!result && !error && (
        <div className="sf-grid pc-grid">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="sf-card sf-skeleton" />
          ))}
        </div>
      )}

      {/* PRODUCTS */}

      {result?.items?.length > 0 && (
        <>
          <div className="sf-results-header">
            <p className="sf-muted sf-count">
              Showing {result.items.length} of {result.total} products
            </p>
          </div>

          <div className="sf-grid pc-grid">
            {result.items.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={(page - 1) * 12 + index}
              />
            ))}
          </div>

          {/* PAGINATION */}

          {result.pages > 1 && (
            <div className="sf-pager">
              <button
                type="button"
                className="sf-btn sf-btn-ghost"
                disabled={page <= 1}
                onClick={() => update({ page: page - 1 })}
              >
                Previous
              </button>

              <span>
                Page {page} of {result.pages}
              </span>

              <button
                type="button"
                className="sf-btn sf-btn-ghost"
                disabled={page >= result.pages}
                onClick={() => update({ page: page + 1 })}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* EMPTY STATE */}

      {result && result.items.length === 0 && (
        <div className="sf-empty">
          <Search size={35} />

          <h2>No products found</h2>

          <p>
            We couldn't find any products matching your search. Try another
            keyword.
          </p>

          <button
            type="button"
            className="sf-btn sf-btn-ghost"
            onClick={clearFilters}
          >
            View All Products
          </button>
        </div>
      )}
    </div>
  );
}
