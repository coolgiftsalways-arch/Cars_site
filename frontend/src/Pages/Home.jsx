import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Headphones,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Truck,
  Check,
} from "lucide-react";

import "../Style/Home.css";
import { useCart } from "../context/CartContext";
import { useShopActions, useStoreProducts } from "../hooks/useStoreProducts";
import UpiPrice from "../components/UpiPrice";

const categories = [
  {
    number: "01",
    title: "BIKES",
    href: "/bikes",
    description: "Gear up for every adventure.",
    image: "/Hero/bike.png",
  },
  {
    number: "02",
    title: "CARS",
    href: "/cars",
    description: "Upgrade your driving experience.",
    image: "/Hero/car.png",
  },
  {
    number: "03",
    title: "CYCLES",
    href: "/cycles",
    description: "Explore beyond the ordinary.",
    image: "/Hero/cycle.png",
  },
];

const benefits = [
  {
    icon: <ShieldCheck />,
    title: "GENUINE PRODUCTS",
    description: "Quality products you can trust.",
  },
  {
    icon: <Truck />,
    title: "FAST DELIVERY",
    description: "Get your essentials delivered.",
  },
  {
    icon: <RefreshCw />,
    title: "EASY RETURNS",
    description: "A simple and hassle-free process.",
  },
  {
    icon: <Headphones />,
    title: "EXPERT SUPPORT",
    description: "We're here whenever you need us.",
  },
];

const formatPrice = (price) => `₹${price.toLocaleString("en-IN")}`;

// Which products each filter button shows ("universal" items fit every vehicle).
const FILTER_VEHICLE = { BIKES: "bike", CARS: "car", CYCLES: "cycle" };

