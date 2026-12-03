// Store settings from the backend (UPI discount, COD, delivery days…), loaded once per visit.
import { useEffect, useState } from "react";
import { api } from "../api/client";

let cached = null;
let pending = null;

function loadConfig() {
  if (cached) return Promise.resolve(cached);
  pending ||= api("/payments/config")
    .then((config) => (cached = config))
    .catch(() => {
      pending = null; // try again next time
      return null;
    });
  return pending;
}

export default function useStoreConfig() {
  const [config, setConfig] = useState(cached);
  useEffect(() => {
    if (cached) return undefined;
    let alive = true;
    loadConfig().then((value) => alive && setConfig(value));
    return () => {
      alive = false;
    };
  }, []);
  return config;
}

// % off for UPI payments, or 0 when UPI is off / there is no discount.
export const upiPercentOf = (config) =>
  config?.payment?.upi?.enabled ? config.payment.upi.discountPercent || 0 : 0;

export const upiPriceFor = (price, percent) => (percent > 0 ? price - Math.round((price * percent) / 100) : price);
