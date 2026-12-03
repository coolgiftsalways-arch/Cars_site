import  { useState } from "react";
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
  X,
} from "lucide-react";

import "../Style/Home.css";

const categories = [
  {
    number: "01",
    title: "BIKES",
    description: "Gear up for every adventure.",
    image: "/Hero/bike.png",
  },
  {
    number: "02",
    title: "CARS",
    description: "Upgrade your driving experience.",
    image: "/Hero/car.png",
  },
  {
    number: "03",
    title: "CYCLES",
    description: "Explore beyond the ordinary.",
    image: "/Hero/cycle.png",
  },
];

const products = [
  {
    id: 1,
    name: "Riding Helmet Pro",
    category: "BIKE ACCESSORIES",
    price: 2499,
    oldPrice: 3499,
    discount: "29% OFF",
    image: "/Products/helmet.png",
    tag: "BESTSELLER",
    rating: "4.8",
    reviews: 124,
  },
  {
    id: 2,
    name: "Premium Riding Gloves",
    category: "BIKE ACCESSORIES",
    price: 899,
    oldPrice: 1299,
    discount: "31% OFF",
    image: "/Products/gloves.png",
    tag: "POPULAR",
    rating: "4.7",
    reviews: 86,
  },
  {
    id: 3,
    name: "4K Car Dash Camera",
    category: "CAR ACCESSORIES",
    price: 3499,
    oldPrice: 4999,
    discount: "30% OFF",
    image: "/Products/dashcam.png",
    tag: "TRENDING",
    rating: "4.9",
    reviews: 210,
  },
  {
    id: 4,
    name: "LED Headlight Kit",
    category: "CAR ACCESSORIES",
    price: 1599,
    oldPrice: 2199,
    discount: "27% OFF",
    image: "/Products/headlight.png",
    tag: "HOT DEAL",
    rating: "4.6",
    reviews: 75,
  },
  {
    id: 5,
    name: "Cycle Front Light",
    category: "CYCLE ACCESSORIES",
    price: 699,
    oldPrice: 999,
    discount: "30% OFF",
    image: "/Products/cycle-light.png",
    tag: "NEW",
    rating: "4.7",
    reviews: 52,
  },
  {
    id: 6,
    name: "Urban Cycle Helmet",
    category: "CYCLE ACCESSORIES",
    price: 1299,
    oldPrice: 1799,
    discount: "28% OFF",
    image: "/Products/cycle-helmet.png",
    tag: "POPULAR",
    rating: "4.8",
    reviews: 98,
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

function Home() {
  const [cart, setCart] = useState([]);
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [toast, setToast] = useState("");
  const [showCart, setShowCart] = useState(false);

  const filters = ["ALL", "BIKES", "CARS", "CYCLES"];

  const filteredProducts =
    activeFilter === "ALL"
      ? products
      : products.filter((product) =>
          product.category.startsWith(activeFilter.slice(0, -1)),
        );

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  const showMessage = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2500);
  };

  const addToCart = (product) => {
    setCart((previousCart) => {
      const existing = previousCart.find((item) => item.id === product.id);

      if (existing) {
        return previousCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }

      return [...previousCart, { ...product, quantity: 1 }];
    });

    showMessage(`${product.name} added to cart`);
  };

  const buyNow = (product) => {
    addToCart(product);
    showMessage("Product added! Connect your checkout to continue.");
  };

  const removeFromCart = (productId) => {
    setCart((previousCart) =>
      previousCart.filter((item) => item.id !== productId),
    );
  };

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

          <a href="#products" className="ag-text-link">
            EXPLORE ALL <ArrowUpRight size={17} />
          </a>
        </div>

        <div className="ag-category-grid">
          {categories.map((category) => (
            <a
              href="#products"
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
            </a>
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

          <a href="#products" className="ag-text-link">
            VIEW ALL PRODUCTS <ArrowUpRight size={17} />
          </a>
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
            {filteredProducts.length} PRODUCTS
          </span>
        </div>

        <div className="ag-product-grid">
          {filteredProducts.map((product) => (
            <article className="ag-product-card" key={product.id}>
              <div className="ag-product-image">
                <span className="ag-product-tag">{product.tag}</span>

                <span className="ag-product-discount">{product.discount}</span>

                <img
                  src={product.image}
                  alt={product.name}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />

                <button
                  className="ag-product-quick-add"
                  onClick={() => addToCart(product)}
                  aria-label={`Add ${product.name} to cart`}
                >
                  <ShoppingCart size={18} />
                </button>
              </div>

              <div className="ag-product-info">
                <span className="ag-product-category">{product.category}</span>

                <h3>{product.name}</h3>

                <div className="ag-product-rating">
                  <span className="ag-stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} size={12} fill="currentColor" />
                    ))}
                  </span>

                  <strong>{product.rating}</strong>
                  <span>({product.reviews})</span>
                </div>

                <div className="ag-product-price">
                  <strong>{formatPrice(product.price)}</strong>
                  <del>{formatPrice(product.oldPrice)}</del>
                </div>

                <div className="ag-product-actions">
                  <button
                    className="ag-add-cart-btn"
                    onClick={() => addToCart(product)}
                  >
                    <ShoppingBag size={15} />
                    ADD TO CART
                  </button>

                  <button
                    className="ag-buy-now-btn"
                    onClick={() => buyNow(product)}
                  >
                    BUY NOW
                    <ArrowUpRight size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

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

      <button
        className="ag-floating-cart"
        onClick={() => setShowCart(true)}
        aria-label={`Open cart with ${cartCount} items`}
      >
        <ShoppingBag size={20} />
        <span>{cartCount}</span>
      </button>

      {/* CART DRAWER */}

      {showCart && (
        <div className="ag-cart-backdrop" onClick={() => setShowCart(false)}>
          <div className="ag-cart-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="ag-cart-header">
              <div>
                <span>YOUR SELECTION</span>
                <h2>YOUR CART ({cartCount})</h2>
              </div>

              <button
                onClick={() => setShowCart(false)}
                aria-label="Close cart"
              >
                <X />
              </button>
            </div>

            <div className="ag-cart-items">
              {cart.length === 0 ? (
                <div className="ag-empty-cart">
                  <ShoppingBag size={40} />
                  <h3>Your cart is empty</h3>
                  <p>Discover something for your next ride.</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div className="ag-cart-item" key={item.id}>
                    <div className="ag-cart-item-image">
                      <img src={item.image} alt={item.name} />
                    </div>

                    <div className="ag-cart-item-info">
                      <h3>{item.name}</h3>
                      <p>{formatPrice(item.price)}</p>
                      <span>Quantity: {item.quantity}</span>

                      <button onClick={() => removeFromCart(item.id)}>
                        REMOVE
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="ag-cart-footer">
              <div>
                <span>SUBTOTAL</span>
                <strong>{formatPrice(cartTotal)}</strong>
              </div>

              <button
                disabled={cart.length === 0}
                onClick={() =>
                  showMessage("Connect your checkout to continue.")
                }
              >
                PROCEED TO CHECKOUT
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </div>
      )}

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
