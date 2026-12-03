import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  ShoppingCart,
  ChevronRight,
  ChevronLeft,
  Star,
} from "lucide-react";

import "../Style/Cars.css";
import { useCart } from "../context/CartContext";
import { categoriesOf, useShopActions, useStoreProducts } from "../hooks/useStoreProducts";
import UpiPrice from "../components/UpiPrice";

export default function Cars() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const [wishlist, setWishlist] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [toast, setToast] = useState("");

  const { products: carProducts, error } = useStoreProducts({ vehicleType: "car" });
  const { count: cartCount } = useCart();
  const categories = categoriesOf(carProducts);
  const loading = carProducts === null;

  const productsPerPage = 8;

  const filteredProducts = useMemo(() => {
    let result =
      activeCategory === "All"
        ? [...(carProducts || [])]
        : (carProducts || []).filter((product) => product.category === activeCategory);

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
  }, [carProducts, activeCategory, sortBy]);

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

  const toggleWishlist = (id) => {
    setWishlist((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );

    showToast(
      wishlist.includes(id) ? "Removed from wishlist" : "Added to wishlist",
    );
  };

  const { addToCart } = useShopActions(showToast);

  const changeCategory = (category) => {
    setActiveCategory(category);
    setCurrentPage(1);
  };

  return (
    <main className="ag-cars-page">
      {/* CARS HERO */}

      <section className="ag-cars-hero">
        <div className="ag-cars-hero-content">
          <div className="ag-cars-breadcrumb">
            <Link to="/">HOME</Link>
            <ChevronRight size={13} />
            <span>CARS</span>
          </div>

          <p className="ag-cars-eyebrow">AUTOMOTIVE COLLECTION / 002</p>

          <h1>
            DRIVE
            <br />
            <span>BEYOND.</span>
          </h1>

          <p className="ag-cars-description">
            Upgrade every journey. Discover premium car accessories designed for
            performance, comfort and a smarter drive.
          </p>

          <a href="#car-products" className="ag-cars-explore">
            EXPLORE COLLECTION
            <ChevronRight size={17} />
          </a>
        </div>

        <div className="ag-cars-hero-visual">
          <img src="/Hero/car.png" alt="Premium automotive collection" />

          <div className="ag-cars-hero-number">002</div>
        </div>

        <div className="ag-cars-hero-bottom">
          <span>BUILT FOR THE ROAD</span>
          <span>01 — 06</span>
        </div>
      </section>

      {/* COLLECTION HEADER */}

      <section className="ag-cars-collection" id="car-products">
        <div className="ag-cars-section-heading">
          <div>
            <p className="ag-cars-eyebrow">THE AUTOMOTIVE EDIT</p>

            <h2>
              FIND YOUR <span>EDGE.</span>
            </h2>
          </div>

          <p>
            Smart accessories. Better journeys. Everything your car deserves.
          </p>
        </div>

        {/* FILTERS */}

        <div className="ag-cars-toolbar">
          <div className="ag-cars-filters">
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

          <div className="ag-cars-sort">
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

        <div className="ag-cars-product-count">
          <span>SHOWING {displayedProducts.length} PRODUCTS</span>

          <span>{filteredProducts.length} RESULTS</span>
        </div>

        {/* PRODUCTS GRID */}

        <div className="ag-cars-grid">
          {displayedProducts.map((product) => (
            <article className="ag-car-product" key={product.id}>
              <div className="ag-car-product-image">
                {product.badge && (
                  <span className="ag-car-badge">{product.badge}</span>
                )}

                <button
                  type="button"
                  className={`ag-car-wishlist ${
                    wishlist.includes(product.id) ? "liked" : ""
                  }`}
                  onClick={() => toggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                >
                  <Heart
                    size={18}
                    fill={
                      wishlist.includes(product.id) ? "currentColor" : "none"
                    }
                  />
                </button>

                {product.image || !product.video ? (
                  <img
                    src={product.image || "/Hero/hero-bg.png"}
                    alt={product.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.opacity = "0";
                    }}
                  />
                ) : (
                  <video
                    src={`${product.video}#t=0.5`}
                    muted
                    playsInline
                    preload="metadata"
                    aria-label={product.name}
                  />
                )}

                <Link
                  to={`/product/${product.slug}`}
                  className="ag-car-image-overlay"
                  aria-label={`View ${product.name}`}
                >
                  <span>VIEW PRODUCT</span>
                </Link>
              </div>

              <div className="ag-car-product-info">
                <span className="ag-car-category">{product.category}</span>

                <h3>
                  <Link to={`/product/${product.slug}`}>{product.name}</Link>
                </h3>

                {product.reviews > 0 && (
                  <div className="ag-car-rating">
                    <Star size={13} fill="currentColor" />
                    <span>{product.rating}</span>
                    <small>({product.reviews} reviews)</small>
                  </div>
                )}

                <div className="ag-car-price">
                  <strong>₹{product.price.toLocaleString("en-IN")}</strong>

                  {product.oldPrice > 0 && (
                    <>
                      <del>₹{product.oldPrice.toLocaleString("en-IN")}</del>
                      <span>{product.discount}% OFF</span>
                    </>
                  )}
                </div>

                <UpiPrice price={product.price} />

                <button
                  type="button"
                  className="ag-car-add-cart"
                  onClick={() => addToCart(product)}
                  disabled={!product.inStock}
                >
                  <ShoppingCart size={16} />
                  {product.inStock ? "ADD TO CART" : "SOLD OUT"}
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* EMPTY STATE */}

        {loading && (
          <div className="ag-cars-empty">
            <h3>LOADING PRODUCTS…</h3>
          </div>
        )}

        {!loading && displayedProducts.length === 0 && (
          <div className="ag-cars-empty">
            <h3>{error ? "COULDN'T LOAD PRODUCTS" : "NO PRODUCTS FOUND"}</h3>
            <p>
              {error ||
                (carProducts.length
                  ? "Try selecting another category."
                  : "No car products yet. Add them in the admin panel.")}
            </p>

            <button type="button" onClick={() => changeCategory("All")}>
              VIEW ALL PRODUCTS
            </button>
          </div>
        )}

        {/* PAGINATION */}

        {totalPages > 1 && (
          <div className="ag-cars-pagination">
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

      {/* CART SUMMARY */}

      <Link to="/cart" className="ag-cars-cart-count" aria-label="Open cart">
        <ShoppingCart size={17} />
        <span>{cartCount}</span>
      </Link>

      {/* TOAST */}

      {toast && <div className="ag-cars-toast">{toast}</div>}
    </main>
  );
}
