import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  ShoppingCart,
  ChevronRight,
  ChevronLeft,
  Star,
} from "lucide-react";

import "../Style/Bikes.css";
import { categoriesOf, useShopActions, useStoreProducts } from "../hooks/useStoreProducts";
import UpiPrice from "../components/UpiPrice";

function Bikes() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [sortBy, setSortBy] = useState("Popularity");
  const [wishlist, setWishlist] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [toast, setToast] = useState("");

  const { products: bikeProducts, error } = useStoreProducts({ vehicleType: "bike", sort: "popular" });
  const categories = categoriesOf(bikeProducts);
  const loading = bikeProducts === null;

  const productsPerPage = 8;

  const filteredProducts = useMemo(() => {
    let products = [...(bikeProducts || [])];

    if (activeCategory !== "All") {
      products = products.filter(
        (product) => product.category === activeCategory,
      );
    }

    if (sortBy === "Price Low to High") {
      products.sort((a, b) => a.price - b.price);
    }

    if (sortBy === "Price High to Low") {
      products.sort((a, b) => b.price - a.price);
    }

    if (sortBy === "Top Rated") {
      products.sort((a, b) => b.rating - a.rating);
    }

    return products;
  }, [bikeProducts, activeCategory, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / productsPerPage),
  );

  const displayedProducts = filteredProducts.slice(
    (currentPage - 1) * productsPerPage,
    currentPage * productsPerPage,
  );

  const showToast = (text) => {
    setToast(text);
    setTimeout(() => setToast(""), 2500);
  };

  const toggleWishlist = (id) => {
    setWishlist((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );
  };

  const { addToCart, buyNow } = useShopActions(showToast);

  const changeCategory = (category) => {
    setActiveCategory(category);
    setCurrentPage(1);
  };

  return (
    <main className="ag-bikes-page">
      {/* HERO */}

      <section className="ag-bikes-hero">
        <div className="ag-bikes-hero-content">
          <div className="ag-breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Bikes</span>
          </div>

          <p className="ag-bikes-kicker">AUTOGEAR COLLECTION / 001</p>

          <h1>BIKES</h1>

          <h2>GEAR UP FOR EVERY RIDE.</h2>

          <p className="ag-bikes-hero-description">
            Explore premium bike accessories designed for safety, performance
            and style. From helmets to riding gear, find everything your bike
            needs.
          </p>

          <div className="ag-bikes-hero-tag">RIDE WITHOUT LIMITS.</div>
        </div>

        <div className="ag-bikes-hero-visual">
          <img src="/Hero/bike.png" alt="Premium motorcycle" />
        </div>

        <div className="ag-bikes-hero-number">01 / 03</div>
      </section>

      {/* PRODUCTS */}

      <section className="ag-bikes-products-section">
        <div className="ag-bikes-section-heading">
          <div>
            <span className="ag-bikes-eyebrow">EXPLORE THE COLLECTION</span>

            <h2>
              BIKE <span>ACCESSORIES.</span>
            </h2>
          </div>

          <p>Everything you need for your next ride.</p>
        </div>

        {/* FILTERS */}

        <div className="ag-bikes-toolbar">
          <div className="ag-bikes-categories">
            {categories.map((category) => (
              <button
                key={category}
                className={activeCategory === category ? "active" : ""}
                onClick={() => changeCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="ag-bikes-sort">
            <label htmlFor="bike-sort">Sort by:</label>

            <select
              id="bike-sort"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option>Popularity</option>
              <option>Price Low to High</option>
              <option>Price High to Low</option>
              <option>Top Rated</option>
            </select>
          </div>
        </div>

        {/* PRODUCT COUNT */}

        <div className="ag-bikes-count">
          {loading ? "Loading…" : `Showing ${filteredProducts.length} Products`}
        </div>

        {/* PRODUCT GRID */}

        <div className="ag-bikes-grid">
          {displayedProducts.map((product) => (
            <article className="ag-bike-product-card" key={product.id}>
              {/* VIDEO */}

              <div className="ag-bike-video-wrapper">
                {product.video ? (
                  <video
                    src={product.video}
                    className="ag-bike-product-video"
                    controls
                    muted
                    playsInline
                    preload="metadata"
                    poster={product.image || "/Hero/hero-bg.png"}
                    onError={(e) => {
                      e.currentTarget.style.background =
                        "linear-gradient(135deg,#171c14,#080a08)";
                    }}
                  />
                ) : (
                  <Link to={`/product/${product.slug}`} aria-label={product.name}>
                    <img
                      src={product.image || "/Hero/hero-bg.png"}
                      alt={product.name}
                      className="ag-bike-product-video"
                      loading="lazy"
                    />
                  </Link>
                )}

                {product.discount > 0 && (
                  <span className="ag-bike-discount">-{product.discount}%</span>
                )}

                <button
                  className={`ag-bike-wishlist ${
                    wishlist.includes(product.id) ? "selected" : ""
                  }`}
                  onClick={() => toggleWishlist(product.id)}
                  aria-label="Add to wishlist"
                >
                  <Heart
                    fill={
                      wishlist.includes(product.id) ? "currentColor" : "none"
                    }
                  />
                </button>
              </div>

              {/* PRODUCT DETAILS */}

              <div className="ag-bike-product-details">
                {product.reviews > 0 && (
                  <div className="ag-bike-rating">
                    <Star fill="#ffd52a" stroke="#ffd52a" />
                    <span>{product.rating}</span>
                    <small>({product.reviews})</small>
                  </div>
                )}

                <p className="ag-bike-product-category">{product.category}</p>

                <h3>
                  <Link to={`/product/${product.slug}`}>{product.name}</Link>
                </h3>

                <div className="ag-bike-prices">
                  <span>₹{product.price.toLocaleString("en-IN")}</span>

                  {product.oldPrice > 0 && (
                    <del>₹{product.oldPrice.toLocaleString("en-IN")}</del>
                  )}
                </div>

                <UpiPrice price={product.price} />

                <div className="ag-bike-product-actions">
                  <button
                    className="ag-bike-add-cart"
                    onClick={() => addToCart(product)}
                    disabled={!product.inStock}
                  >
                    <ShoppingCart />
                    {product.inStock ? "Add to Cart" : "Sold Out"}
                  </button>

                  <button
                    className="ag-bike-buy-now"
                    onClick={() => buyNow(product)}
                    disabled={!product.inStock}
                  >
                    Buy Now
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* EMPTY STATE */}

        {loading && <div className="ag-bikes-empty">Loading products…</div>}

        {!loading && filteredProducts.length === 0 && (
          <div className="ag-bikes-empty">
            {error
              ? `Couldn't load products: ${error}`
              : bikeProducts.length
                ? "No products found in this category."
                : "No bike products yet. Add them in the admin panel."}
          </div>
        )}

        {/* PAGINATION */}

        {totalPages > 1 && (
          <div className="ag-bikes-pagination">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((page) => page - 1)}
            >
              <ChevronLeft />
            </button>

            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (page) => (
                <button
                  key={page}
                  className={currentPage === page ? "active" : ""}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ),
            )}

            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((page) => page + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </section>

      {/* TOAST */}

      {toast && <div className="ag-bikes-toast">{toast}</div>}
    </main>
  );
}

export default Bikes;
