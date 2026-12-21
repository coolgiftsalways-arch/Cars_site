import { useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowRight,
  ArrowUpRight,
  Headphones,
  RefreshCw,
  ShieldCheck,
  Truck,
  Check,
  Cpu,
  Watch,
  Sparkles,
  Gift,
} from "lucide-react";

import "../Style/Home.css";
import { FESTIVE } from "../utils/festive";
import { Baubles, HolidayLights } from "../components/Festive";
import useStoreConfig, { upiPercentOf } from "../hooks/useStoreConfig";

import { useShopActions, useStoreProducts } from "../hooks/useStoreProducts";

import PosterCard from "../components/PosterCard";

// ==========================================
// SHOP BY RIDE — 3 VEHICLE CARDS
// ==========================================

const rides = [
  { number: "01", title: "BIKES", tag: "LIGHTS · STYLE · SAFETY", to: "/bikes", image: "/Hero/bike.webp" },
  { number: "02", title: "CARS", tag: "LIGHTS · INTERIOR · DECOR", to: "/cars", image: "/Hero/car.webp" },
  { number: "03", title: "CYCLES", tag: "LIGHTS · SAFETY", to: "/cycles", image: "/Hero/cycle.webp" },
];

const PRODUCTS_ON_HOME = 8;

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

  const [toast, setToast] = useState("");

  // FEATURED PRODUCTS FIRST, TOPPED UP WITH THE REST OF THE SHOP (Admin → Products order)

  const { products: loaded, error } = useStoreProducts(
    {
      featured: "true",
      limit: PRODUCTS_ON_HOME,
    },
    {
      fallbackToLatest: true,
      fillTo: PRODUCTS_ON_HOME,
    },
  );

  const products = (loaded || []).slice(0, PRODUCTS_ON_HOME);

  // NOTIFICATIONS

  const showMessage = (message) => {
    setToast(message);

    setTimeout(() => {
      setToast("");
    }, 2500);
  };

  const { addToCart, buyNow } = useShopActions(showMessage);

  // Offers for the Christmas banner, from Admin → Settings.
  const config = useStoreConfig();
  const upiPercent = upiPercentOf(config);
  const giftOffers = [
    upiPercent > 0 && `Extra ${upiPercent}% off with UPI`,
    config?.shipping?.fee === 0 && "Free delivery",
    config?.payment?.cod?.enabled && "Cash on Delivery",
  ].filter(Boolean);

  return (
    <main className="ag-home">
      {/* ======================================
          01. SHOP BY RIDE
      ====================================== */}

      <section className="ag-category-section ag-rides-section" id="explore">
        <div className="ag-section-heading">
          <div>
            <span className="ag-eyebrow">
              <span className="ag-eyebrow-line" />
              SHOP BY RIDE
            </span>

            <h2>
              PICK YOUR <span>RIDE.</span>
            </h2>
          </div>

          <Link to="/shop" className="ag-text-link">
            SHOP ALL
            <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="ag-category-grid ag-rides-grid">
          {rides.map((ride) => (
            <Link to={ride.to} className="ag-category-card ag-ride-card" key={ride.number}>
              <div className="ag-category-image">
                <img src={ride.image} alt="" loading="lazy" />
              </div>

              <div className="ag-category-overlay" />

              <div className="ag-category-number">/ {ride.number}</div>

              <div className="ag-category-content">
                <span>{ride.tag}</span>

                <h3>{ride.title}</h3>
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

      <section className={`ag-products-section${FESTIVE ? " is-festive" : ""}`} id="products">
        {FESTIVE && <HolidayLights className="xmas-lights-top" count={30} />}

        <div className="ag-section-heading">
          <div>
            <span className="ag-eyebrow">
              <span className="ag-eyebrow-line" />
              {FESTIVE ? "HANDPICKED FOR THE HOLIDAYS" : "HANDPICKED FOR YOU"}
            </span>

            {FESTIVE ? (
              <h2>
                CHRISTMAS <span>GIFT PICKS.</span>
              </h2>
            ) : (
              <h2>
                TRENDING <span>GADGETS.</span>
              </h2>
            )}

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
            {loaded === null
              ? "LOADING..."
              : `${products.length} PRODUCT${products.length === 1 ? "" : "S"}`}
          </span>
        </div>

        {/* UP TO 8 PRODUCT CARDS */}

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
          CHRISTMAS GIFT BANNER (see utils/festive.js)
      ====================================== */}

      {FESTIVE && (
        <section className="xmas-banner" aria-labelledby="xmas-banner-title">
          <HolidayLights count={34} />
          <Baubles />

          <div className="xmas-banner-inner">
            <div className="xmas-banner-text">
              <span className="xmas-eyebrow">
                <Gift aria-hidden="true" />
                CHRISTMAS &amp; NEW YEAR GIFTING
              </span>

              <h2 id="xmas-banner-title">
                GIFTS THEY&apos;LL <span>RIDE WITH.</span>
              </h2>

              <p>Lights, styling and smart gadgets for bikers, drivers and cyclists. Pick a gift, we deliver across India.</p>

              {giftOffers.length > 0 && (
                <ul className="xmas-banner-offers">
                  {giftOffers.map((offer) => (
                    <li key={offer}>{offer}</li>
                  ))}
                </ul>
              )}
            </div>

            <Link to="/shop?sort=popular" className="xmas-cta">
              SHOP GIFTS
              <ArrowUpRight size={17} />
            </Link>
          </div>
        </section>
      )}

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