function Home() {
  const { count: cartCount } = useCart();
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [toast, setToast] = useState("");

  const filters = ["ALL", "BIKES", "CARS", "CYCLES"];

  // Featured products from the admin panel (newest ones if none are featured).
  const { products: loaded, error } = useStoreProducts(
    { featured: "true", limit: 12 },
    { fallbackToLatest: true },
  );
  const products = loaded || [];

  const filteredProducts =
    activeFilter === "ALL"
      ? products
      : products.filter((product) =>
          [FILTER_VEHICLE[activeFilter], "universal"].includes(product.vehicleType),
        );

  const showMessage = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2500);
  };

  const { addToCart, buyNow } = useShopActions(showMessage);

  return (
    <main className="ag-home">
      {/* CATEGORY SECTION */}

      <section className="ag-category-section" id="explore">
        <div className="ag-section-heading">
          <div>
            <span className="ag-eyebrow">
              <span className="ag-eyebrow-line" />
              FIND YOUR NEXT GEAR
            </span>

            <h2>
              CHOOSE YOUR <span>RIDE.</span>
            </h2>

            <p>
              Everything you need for the journey ahead. Find your perfect
              match.
            </p>
          </div>

          <Link to="/shop" className="ag-text-link">
            EXPLORE ALL <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="ag-category-grid">
          {categories.map((category) => (
            <Link
              to={category.href}
              className="ag-category-card"
              key={category.number}
            >
              <div className="ag-category-number">/ {category.number}</div>

              <div className="ag-category-image">
                <img src={category.image} alt={category.title} />
              </div>

              <div className="ag-category-overlay" />

              <div className="ag-category-content">
                <span>EXPLORE COLLECTION</span>
                <h3>{category.title}</h3>
                <p>{category.description}</p>
              </div>

              <div className="ag-category-arrow">
                <ArrowUpRight size={22} />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* TRENDING PRODUCTS */}

      <section className="ag-products-section" id="products">
        <div className="ag-section-heading">
          <div>
            <span className="ag-eyebrow">
              <span className="ag-eyebrow-line" />
              HANDPICKED FOR YOU
            </span>

            <h2>
              TRENDING <span>GEAR.</span>
            </h2>

            <p>Discover accessories made for your everyday adventures.</p>
          </div>

          <Link to="/shop" className="ag-text-link">
            VIEW ALL PRODUCTS <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="ag-filter-row">
          <div className="ag-product-filters">
            {filters.map((filter) => (
              <button
                key={filter}
                className={activeFilter === filter ? "active" : ""}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>

          <span className="ag-product-count">
            {loaded === null ? "LOADING…" : `${filteredProducts.length} PRODUCTS`}
          </span>
        </div>

        <div className="ag-product-grid">
          {filteredProducts.map((product) => (
            <article className="ag-product-card" key={product.id}>
              <div className="ag-product-image">
                {product.badge && <span className="ag-product-tag">{product.badge}</span>}

                {product.discount > 0 && (
                  <span className="ag-product-discount">{product.discount}% OFF</span>
                )}

                <Link to={`/product/${product.slug}`} aria-label={product.name}>
                  {product.image || !product.video ? (
                    <img
                      src={product.image || "/Hero/hero-bg.png"}
                      alt={product.name}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <video src={`${product.video}#t=0.5`} muted playsInline preload="metadata" />
                  )}
                </Link>

                <button
                  className="ag-product-quick-add"
                  onClick={() => addToCart(product)}
                  disabled={!product.inStock}
                  aria-label={`Add ${product.name} to cart`}
                >
                  <ShoppingCart size={18} />
                </button>
              </div>

              <div className="ag-product-info">
                <span className="ag-product-category">{product.category}</span>

                <h3>
                  <Link to={`/product/${product.slug}`}>{product.name}</Link>
                </h3>

                {product.reviews > 0 && (
                  <div className="ag-product-rating">
                    <span className="ag-stars">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={12}
                          fill={star <= Math.round(product.rating) ? "currentColor" : "none"}
                        />
                      ))}
                    </span>

                    <strong>{product.rating}</strong>
                    <span>({product.reviews})</span>
                  </div>
                )}

                <div className="ag-product-price">
                  <strong>{formatPrice(product.price)}</strong>
                  {product.oldPrice > 0 && <del>{formatPrice(product.oldPrice)}</del>}
                </div>

                <UpiPrice price={product.price} />

                <div className="ag-product-actions">
                  <button
                    className="ag-add-cart-btn"
                    onClick={() => addToCart(product)}
                    disabled={!product.inStock}
                  >
                    <ShoppingBag size={15} />
                    {product.inStock ? "ADD TO CART" : "SOLD OUT"}
                  </button>

                  <button
                    className="ag-buy-now-btn"
                    onClick={() => buyNow(product)}
                    disabled={!product.inStock}
                  >
                    BUY NOW
                    <ArrowUpRight size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {loaded !== null && filteredProducts.length === 0 && (
          <p className="ag-home-empty">
            {error
              ? `Couldn't load products: ${error}`
              : "No products here yet. Add them in the admin panel."}
          </p>
        )}

        <div className="ag-products-bottom">
          <a href="#explore" className="ag-outline-button">
            EXPLORE COLLECTION
            <ArrowRight size={17} />
          </a>
        </div>
      </section>

      {/* BENEFITS */}

      <section className="ag-benefits-section">
        <div className="ag-benefits-grid">
          {benefits.map((benefit, index) => (
            <div className="ag-benefit" key={index}>
              <div className="ag-benefit-icon">{benefit.icon}</div>

              <div>
                <h3>{benefit.title}</h3>
                <p>{benefit.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PROMOTIONAL BANNER — COMPLETE IMAGE ONLY */}

      <section className="ag-offer-section">
        <img
          src="/Hero/yamaha-xsr125-banner.png"
          alt="Yamaha XSR125 promotional offer"
          className="ag-offer-full-image"
        />
      </section>

      {/* ABOUT SECTION */}

      <section className="ag-about-section" id="story">
        <div className="ag-about-left">
          <span className="ag-eyebrow">
            <span className="ag-eyebrow-line" />
            MORE THAN ACCESSORIES
          </span>

          <h2>
            BUILT FOR
            <br />
            <span>REAL RIDERS.</span>
          </h2>

          <p>
            Every journey deserves the right equipment. We bring together
            automotive essentials that make your everyday rides better.
          </p>

          <a href="#explore" className="ag-text-link">
            DISCOVER OUR WORLD
            <ArrowRight size={17} />
          </a>
        </div>

        <div className="ag-stats-grid">
          <div className="ag-stat">
            <strong>
              50K<span>+</span>
            </strong>
            <p>HAPPY CUSTOMERS</p>
          </div>

          <div className="ag-stat">
            <strong>
              1K<span>+</span>
            </strong>
            <p>PRODUCT OPTIONS</p>
          </div>

          <div className="ag-stat">
            <strong>
              4.8<span>★</span>
            </strong>
            <p>AVERAGE RATING</p>
          </div>

          <div className="ag-stat">
            <strong>ALL</strong>
            <p>INDIA DELIVERY</p>
          </div>
        </div>
      </section>

      {/* FLOATING CART */}

      <Link
        to="/cart"
        className="ag-floating-cart"
        aria-label={`Open cart with ${cartCount} items`}
      >
        <ShoppingBag size={20} />
        <span>{cartCount}</span>
      </Link>

      {/* NOTIFICATION */}

      {toast && (
        <div className="ag-toast">
          <Check size={17} />
          {toast}
        </div>
      )}
    </main>
  );
}

export default Home;
