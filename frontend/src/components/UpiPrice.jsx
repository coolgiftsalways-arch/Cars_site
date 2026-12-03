import useStoreConfig, { upiPercentOf, upiPriceFor } from "../hooks/useStoreConfig";
import { rupees } from "../utils/format";
import "../Style/UpiPrice.css";

// "₹449 with UPI · 50% off" — only when the store gives a UPI discount.
export default function UpiPrice({ price, className = "" }) {
  const percent = upiPercentOf(useStoreConfig());
  if (!percent || !price) return null;
  return (
    <span className={`sf-upi-price ${className}`}>
      {rupees(upiPriceFor(price, percent))} with UPI · {percent}% off
    </span>
  );
}
