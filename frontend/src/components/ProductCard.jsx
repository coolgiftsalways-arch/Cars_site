import { Link } from "react-router-dom";
import { Bike, Car, Package, Star } from "lucide-react";
import { assetUrl } from "../api/client";
import { rupees } from "../utils/format";
import UpiPrice from "./UpiPrice";

const ICONS = { bike: Bike, car: Car, cycle: Bike, universal: Package };

export function ProductImage({ product, src, className = "" }) {
  const image = src ?? product.images?.[0];
  if (image) return <img className={className} src={assetUrl(image)} alt={product.name} loading="lazy" />;
  // No photo yet but a video: show its first frame.
  const video = src === undefined && product.videos?.[0];
  if (video) return <video className={className} src={`${assetUrl(video)}#t=0.5`} muted playsInline preload="metadata" aria-label={product.name} />;
  const Icon = ICONS[product.vehicleType] || Package;
  return (
    <div className={`sf-placeholder ${className}`} aria-hidden="true">
      <Icon size={48} strokeWidth={1.2} />
    </div>
  );
}

export default function ProductCard({ product }) {
  const off = product.compareAtPrice ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;
  return (
    <Link to={`/product/${product.slug}`} className="sf-card">
      <div className="sf-card-media">
        <ProductImage product={product} />
        {off > 0 && <span className="sf-badge">−{off}%</span>}
        {!product.inStock && <span className="sf-badge sf-badge-muted">SOLD OUT</span>}
      </div>
      <div className="sf-card-body">
        <span className="sf-card-meta">{product.category?.name || product.vehicleType}</span>
        <h3>{product.name}</h3>
        <div className="sf-card-foot">
          <span className="sf-price">
            {rupees(product.price)}
            {product.compareAtPrice > 0 && <s>{rupees(product.compareAtPrice)}</s>}
          </span>
          {product.numReviews > 0 && (
            <span className="sf-rating">
              <Star size={13} fill="currentColor" /> {product.rating}
            </span>
          )}
        </div>
        <UpiPrice price={product.price} />
      </div>
    </Link>
  );
}
