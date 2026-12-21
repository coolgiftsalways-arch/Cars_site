import usePageMeta from "../hooks/usePageMeta";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  ShoppingCart,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

import "../Style/Cycles.css";
import { useCart } from "../context/CartContext";
import { categoriesOf, useShopActions, useStoreProducts } from "../hooks/useStoreProducts";
import PosterCard from "../components/PosterCard";

export default function Cycles() {
  usePageMeta("Cycle Accessories", "Cycle headlights, digital speedometers, tyre inflators and riding essentials in India.");
  const [activeCategory, setActiveCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const [currentPage, setCurrentPage] = useState(1);
  const [toast, setToast] = useState("");

  const { products: cycleProducts, error } = useStoreProducts({ vehicleType: "cycle" });
  const { count: cartCount } = useCart();
  const categories = categoriesOf(cycleProducts);
  const loading = cycleProducts === null;

  const productsPerPage = 8;

  const filteredProducts = useMemo(() => {
    let result =
      activeCategory === "All"
        ? [...(cycleProducts || [])]
        : (cycleProducts || []).filter(
            (product) => product.category === activeCategory,
          );

    if (sortBy === "low") {
      result.sort((a, b) => a.price - b.price);
    }

    if (sortBy === "high") {
      result.sort((a, b) => b.price - a.price);
    }

    if (sortBy === "rating") {
      result.sort((a, b) => b.rating - a.rating);
    }

    return result;
  }, [cycleProducts, activeCategory, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / productsPerPage),
  );

  const displayedProducts = filteredProducts.slice(
    (currentPage - 1) * productsPerPage,
    currentPage * productsPerPage,
  );

  const showToast = (message) => {
    setToast(message);

    setTimeout(() => {
      setToast("");
    }, 2200);
  };


  const { addToCart, buyNow } = useShopActions(showToast);

  const changeCategory = (category) => {
    setActiveCategory(category);
    setCurrentPage(1);
  };

  return (
    <main className="ag-cycles-page">
      {/* HERO SECTION */}

      <section className="ag-cycles-hero">
        <div className="ag-cycles-hero-content">
          <div className="ag-cycles-breadcrumb">
            <Link to="/">HOME</Link>
            <ChevronRight size={13} />
            <span>CYCLES</span>
          </div>

          <p className="ag-cycles-eyebrow">CYCLING COLLECTION / 003</p>

          <h1>
            RIDE
            <br />
            <span>BEYOND.</span>
          </h1>

          <p className="ag-cycles-description">
            Find your next adventure. Explore premium bicycles and cycling
            essentials designed for every road, every trail and every journey.
          </p>

          <a href="#cycle-products" className="ag-cycles-explore">
            EXPLORE COLLECTION
            <ChevronRight size={17} />
          </a>
        </div>

        <div className="ag-cycles-hero-visual">
          <img src="/Hero/cycle.webp" alt="Premium bicycle collection" />

          <div className="ag-cycles-hero-number">003</div>
        </div>

        <div className="ag-cycles-hero-bottom">
          <span>MADE FOR EVERY JOURNEY</span>
          <span>01 — 06</span>
        </div>
      </section>

      {/* COLLECTION */}

      <section className="ag-cycles-collection" id="cycle-products">
        <div className="ag-cycles-section-heading">
          <div>
            <p className="ag-cycles-eyebrow">THE CYCLING EDIT</p>

            <h2>
              OWN THE <span>RIDE.</span>
            </h2>
          </div>

          <p>
            From city streets to mountain trails. Discover your perfect ride.
          </p>
        </div>

        {/* FILTERS */}

        <div className="ag-cycles-toolbar">
          <div className="ag-cycles-filters">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={activeCategory === category ? "active" : ""}
                onClick={() => changeCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="ag-cycles-sort">
            <span>SORT BY</span>

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="featured">Featured</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        {/* PRODUCT COUNT */}

        <div className="ag-cycles-product-count">
          <span>SHOWING {displayedProducts.length} PRODUCTS</span>

          <span>{filteredProducts.length} RESULTS</span>
        </div>

        {/* PRODUCT GRID */}

        <div className="ag-cycles-grid pc-grid">
          {displayedProducts.map((product, index) => (
            <PosterCard key={product.id} item={product} index={index} onAdd={addToCart} onBuy={buyNow} />
          ))}
        </div>

        {/* EMPTY STATE */}

        {loading && (
          <div className="ag-cycles-empty">
            <h3>LOADING PRODUCTS…</h3>
          </div>
        )}

        {!loading && displayedProducts.length === 0 && (
          <div className="ag-cycles-empty">
            <h3>{error ? "COULDN'T LOAD PRODUCTS" : "NO PRODUCTS FOUND"}</h3>
            <p>
              {error ||
                (cycleProducts.length
                  ? "Try selecting another category."
                  : "No cycle products yet. Add them in the admin panel.")}
            </p>
            <button type="button" onClick={() => changeCategory("All")}>
              VIEW ALL PRODUCTS
            </button>
          </div>
        )}

        {/* PAGINATION */}

        {totalPages > 1 && (
          <div className="ag-cycles-pagination">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((page) => page - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>

            <span>
              {String(currentPage).padStart(2, "0")}
              <small> / </small>
              {String(totalPages).padStart(2, "0")}
            </span>

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((page) => page + 1)}
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </section>

      {/* CART COUNT */}

      <Link to="/cart" className="ag-cycles-cart-count" aria-label="Open cart">
        <ShoppingCart size={17} />
        <span>{cartCount}</span>
      </Link>

      {/* TOAST */}

      {toast && <div className="ag-cycles-toast">{toast}</div>}
    </main>
  );
}
