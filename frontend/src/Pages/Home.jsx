import { useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowRight,
  ArrowUpRight,
  Headphones,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Check,
  Cpu,
  Lightbulb,
  Smartphone,
  Watch,
  Sparkles,
} from "lucide-react";

import "../Style/Home.css";

import { useCart } from "../context/CartContext";
import { useShopActions, useStoreProducts } from "../hooks/useStoreProducts";

import PosterCard from "../components/PosterCard";

// ==========================================
// GADGET CATEGORIES — 3 CARDS
// ==========================================

const categories = [
  {
    number: "01",
    title: "SMART GADGETS",
    description: "Discover technology that makes everyday life smarter.",
    icon: <Cpu />,
    tag: "SMART TECHNOLOGY",
  },
  {
    number: "02",
    title: "LED & LIGHTING",
    description: "Add a different dimension to your everyday experience.",
    icon: <Lightbulb />,
    tag: "LIGHT UP YOUR WORLD",
  },
  {
    number: "03",
    title: "TECH ACCESSORIES",
    description: "Explore useful accessories designed for modern living.",
    icon: <Smartphone />,
    tag: "EVERYDAY ESSENTIALS",
  },
];

// ==========================================
// SHOPPING BENEFITS
// ==========================================

const benefits = [
  {
    icon: <ShieldCheck />,
    title: "QUALITY PRODUCTS",
    description: "Products selected with care.",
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
    title: "CUSTOMER SUPPORT",
    description: "We're here whenever you need us.",
  },
];

// ==========================================
// HOME COMPONENT
// ==========================================

