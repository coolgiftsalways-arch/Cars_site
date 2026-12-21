import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  Check,
  Minus,
  Play,
  Plus,
  ShieldCheck,
  Truck,
  RotateCcw,
  Zap,
} from "lucide-react";

import ProductCard, { ProductImage } from "../../components/ProductCard";
import Stars from "../../components/Stars";
import { api, assetUrl } from "../../api/client";
import { useCart } from "../../context/CartContext";
import { formatDate, rupees } from "../../utils/format";

import "../../Style/Shop.css";

import useStoreConfig, { upiPercentOf, upiPriceFor } from "../../hooks/useStoreConfig";
import { WhatsAppAsk } from "../../components/WhatsAppButton";
import { BUSINESS } from "../../data/business";
import { trackViewContent } from "../../utils/metaPixel";
import usePageMeta from "../../hooks/usePageMeta";
import PriceCards from "./PriceCards";
import { payOptions } from "../../utils/payOptions";
import { getPayChoice, setPayChoice } from "../../utils/payChoice";

// ==========================================
// PRODUCT REVIEWS
// ==========================================

function Reviews({ product }) {
  const [data, setData] = useState(null);

  const [form, setForm] = useState({
    orderNumber: "",
    email: "",
    rating: 0,
    title: "",
    comment: "",
  });

  const [state, setState] = useState({
    busy: false,
    message: "",
    error: "",
  });

  const load = () =>
    api(`/reviews/product/${product.id}`)
      .then(setData)
      .catch(() =>
        setData({
          items: [],
          total: 0,
          stars: {},
        }),
      );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => void load(), [product.id]);

  const submit = async (event) => {
    event.preventDefault();

    if (!form.rating) {
      return setState({
        busy: false,
        message: "",
        error: "Please choose a star rating.",
      });
    }

    setState({
      busy: true,
      message: "",
      error: "",
    });

    try {
      await api(`/reviews/product/${product.id}`, { method: "POST", body: form });
      setForm({ ...form, rating: 0, title: "", comment: "" }); // keep order number + email for the next product
      setState({ busy: false, message: "Thanks! Your review will appear here once we check it.", error: "" });
      load();
    } catch (error) {
      setState({
        busy: false,
        message: "",
        error: error.message,
      });
    }
  };

  return (
    <section className="sf-section sf-reviews" aria-labelledby="reviews-title">
      <div className="sf-section-head">
        <div>
          <span className="sf-kicker">REVIEWS</span>

          <h2 className="sf-title" id="reviews-title">
            {product.numReviews
              ? `${product.rating} / 5 from ${product.numReviews} review${product.numReviews === 1 ? "" : "s"}`
              : "No reviews yet"}
          </h2>
        </div>
      </div>

      <div className="sf-reviews-layout">
        <div className="sf-review-list">
          {data?.items.map((review) => (
            <article key={review.id} className="sf-review">
              <Stars value={review.rating} />

              {review.title && <h3>{review.title}</h3>}

              {review.comment && <p>{review.comment}</p>}
              {review.images?.length > 0 && (
                <div className="sf-review-photos">
                  {review.images.map((url) => (
                    <a key={url} href={assetUrl(url)} target="_blank" rel="noreferrer">
                      <img src={assetUrl(url)} alt={`Photo from ${review.name}`} loading="lazy" />
                    </a>
                  ))}
                </div>
              )}
              <span className="sf-muted">
                {review.name}
                {review.city && `, ${review.city}`} · {formatDate(review.createdAt)}
                {review.verifiedPurchase && " · Verified purchase"}
              </span>
              {review.reply && (
                <div className="sf-review-reply">
                  <strong>Reply from the store</strong>
                  <p>{review.reply}</p>
                </div>
              )}
            </article>
          ))}

          {data && !data.items.length && (
            <p className="sf-muted">Be the first to review this product.</p>
          )}
        </div>

        {/* REVIEW FORM */}

        <div className="sf-panel">
          <form onSubmit={submit} className="sf-form">
            <h3>Write a review</h3>

            <p className="sf-muted">
              Bought this? Use your order number and the email from checkout. No
              account needed.
            </p>

            <label>
              Order number
              <input
                required
                placeholder="AGT-XXXXXXXX"
                value={form.orderNumber}
                maxLength={20}
                onChange={(e) =>
                  setForm({
                    ...form,
                    orderNumber: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Email
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) =>
                  setForm({
                    ...form,
                    email: e.target.value,
                  })
                }
              />
            </label>

            <Stars
              value={form.rating}
              size={24}
              onChange={(rating) =>
                setForm({
                  ...form,
                  rating,
                })
              }
            />

            <label>
              Title
              <input
                value={form.title}
                maxLength={120}
                onChange={(e) =>
                  setForm({
                    ...form,
                    title: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Your review
              <textarea
                rows={4}
                maxLength={2000}
                value={form.comment}
                onChange={(e) =>
                  setForm({
                    ...form,
                    comment: e.target.value,
                  })
                }
              />
            </label>

            {state.error && <p className="sf-alert">{state.error}</p>}

            {state.message && <p className="sf-ok">{state.message}</p>}

            <button className="sf-btn" disabled={state.busy}>
              {state.busy ? "Posting…" : "Post review"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

// ==========================================
// PRODUCT DETAILS PAGE
// ==========================================

export default function ProductDetails() {
  const { slug } = useParams();

  const navigate = useNavigate();

  const { add } = useCart();

  const [data, setData] = useState(null);

  const [error, setError] = useState("");

  const [image, setImage] = useState(0);

  const [color, setColor] = useState("");

  const [quantity, setQuantity] = useState(1);

  const [added, setAdded] = useState(false);

  // ========================================
  // FETCH PRODUCT
  // ========================================

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData(null);

    setError("");

    setImage(0);

    setQuantity(1);

    api(`/products/${encodeURIComponent(slug)}`)
      .then((result) => {
        setData(result);

        setColor(result.product.colors[0] || "");
      })

      .catch((err) => setError(err.message));
  }, [slug]);

  // The product's own title and description (the server sends the same for link previews).
  usePageMeta(data?.product?.name, data?.product?.shortDescription || data?.product?.description?.slice(0, 160));

  // Meta Pixel: ViewContent once for each product shown.
  const productId = data?.product?.id;
  useEffect(() => {
    if (data?.product) trackViewContent(data.product);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  // UPI price, delivery days and COD terms from the store settings.
  const config = useStoreConfig();
  const upiPercent = upiPercentOf(config);
  const upiDelivery = config?.payment?.upi?.delivery;
  const cod = config?.payment?.cod;
  // UPI or Cash on Delivery card picked on this page (checkout starts with it).
  const [payChoice, choosePay] = useState(() => getPayChoice() || "upi");
  const pickPay = (method) => {
    choosePay(method);
    setPayChoice(method);
  };

  // Phones: a Buy bar stays at the bottom of the screen while the main
  // Buy buttons are scrolled out of view.
  const actionsRef = useRef(null);
  const [actionsVisible, setActionsVisible] = useState(true);
  useEffect(() => {
    const node = actionsRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(([entry]) => setActionsVisible(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, [productId]);

  // ========================================
  // LOADING / ERROR
  // ========================================

  if (error) {
    return (
      <div className="sf-page sf-empty">
        <h1 className="sf-title">{error}</h1>

        <Link to="/shop" className="sf-btn">
          Back to shop
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="sf-page">
        <div className="sf-detail sf-skeleton" style={{ minHeight: 420 }} />
      </div>
    );
  }

  // ========================================
  // PRODUCT DATA
  // ========================================

  const { product, related } = data;

  // Photos first, then videos.

  const media = [
    ...product.images.map((src) => ({
      type: "image",
      src,
    })),

    ...(product.videos || []).map((src) => ({
      type: "video",
      src,
    })),
  ];

  const current = media[image] || media[0];

  const maxQuantity = Math.max(1, Math.min(10, product.stock));

  // UPI and Cash on Delivery prices; the cards show when both are on.
  const pay = payOptions(product, config);
  const showCards = Boolean(pay.upi && pay.cod);
  const chosen = showCards ? pay[payChoice] || pay.upi : null;

  // ========================================
  // ADD TO CART
  // ========================================

  const addToCart = (buyNow) => {
    add(product, {
      color,
      quantity,
    });

    if (buyNow) {
      if (showCards) setPayChoice(payChoice);
      return navigate("/checkout");
    }

    setAdded(true);

    setTimeout(() => {
      setAdded(false);
    }, 1800);
  };

  // ========================================
  // PRODUCT DETAILS UI
  // ========================================

  return (
    <div className="sf-page">
      {/* BREADCRUMBS */}

      <nav className="sf-crumbs" aria-label="Breadcrumb">
        <Link to="/shop">Shop</Link>

        {" / "}

        {product.category ? (
          <Link to={`/shop?category=${product.category.slug}`}>
            {product.category.name}
          </Link>
        ) : (
          product.vehicleType
        )}

        {" / "}

        <span>{product.name}</span>
      </nav>

      {/* ====================================
          PRODUCT GALLERY + INFORMATION
      ==================================== */}

      <div className="sf-detail">
        {/* PRODUCT GALLERY */}

        <div className="sf-gallery">
          <div className="sf-gallery-main">
            {current?.type === "video" ? (
              <video
                key={current.src}
                src={assetUrl(current.src)}
                controls
                playsInline
                autoPlay
                muted
                loop
                preload="metadata"
              />
            ) : (
              <ProductImage product={product} src={current?.src} />
            )}
          </div>

          {/* THUMBNAILS */}

          {media.length > 1 && (
            <div className="sf-thumbs">
              {media.map((item, index) => (
                <button
                  key={item.src}
                  type="button"
                  className={index === image ? "active" : ""}
                  onClick={() => setImage(index)}
                  aria-label={
                    item.type === "video"
                      ? `Video ${index + 1 - product.images.length}`
                      : `Image ${index + 1}`
                  }
                >
                  {item.type === "video" ? (
                    <span className="sf-thumb-video">
                      <video
                        src={`${assetUrl(item.src)}#t=0.5`}
                        muted
                        preload="metadata"
                      />

                      <Play size={18} fill="currentColor" />
                    </span>
                  ) : (
                    <ProductImage product={product} src={item.src} />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ==================================
            PRODUCT INFORMATION
        ================================== */}

        <div className="sf-info">
          {product.brand && <span className="sf-kicker">{product.brand}</span>}

          <h1 className="sf-title">{product.name}</h1>

          {/* RATINGS */}

          {product.numReviews > 0 && (
            <a href="#reviews-title" className="sf-rating-line">
              <Stars value={product.rating} />
              {product.rating} · {product.numReviews} review
              {product.numReviews === 1 ? "" : "s"}
            </a>
          )}

          {/* PRICE: the UPI price leads when there is a UPI discount */}

          {showCards ? (
            <>
              <div className="sf-price-upi">
                <div className="sf-price sf-price-lg">
                  {rupees(pay.upi.price)}

                  {pay.mrp > pay.upi.price && <s>MRP {rupees(pay.mrp)}</s>}
                </div>

                {pay.upi.savePercent > 0 && <span className="sf-price-tag">{pay.upi.savePercent}% off</span>}
              </div>

              <p className="sf-price-alt">
                {pay.upi.save > 0 && (
                  <>
                    You save <strong className="sf-save">{rupees(pay.upi.save)}</strong> when you pay by UPI ·{" "}
                  </>
                )}
                Inclusive of all taxes
              </p>

              <PriceCards options={pay} choice={payChoice} onChoose={pickPay} />
            </>
          ) : upiPercent > 0 ? (
            <>
              <div className="sf-price-upi">
                <div className="sf-price sf-price-lg">
                  {rupees(upiPriceFor(product.price, upiPercent))}

                  {product.compareAtPrice > product.price && (
                    <s>{rupees(product.compareAtPrice)}</s>
                  )}
                </div>

                <span className="sf-price-tag">UPI price · {upiPercent}% off</span>
              </div>

              {cod?.enabled && (
                <p className="sf-price-alt">
                  <strong>{rupees(product.price)}</strong> with Cash on Delivery
                </p>
              )}
            </>
          ) : (
            <div className="sf-price sf-price-lg">
              {rupees(product.price)}

              {product.compareAtPrice > 0 && (
                <s>{rupees(product.compareAtPrice)}</s>
              )}
            </div>
          )}


          {/* COLOUR SELECTION */}

          {product.colors.length > 0 && (
            <div className="sf-option">
              <span>Colour: {color}</span>

              <div className="sf-chips">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={c === color ? "active" : ""}
                    onClick={() => setColor(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ==================================
              QUANTITY + PURCHASE BUTTONS
          ================================== */}

          {product.inStock ? (
            <>
              <div className="sf-option">
                <span>Quantity</span>

                <div className="sf-qty">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    aria-label="Less"
                  >
                    <Minus size={15} />
                  </button>

                  <span>{quantity}</span>

                  <button
                    type="button"
                    onClick={() =>
                      setQuantity(Math.min(maxQuantity, quantity + 1))
                    }
                    aria-label="More"
                  >
                    <Plus size={15} />
                  </button>
                </div>

                {product.stock <= 5 && (
                  <small className="sf-warn">Only {product.stock} left</small>
                )}
              </div>

              {/* ACTION BUTTONS */}

              <div className="sf-actions" ref={actionsRef}>
                <button
                  type="button"
                  className="sf-btn sf-btn-ghost"
                  onClick={() => addToCart(false)}
                >
                  {added ? (
                    <>
                      <Check size={16} />
                      Added
                    </>
                  ) : (
                    "Add to cart"
                  )}
                </button>

                <button
                  type="button"
                  className="sf-btn"
                  onClick={() => addToCart(true)}
                >
                  Buy now
                </button>
              </div>
            </>
          ) : (
            <p className="sf-alert">Sold out — check back soon.</p>
          )}

          <WhatsAppAsk />

          {/* Short description under the buy buttons, so they stay near the top */}
          {product.shortDescription && (
            <p className="sf-lead">{product.shortDescription}</p>
          )}

          {/* ==================================
              CUSTOMER BENEFITS
          ================================== */}

          <ul className="sf-perks">
            {upiPercent > 0 && !showCards && (
              <li className="sf-perk-upi">
                <Zap size={19} />
                <span>
                  <strong>Pay by UPI: extra {upiPercent}% off</strong>
                  {upiDelivery && ` + delivery in ${upiDelivery.minDays}–${upiDelivery.maxDays} days`}
                </span>
              </li>
            )}

            <li>
              <ShieldCheck size={19} />
              <span>Secure payment by Razorpay · Google Pay, PhonePe, Paytm</span>
            </li>

            <li>
              <ShieldCheck size={19} />
              <span>{BUSINESS.warrantyMonths} Months Warranty</span>
            </li>

            <li>
              <RotateCcw size={19} />
              <span>{BUSINESS.returnDays} Days Easy Return</span>
            </li>

            <li>
              <Truck size={19} />
              <span>
                Delivery across India
                {cod?.enabled &&
                  ` · Cash on Delivery available${cod.advance > 0 ? ` (${rupees(cod.advance)} advance)` : ""}`}
              </span>
            </li>
          </ul>

          {/* ==================================
              PRODUCT FEATURES
          ================================== */}

          {product.features.length > 0 && (
            <ul className="sf-features">
              {product.features.map((feature) => (
                <li key={feature}>
                  <Check size={15} />

                  {feature}
                </li>
              ))}
            </ul>
          )}

          {/* PRODUCT DESCRIPTION */}

          {product.description && (
            <div className="sf-description">{product.description}</div>
          )}
        </div>
      </div>

      {/* ====================================
          CUSTOMER REVIEWS
      ==================================== */}

      <Reviews product={product} />

      {/* ====================================
          RELATED PRODUCTS
      ==================================== */}

      {related.length > 0 && (
        <section className="sf-section">
          <div className="sf-section-head">
            <h2 className="sf-title">You may also like</h2>
          </div>

          <div className="sf-grid pc-grid">
            {related.map((item, index) => (
              <ProductCard key={item.id} product={item} index={index} />
            ))}
          </div>
        </section>
      )}

      {/* ====================================
          MOBILE BUY BAR
      ==================================== */}

      {product.inStock && (
        <div className={`sf-buybar${actionsVisible ? "" : " is-shown"}`} inert={actionsVisible}>
          {chosen ? (
            <div className="sf-buybar-price">
              <strong>{rupees(chosen.price)}</strong>

              {pay.mrp > chosen.price && <s>{rupees(pay.mrp)}</s>}

              <small>
                {payChoice === "cod" ? "Cash on Delivery" : `with UPI${pay.upi.percent > 0 ? ` · ${pay.upi.percent}% off` : ""}`}
              </small>
            </div>
          ) : (
            <div className="sf-buybar-price">
              <strong>{rupees(upiPercent > 0 ? upiPriceFor(product.price, upiPercent) : product.price)}</strong>

              {upiPercent > 0 ? (
                <s>{rupees(product.price)}</s>
              ) : (
                product.compareAtPrice > product.price && <s>{rupees(product.compareAtPrice)}</s>
              )}

              {upiPercent > 0 && <small>with UPI · {upiPercent}% off</small>}
            </div>
          )}

          <button type="button" className="sf-btn" onClick={() => addToCart(true)}>
            Buy now
          </button>
        </div>
      )}
    </div>
  );
}
