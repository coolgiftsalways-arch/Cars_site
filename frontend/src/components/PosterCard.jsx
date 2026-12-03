// Tall "poster" product card: the photo or video fills the card, with the
// number, category and name on top of it. Used on Home, Bikes, Cars, Cycles and the Shop.
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Bike, Car, Check, Package, Plus } from "lucide-react";
import useStoreConfig, { upiPercentOf, upiPriceFor } from "../hooks/useStoreConfig";
import { rupees } from "../utils/format";
import "../Style/PosterCard.css";

const ICONS = { bike: Bike, car: Car, cycle: Bike, universal: Package };
const YEAR = new Date().getFullYear();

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

  return (
    <article
      className={`pc-card ${item.inStock ? "" : "is-sold-out"}`}
      onClick={() => navigate(href)} // whole card opens the product; the links inside work by keyboard
    >
      <div className="pc-media-wrap" aria-hidden={!item.video}>
        {item.video ? (
          <CardVideo src={item.video} poster={item.image} label={item.name} />
        ) : item.image ? (
          <img className="pc-media" src={item.image} alt="" loading="lazy" />
        ) : (
          <div className="pc-media pc-placeholder">
            <Icon size={72} strokeWidth={1} />
          </div>
        )}
        <div className="pc-shade" />
      </div>

      <header className="pc-top">
        <span className="pc-number">{number}</span>
        <span className="pc-category">{item.category}</span>
        <Link to={href} className="pc-open" aria-label={`Open ${item.name}`} onClick={(e) => e.stopPropagation()}>
          <ArrowUpRight size={20} />
        </Link>
      </header>

      <div className="pc-tags">
        {!item.inStock && <span className="pc-tag pc-tag-out">Sold out</span>}
        {item.inStock && item.discount > 0 && <span className="pc-tag">−{item.discount}%</span>}
        {upiPrice !== null && <span className="pc-tag pc-tag-upi">{percent}% off with UPI</span>}
      </div>

      <div className="pc-body">
        <h3 className="pc-title">
          <Link to={href} onClick={(e) => e.stopPropagation()}>
            {item.name}
          </Link>
        </h3>
        <div className="pc-row">
          {item.description ? <p className="pc-desc">{item.description}</p> : <span />}
          <div className="pc-price">
            <strong>{rupees(item.price)}</strong>
            {item.oldPrice > 0 && <s>{rupees(item.oldPrice)}</s>}
          </div>
        </div>
        {upiPrice !== null && (
          <p className="pc-upi">
            Pay <strong>{rupees(upiPrice)}</strong> with UPI
          </p>
        )}

        <div className="pc-actions">
          <button type="button" className={`pc-btn pc-btn-ghost ${added ? "is-added" : ""}`} onClick={add} disabled={!item.inStock}>
            {added ? <Check size={16} /> : <Plus size={16} />}
            {added ? "Added" : "Add to cart"}
          </button>
          <button type="button" className="pc-btn pc-btn-buy" onClick={buy} disabled={!item.inStock}>
            {item.inStock ? "Buy now" : "Sold out"} {item.inStock && <ArrowUpRight size={16} />}
          </button>
        </div>
      </div>

      <footer className="pc-foot">
        <span>AUTOGADGETE® / {YEAR}</span>
        <span>OBJECT NO. {number}</span>
      </footer>
    </article>
  );
}
