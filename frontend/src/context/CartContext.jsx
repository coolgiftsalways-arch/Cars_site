// The cart lives in the browser (localStorage). It only stores what was
// chosen — prices and stock always come from the backend (/api/orders/quote).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { trackAddToCart } from "../utils/metaPixel";

const CART_KEY = "ag_cart";
const COUPON_KEY = "ag_coupon";
const CartContext = createContext(null);

const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);
  // Coupon code typed at checkout (the backend decides whether it applies).
  const [couponCode, setCouponState] = useState(() => {
    try {
      return localStorage.getItem(COUPON_KEY) || "";
    } catch {
      return "";
    }
  });
  const setCouponCode = useCallback((code) => {
    const clean = String(code || "").trim().toUpperCase().replace(/\s+/g, "").slice(0, 20);
    setCouponState(clean);
    try {
      if (clean) localStorage.setItem(COUPON_KEY, clean);
      else localStorage.removeItem(COUPON_KEY);
    } catch {
      /* private mode */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      /* private mode */
    }
  }, [items]);

  const add = useCallback((product, { color = "", quantity = 1 } = {}) => {
    const key = `${product.id}:${color}`;
    trackAddToCart(product, quantity); // Meta Pixel: AddToCart
    setItems((current) => {
      const existing = current.find((item) => item.key === key);
      if (existing) return current.map((item) => (item.key === key ? { ...item, quantity: item.quantity + quantity } : item));
      return [...current, { key, productId: product.id, slug: product.slug, color, quantity }];
    });
  }, []);

  const setQuantity = useCallback((key, quantity) => {
    setItems((current) =>
      quantity <= 0 ? current.filter((item) => item.key !== key) : current.map((item) => (item.key === key ? { ...item, quantity } : item)),
    );
  }, []);

  const remove = useCallback((key) => setItems((current) => current.filter((item) => item.key !== key)), []);
  const clear = useCallback(() => {
    setItems([]);
    setCouponCode("");
  }, [setCouponCode]);

  // Make the cart match what the server says (sold out items removed, quantities trimmed).
  const syncFromQuote = useCallback((quoteItems) => {
    setItems((current) => {
      const next = quoteItems.map((line) => ({
        key: line.key || `${line.productId}:${line.color}`,
        productId: line.productId,
        slug: line.slug,
        color: line.color,
        quantity: line.quantity,
      }));
      return JSON.stringify(next) === JSON.stringify(current) ? current : next;
    });
  }, []);

  // Puts back a cart saved on the server (the "restore your cart" link we send on WhatsApp).
  const replaceItems = useCallback((saved) => {
    setItems(
      (saved || [])
        .filter((item) => item.productId && item.quantity > 0)
        .map((item) => ({
          key: `${item.productId}:${item.color || ""}`,
          productId: item.productId,
          slug: item.slug,
          color: item.color || "",
          quantity: item.quantity,
        })),
    );
  }, []);

  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const value = useMemo(
    () => ({ items, count, add, setQuantity, remove, clear, replaceItems, syncFromQuote, couponCode, setCouponCode }),
    [items, count, add, setQuantity, remove, clear, replaceItems, syncFromQuote, couponCode, setCouponCode],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => useContext(CartContext);