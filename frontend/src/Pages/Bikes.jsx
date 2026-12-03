import { useMemo, useState } from "react";
import {
  Heart,
  ShoppingCart,
  Play,
  ChevronRight,
  ChevronLeft,
  Star,
} from "lucide-react";

import "../Style/Bikes.css";

const bikeProducts = [
  {
    id: 1,
    name: "Vega Bolt Full Face Helmet",
    category: "Helmets",
    price: 2999,
    oldPrice: 3999,
    discount: 25,
    rating: 4.8,
    reviews: 320,
    video: "/Products/Bike/helmet.mp4",
  },
  {
    id: 2,
    name: "ProBiker Riding Gloves",
    category: "Gloves",
    price: 799,
    oldPrice: 999,
    discount: 20,
    rating: 4.7,
    reviews: 210,
    video: "/Products/Bike/gloves.mp4",
  },
  {
    id: 3,
    name: "LED Fog Light (Pair)",
    category: "Lights",
    price: 1399,
    oldPrice: 1999,
    discount: 30,
    rating: 4.6,
    reviews: 168,
    video: "/Products/Bike/lights.mp4",
  },
  {
    id: 4,
    name: "Bike Phone Holder",
    category: "Accessories",
    price: 899,
    oldPrice: 1099,
    discount: 18,
    rating: 4.6,
    reviews: 97,
    video: "/Products/Bike/phone-holder.mp4",
  },
  {
    id: 5,
    name: "Riding Jacket – All Weather",
    category: "Riding Gear",
    price: 4699,
    oldPrice: 5999,
    discount: 22,
    rating: 4.8,
    reviews: 142,
    video: "/Products/Bike/jacket.mp4",
  },
  {
    id: 6,
    name: "Waterproof Bike Cover",
    category: "Accessories",
    price: 1099,
    oldPrice: 1299,
    discount: 15,
    rating: 4.5,
    reviews: 189,
    video: "/Products/Bike/cover.mp4",
  },
  {
    id: 7,
    name: "Bar End Mirrors (Pair)",
    category: "Accessories",
    price: 1199,
    oldPrice: 1499,
    discount: 20,
    rating: 4.6,
    reviews: 84,
    video: "/Products/Bike/mirrors.mp4",
  },
  {
    id: 8,
    name: "Anti-Theft Disc Lock",
    category: "Accessories",
    price: 549,
    oldPrice: 749,
    discount: 27,
    rating: 4.7,
    reviews: 128,
    video: "/Products/Bike/lock.mp4",
  },
];

const categories = [
  "All",
  "Helmets",
  "Gloves",
  "Riding Gear",
  "Lights",
  "Accessories",
];

function Bikes() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [sortBy, setSortBy] = useState("Popularity");
  const [wishlist, setWishlist] = useState([]);
  const [cart, setCart] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [toast, setToast] = useState("");

  const productsPerPage = 8;

  const filteredProducts = useMemo(() => {
    let products = [...bikeProducts];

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
  }, [activeCategory, sortBy]);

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

  const addToCart = (product) => {
    setCart((previous) => [...previous, product]);
    showToast(`${product.name} added to cart!`);
  };

  const buyNow = (product) => {
    addToCart(product);
    showToast(`${product.name} added. Checkout integration required.`);
  };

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
            <a href="/">Home</a>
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
          Showing {filteredProducts.length} Products
        </div>

        {/* PRODUCT GRID */}

        <div className="ag-bikes-grid">
          {displayedProducts.map((product) => (
            <article className="ag-bike-product-card" key={product.id}>
              {/* VIDEO */}

              <div className="ag-bike-video-wrapper">
                <video
                  src={product.video}
                  className="ag-bike-product-video"
                  controls
                  muted
                  playsInline
                  preload="metadata"
                  poster="/Hero/hero-bg.png"
                  onError={(e) => {
                    e.currentTarget.style.background =
                      "linear-gradient(135deg,#171c14,#080a08)";
                  }}
                />

                <span className="ag-bike-discount">-{product.discount}%</span>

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
                <div className="ag-bike-rating">
                  <Star fill="#ffd52a" stroke="#ffd52a" />
                  <span>{product.rating}</span>
                  <small>({product.reviews})</small>
                </div>

                <p className="ag-bike-product-category">{product.category}</p>

                <h3>{product.name}</h3>

                <div className="ag-bike-prices">
                  <span>₹{product.price.toLocaleString("en-IN")}</span>

                  <del>₹{product.oldPrice.toLocaleString("en-IN")}</del>
                </div>

                <div className="ag-bike-product-actions">
                  <button
                    className="ag-bike-add-cart"
                    onClick={() => addToCart(product)}
                  >
                    <ShoppingCart />
                    Add to Cart
                  </button>

                  <button
                    className="ag-bike-buy-now"
                    onClick={() => buyNow(product)}
                  >
                    Buy Now
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* EMPTY STATE */}

        {filteredProducts.length === 0 && (
          <div className="ag-bikes-empty">
            No products found in this category.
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
