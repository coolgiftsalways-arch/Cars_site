// Product card: video / photo in a rounded frame, details underneath. Used on Home, Bikes, Cars, Cycles and the Shop.
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Bike, Car, Check, Package, ShoppingCart, Zap } from "lucide-react";
import useStoreConfig, { upiPercentOf, upiPriceFor } from "../hooks/useStoreConfig";
import { rupees } from "../utils/format";
import "../Style/PosterCard.css";

const ICONS = { bike: Bike, car: Car, cycle: Bike, universal: Package };

// Plays the card's video only while it is on screen (saves data on phones).
function CardVideo({ src, poster, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    if (!("IntersectionObserver" in window)) {
      video.play().catch(() => {});
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? video.play().catch(() => {}) : video.pause()),
      { threshold: 0.35 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [src]);
  return (
    <video
      ref={ref}
      className="pc-media"
      src={src}
      poster={poster || undefined}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={label}
    />
  );
}

// item: a product from toCard() (hooks/useStoreProducts.js).
// onAdd(item) → true when it was added; onBuy(item) adds and goes to checkout.
export default function PosterCard({ item, index = 0, onAdd, onBuy }) {
  const navigate = useNavigate();
  const percent = upiPercentOf(useStoreConfig());
  const [added, setAdded] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const number = String(index + 1).padStart(2, "0");
  const href = `/product/${item.slug}`;
  const Icon = ICONS[item.vehicleType] || Package;
  const upiPrice = percent && item.inStock ? upiPriceFor(item.price, percent) : null;

  const add = (event) => {
    event.stopPropagation();
    if (onAdd?.(item) === false) return;
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1600);
  };
  const buy = (event) => {
    event.stopPropagation();
    onBuy?.(item);
  };

  const stock = item.product?.stock ?? (item.inStock ? 99 : 0);
  const stockText = !item.inStock ? "Sold out" : stock <= 10 ? `In stock · ${stock} left` : "In stock";

  return (
    <article
      className={`pc-card ${item.inStock ? "" : "is-sold-out"}`}
      onClick={() => navigate(href)} // whole card opens the product; the links inside work by keyboard
    >
      <div className="pc-frame">
        {item.video ? (
          <CardVideo src={item.video} poster={item.image} label={item.name} />
        ) : item.image ? (
          <img className="pc-media" src={item.image} alt="" loading="lazy" />
        ) : (
          <div className="pc-media pc-placeholder">
            <Icon size={64} strokeWidth={1} />
          </div>
        )}
        {!item.inStock ? (
          <span className="pc-tag pc-tag-out">Sold out</span>
        ) : (
          item.discount > 0 && (
            <span className="pc-tag">
              <Zap size={12} fill="currentColor" /> {item.discount}% off
            </span>
          )
        )}
        <Link to={href} className="pc-open" aria-label={`Open ${item.name}`} onClick={(e) => e.stopPropagation()}>
          <ArrowUpRight size={18} />
        </Link>
      </div>

      <div className="pc-body">
        <span className="pc-category">
          <b>{number}</b> {item.category}
        </span>
        <div className="pc-head">
          <h3 className="pc-title">
            <Link to={href} onClick={(e) => e.stopPropagation()}>
              {item.name}
            </Link>
          </h3>
          <strong className="pc-price">{rupees(item.price)}</strong>
        </div>
        <div className="pc-offers">
          {item.oldPrice > 0 && <s>{rupees(item.oldPrice)}</s>}
          {upiPrice !== null && (
            <span className="pc-upi">
              {rupees(upiPrice)} with UPI · {percent}% off
            </span>
          )}
        </div>
        {item.description && <p className="pc-desc">{item.description}</p>}

        <span className={`pc-stock ${!item.inStock ? "is-out" : stock <= 5 ? "is-low" : ""}`}>
          <i /> {stockText}
        </span>

        <div className="pc-actions">
          <button type="button" className={`pc-btn pc-btn-ghost ${added ? "is-added" : ""}`} onClick={add} disabled={!item.inStock}>
            {added ? <Check size={16} /> : <ShoppingCart size={16} />}
            {added ? "Added" : "Add to cart"}
          </button>
          <button type="button" className="pc-btn pc-btn-buy" onClick={buy} disabled={!item.inStock}>
            Buy now <ArrowUpRight size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}
