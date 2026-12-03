import { useMemo, useState } from "react";
import {
  Heart,
  ShoppingCart,
  ChevronRight,
  ChevronLeft,
  Star,
} from "lucide-react";

import "../Style/Cars.css";

const carProducts = [
  {
    id: 1,
    name: "4K Ultra HD Dash Camera",
    category: "Electronics",
    price: 2499,
    oldPrice: 3999,
    rating: 4.8,
    reviews: 124,
    badge: "BESTSELLER",
    image: "/Products/Car/dash-camera.png",
  },
  {
    id: 2,
    name: "Premium Car Seat Cushion",
    category: "Interior",
    price: 899,
    oldPrice: 1499,
    rating: 4.6,
    reviews: 86,
    badge: "POPULAR",
    image: "/Products/Car/seat-cushion.png",
  },
  {
    id: 3,
    name: "Wireless Car Charger",
    category: "Electronics",
    price: 1299,
    oldPrice: 1999,
    rating: 4.7,
    reviews: 95,
    badge: "TRENDING",
    image: "/Products/Car/wireless-charger.png",
  },
  {
    id: 4,
    name: "Car LED Ambient Light Kit",
    category: "Lighting",
    price: 1599,
    oldPrice: 2499,
    rating: 4.9,
    reviews: 143,
    badge: "HOT",
    image: "/Products/Car/ambient-light.png",
  },
  {
    id: 5,
    name: "Premium Car Vacuum Cleaner",
    category: "Cleaning",
    price: 1199,
    oldPrice: 1899,
    rating: 4.5,
    reviews: 72,
    badge: "",
    image: "/Products/Car/vacuum-cleaner.png",
  },
  {
    id: 6,
    name: "Universal Car Phone Holder",
    category: "Accessories",
    price: 499,
    oldPrice: 899,
    rating: 4.6,
    reviews: 110,
    badge: "VALUE PICK",
    image: "/Products/Car/phone-holder.png",
  },
  {
    id: 7,
    name: "Car Neck Rest Pillow",
    category: "Interior",
    price: 699,
    oldPrice: 1199,
    rating: 4.4,
    reviews: 58,
    badge: "",
    image: "/Products/Car/neck-pillow.png",
  },
  {
    id: 8,
    name: "Portable Tyre Inflator",
    category: "Accessories",
    price: 1799,
    oldPrice: 2699,
    rating: 4.8,
    reviews: 132,
    badge: "TOP RATED",
    image: "/Products/Car/tyre-inflator.png",
  },
];

const categories = [
  "All",
  "Electronics",
  "Interior",
  "Lighting",
  "Cleaning",
  "Accessories",
];

export default function Cars() {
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
        ? [...carProducts]
        : carProducts.filter((product) => product.category === activeCategory);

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
    setWishlist((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );

    showToast(
      wishlist.includes(id) ? "Removed from wishlist" : "Added to wishlist",
    );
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
    <main className="ag-cars-page">
      {/* CARS HERO */}

      <section className="ag-cars-hero">
        <div className="ag-cars-hero-content">
          <div className="ag-cars-breadcrumb">
            <a href="/">HOME</a>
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

                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.opacity = "0";
                  }}
                />

                <div className="ag-car-image-overlay">
                  <span>VIEW PRODUCT</span>
                </div>
              </div>

              <div className="ag-car-product-info">
                <span className="ag-car-category">{product.category}</span>

                <h3>{product.name}</h3>

                <div className="ag-car-rating">
                  <Star size={13} fill="currentColor" />
                  <span>{product.rating}</span>
                  <small>({product.reviews} reviews)</small>
                </div>

                <div className="ag-car-price">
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
                  className="ag-car-add-cart"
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
          <div className="ag-cars-empty">
            <h3>NO PRODUCTS FOUND</h3>
            <p>Try selecting another category.</p>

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

      <div className="ag-cars-cart-count">
        <ShoppingCart size={17} />
        <span>{cart.length}</span>
      </div>

      {/* TOAST */}

      {toast && <div className="ag-cars-toast">{toast}</div>}
    </main>
  );
}
