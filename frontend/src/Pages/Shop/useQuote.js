// Live prices for the cart: asks the backend whenever the cart changes.
import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { useCart } from "../../context/CartContext";

export default function useQuote() {
  const { items, syncFromQuote } = useCart();
  const [quote, setQuote] = useState(null);
  const [problems, setProblems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const signature = JSON.stringify(items.map((item) => [item.productId, item.color, item.quantity]));

  useEffect(() => {
    if (!items.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- empty cart needs no request
      setQuote(null);
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    api("/orders/quote", { method: "POST", body: { items }, signal: controller.signal })
      .then((data) => {
        setQuote(data);
        setError("");
        if (data.problems.length) {
          setProblems(data.problems);
          syncFromQuote(data.items);
        }
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        // Everything in the cart is gone (deleted products) — empty it.
        if (err.data?.code === "CART_EMPTY") syncFromQuote([]);
        setError(err.message);
      })
      .finally(() => !controller.signal.aborted && setLoading(false));
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return { quote, problems, clearProblems: () => setProblems([]), error, loading };
}
