import { Bike, Car, Package } from "lucide-react";
import { assetUrl } from "../api/client";
import { toCard, useShopActions } from "../hooks/useStoreProducts";
import PosterCard from "./PosterCard";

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

// Product card for the Shop and "You may also like": the poster-style card.
export default function ProductCard({ product, index = 0 }) {
  const { addToCart, buyNow } = useShopActions();
  return <PosterCard item={toCard(product)} index={index} onAdd={addToCart} onBuy={buyNow} />;
}
