import { useMemo, useState } from "react";

import {
  Heart,
  ShoppingCart,
  ChevronRight,
  ChevronLeft,
  Star,
} from "lucide-react";

import "../Style/Cycles.css";

const cycleProducts = [
  {
    id: 1,
    name: "MTB Pro Mountain Cycle",
    category: "Mountain Bikes",
    price: 12999,
    oldPrice: 16999,
    rating: 4.9,
    reviews: 124,
    badge: "BESTSELLER",
    image: "/Products/Cycle/mountain-bike.png",
  },
  {
    id: 2,
    name: "Urban Road Racing Cycle",
    category: "Road Bikes",
    price: 18999,
    oldPrice: 23999,
    rating: 4.8,
    reviews: 96,
    badge: "POPULAR",
    image: "/Products/Cycle/road-bike.png",
  },
  {
    id: 3,
    name: "Premium Hybrid Bicycle",
    category: "Hybrid Bikes",
    price: 9999,
    oldPrice: 13999,
    rating: 4.7,
    reviews: 85,
    badge: "TRENDING",
    image: "/Products/Cycle/hybrid-bike.png",
  },
  {
    id: 4,
    name: "Kids Adventure Bicycle",
    category: "Kids Cycles",
    price: 4999,
    oldPrice: 6999,
    rating: 4.6,
    reviews: 72,
    badge: "HOT",
    image: "/Products/Cycle/kids-bike.png",
  },
  {
    id: 5,
    name: "Professional Cycling Helmet",
    category: "Accessories",
    price: 1499,
    oldPrice: 2299,
    rating: 4.8,
    reviews: 110,
    badge: "TOP RATED",
    image: "/Products/Cycle/helmet.png",
  },
  {
    id: 6,
    name: "LED Bicycle Light Set",
    category: "Accessories",
    price: 599,
    oldPrice: 999,
    rating: 4.5,
    reviews: 65,
    badge: "",
    image: "/Products/Cycle/bike-lights.png",
  },
  {
    id: 7,
    name: "Premium Cycling Gloves",
    category: "Accessories",
    price: 799,
    oldPrice: 1199,
    rating: 4.6,
    reviews: 58,
    badge: "",
    image: "/Products/Cycle/gloves.png",
  },
  {
    id: 8,
    name: "Mountain Bike Water Bottle",
    category: "Accessories",
    price: 399,
    oldPrice: 699,
    rating: 4.4,
    reviews: 48,
    badge: "VALUE PICK",
    image: "/Products/Cycle/bottle.png",
  },
];

const categories = [
  "All",
  "Mountain Bikes",
  "Road Bikes",
  "Hybrid Bikes",
  "Kids Cycles",
  "Accessories",
];

export default function Cycles() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const [wishlist, setWishlist] = useState([]);
  const [cart, setCart] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [toast, setToast] = useState("");

  const productsPerPage = 8;

  const filteredProducts = useMemo(() => {
    let result =
      activeCategory === "All"
        ? [...cycleProducts]
        : cycleProducts.filter(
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
  }, [activeCategory, sortBy]);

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
    const isLiked = wishlist.includes(id);

    setWishlist((previous) =>
      isLiked ? previous.filter((item) => item !== id) : [...previous, id],
    );

    showToast(isLiked ? "Removed from wishlist" : "Added to wishlist");
  };

  const addToCart = (product) => {
    setCart((previous) => [...previous, product]);

    showToast(`${product.name} added to cart`);
  };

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
            <a href="/">HOME</a>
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
          <img src="/Hero/cycle.png" alt="Premium bicycle collection" />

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

        <div className="ag-cycles-grid">
          {displayedProducts.map((product) => (
            <article className="ag-cycle-product" key={product.id}>
              <div className="ag-cycle-product-image">
                {product.badge && (
                  <span className="ag-cycle-badge">{product.badge}</span>
                )}

                <button
                  type="button"
                  className={`ag-cycle-wishlist ${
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

                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.opacity = "0";
                  }}
                />

                <div className="ag-cycle-image-overlay">
                  <span>VIEW PRODUCT</span>
                </div>
              </div>

              <div className="ag-cycle-product-info">
                <span className="ag-cycle-category">{product.category}</span>

                <h3>{product.name}</h3>

                <div className="ag-cycle-rating">
                  <Star size={13} fill="currentColor" />

                  <span>{product.rating}</span>

                  <small>({product.reviews} reviews)</small>
                </div>

                <div className="ag-cycle-price">
                  <strong>₹{product.price.toLocaleString("en-IN")}</strong>

                  <del>₹{product.oldPrice.toLocaleString("en-IN")}</del>

                  <span>
                    {Math.round(
                      ((product.oldPrice - product.price) / product.oldPrice) *
                        100,
                    )}
                    % OFF
                  </span>
                </div>

                <button
                  type="button"
                  className="ag-cycle-add-cart"
                  onClick={() => addToCart(product)}
                >
                  <ShoppingCart size={16} />
                  ADD TO CART
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* EMPTY STATE */}

        {displayedProducts.length === 0 && (
          <div className="ag-cycles-empty">
            <h3>NO PRODUCTS FOUND</h3>

            <p>Try selecting another category.</p>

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

      <div className="ag-cycles-cart-count">
        <ShoppingCart size={17} />
        <span>{cart.length}</span>
      </div>

      {/* TOAST */}

      {toast && <div className="ag-cycles-toast">{toast}</div>}
    </main>
  );
}
