// Products for the designed pages (Home, Bikes, Cars, Cycles), loaded from the backend
// and reshaped into the fields those cards use. Add/edit products in the admin panel.
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, assetUrl } from "../api/client";
import { useCart } from "../context/CartContext";

const VEHICLE_LABEL = { bike: "Bike", car: "Car", cycle: "Cycle", universal: "Universal" };

// Backend product → the shape the page cards expect.
export function toCard(product) {
  const oldPrice = product.compareAtPrice > product.price ? product.compareAtPrice : 0;
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.shortDescription || "",
    category: product.category?.name || `${VEHICLE_LABEL[product.vehicleType] || ""} Accessories`.trim(),
    vehicleType: product.vehicleType,
    price: product.price,
    oldPrice,
    discount: oldPrice ? Math.round(((oldPrice - product.price) / oldPrice) * 100) : 0,
    rating: product.rating ? Number(product.rating).toFixed(1) : "",
    reviews: product.numReviews || 0,
    badge: !product.inStock ? "SOLD OUT" : product.featured ? "FEATURED" : "",
    image: product.images?.[0] ? assetUrl(product.images[0]) : "",
    video: product.videos?.[0] ? assetUrl(product.videos[0]) : "",
    inStock: product.inStock,
    product,
  };
}

// query: e.g. { vehicleType: "bike" } or { featured: "true" }. Returns null while loading.
export function useStoreProducts(query, { fallbackToLatest = false } = {}) {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState("");
  const key = JSON.stringify(query);

  useEffect(() => {
    const controller = new AbortController();
    const load = (q) => api("/products", { query: { limit: 60, ...q }, signal: controller.signal });
    load(JSON.parse(key))
      .then(async (data) => {
        // e.g. no featured products yet → show the newest instead.
        const items = data.items.length || !fallbackToLatest ? data.items : (await load({})).items;
        setProducts(items.map(toCard));
        setError("");
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message || "Could not load products.");
        setProducts([]);
      });
    return () => controller.abort();
  }, [key, fallbackToLatest]);

  return { products, error };
}

// Categories for the filter buttons, taken from the products themselves.
export const categoriesOf = (products) => ["All", ...new Set((products || []).map((item) => item.category))];

// "Add to cart" / "Buy now" using the real cart (saved in the browser, checked by the backend).
export function useShopActions(showMessage = () => {}) {
  const { add } = useCart();
  const navigate = useNavigate();

  const addToCart = useCallback(
    (item) => {
      if (!item.inStock) {
        showMessage(`${item.name} is sold out right now.`);
        return false;
      }
      add(item.product, { color: item.product.colors?.[0] || "" });
      showMessage(`${item.name} added to cart`);
      return true;
    },
    [add, showMessage],
  );

  const buyNow = useCallback(
    (item) => {
      if (addToCart(item)) navigate("/checkout");
    },
    [addToCart, navigate],
  );

  const openProduct = useCallback((item) => navigate(`/product/${item.slug}`), [navigate]);

  return { addToCart, buyNow, openProduct };
}