function Home() {
  const { count: cartCount } = useCart();

  const [toast, setToast] = useState("");

  // FETCH 4 FEATURED PRODUCTS

  const { products: loaded, error } = useStoreProducts(
    {
      featured: "true",
      limit: 4,
    },
    {
      fallbackToLatest: true,
    },
  );

  // STRICTLY SHOW ONLY 4 PRODUCTS

  const products = (loaded || []).slice(0, 4);

  // NOTIFICATIONS

  const showMessage = (message) => {
    setToast(message);

    setTimeout(() => {
      setToast("");
    }, 2500);
  };

  const { addToCart, buyNow } = useShopActions(showMessage);

  return (
    <main className="ag-home">
      {/* ======================================
          01. GADGET CATEGORIES
      ====================================== */}

      <section className="ag-category-section" id="explore">
        <div className="ag-section-heading">
          <div>
            <span className="ag-eyebrow">
              <span className="ag-eyebrow-line" />
              DISCOVER THE DIFFERENCE
            </span>

            <h2>
              EXPLORE THE <span>TECH.</span>
            </h2>

            <p>
              From innovative gadgets to everyday essentials. Discover something
              that makes life better.
            </p>
          </div>

          <Link to="/shop" className="ag-text-link">
            EXPLORE ALL
            <ArrowUpRight size={17} />
          </Link>
        </div>

        {/* EXACTLY 3 CATEGORY CARDS */}

        <div className="ag-category-grid">
          {categories.map((category) => (
            <Link
              to="/shop"
              className="ag-category-card ag-gadget-category"
              key={category.number}
            >
              <div className="ag-category-number">/ {category.number}</div>

              <div className="ag-gadget-icon">{category.icon}</div>

              <div className="ag-gadget-decoration">{category.number}</div>

              <div className="ag-category-content">
                <span>{category.tag}</span>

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

      {/* ======================================
          02. TRENDING PRODUCTS
      ====================================== */}

      <section className="ag-products-section" id="products">
        <div className="ag-section-heading">
          <div>
            <span className="ag-eyebrow">
              <span className="ag-eyebrow-line" />
              HANDPICKED FOR YOU
            </span>

            <h2>
              TRENDING <span>GADGETS.</span>
            </h2>

            <p>
              Discover innovative products and accessories made for everyday
              life.
            </p>
          </div>

          <Link to="/shop" className="ag-text-link">
            VIEW ALL PRODUCTS
            <ArrowUpRight size={17} />
          </Link>
        </div>

        {/* PRODUCT COUNT */}

        <div className="ag-filter-row">
          <div className="ag-product-filters">
            <button className="active" type="button">
              ALL PRODUCTS
            </button>
          </div>

          <span className="ag-product-count">
            {loaded === null ? "LOADING..." : `${products.length} PRODUCTS`}
          </span>
        </div>

        {/* EXACTLY 4 PRODUCT CARDS */}

        <div className="ag-product-grid pc-grid">
          {products.map((product, index) => (
            <PosterCard
              key={product.id}
              item={product}
              index={index}
              onAdd={addToCart}
              onBuy={buyNow}
            />
          ))}
        </div>

        {/* EMPTY STATE */}

        {loaded !== null && products.length === 0 && (
          <p className="ag-home-empty">
            {error
              ? `Couldn't load products: ${error}`
              : "No products available yet. Check back soon."}
          </p>
        )}

        {/* VIEW ALL */}

        <div className="ag-products-bottom">
          <Link to="/shop" className="ag-outline-button">
            EXPLORE ALL GADGETS
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      {/* ======================================
          03. SHOPPING BENEFITS
      ====================================== */}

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

      {/* ======================================
          04. GADGET PROMOTIONAL BANNER
      ====================================== */}

      <section className="ag-tech-banner">
        <div className="ag-tech-banner-grid" />

        <div className="ag-tech-banner-content">
          <span className="ag-eyebrow">
            <span className="ag-eyebrow-line" />
            TECHNOLOGY MEETS EVERYDAY LIFE
          </span>

          <h2>
            SMALL GADGETS.
            <br />
            <span>BIG DIFFERENCE.</span>
          </h2>

          <p>
            Discover smart products that bring convenience, creativity and
            innovation into your everyday world.
          </p>

          <Link to="/shop" className="ag-primary-button">
            DISCOVER PRODUCTS
            <ArrowUpRight size={18} />
          </Link>
        </div>

        <div className="ag-tech-banner-visual">
          <img
            src="/about-hero.webp"
            alt="AutoGadgete innovative gadget collection"
            loading="lazy"
          />
        </div>
      </section>

      {/* ======================================
          05. ABOUT AUTOGADGETE
      ====================================== */}

      <section className="ag-about-section" id="story">
        <div className="ag-about-left">
          <span className="ag-eyebrow">
            <span className="ag-eyebrow-line" />
            MORE THAN JUST GADGETS
          </span>

          <h2>
            DISCOVER
            <br />
            <span>SMARTER LIVING.</span>
          </h2>

          <p>
            AutoGadgete brings together innovative gadgets, practical
            accessories and exciting technology designed to make everyday life
            better.
          </p>

          <Link to="/about" className="ag-text-link">
            DISCOVER OUR STORY
            <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="ag-stats-grid">
          <div className="ag-stat">
            <Cpu />
            <strong>SMART</strong>
            <p>USEFUL TECHNOLOGY</p>
          </div>

          <div className="ag-stat">
            <Sparkles />
            <strong>MODERN</strong>
            <p>INNOVATIVE PRODUCTS</p>
          </div>

          <div className="ag-stat">
            <ShieldCheck />
            <strong>QUALITY</strong>
            <p>PRODUCT SELECTION</p>
          </div>

          <div className="ag-stat">
            <Watch />
            <strong>EVERYDAY</strong>
            <p>MADE FOR YOU</p>
          </div>
        </div>
      </section>

      {/* ======================================
          06. FLOATING CART
      ====================================== */}

      <Link
        to="/cart"
        className="ag-floating-cart"
        aria-label={`Open cart with ${cartCount} items`}
      >
        <ShoppingBag size={20} />

        <span>{cartCount}</span>
      </Link>

      {/* ======================================
          07. NOTIFICATION
      ====================================== */}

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
