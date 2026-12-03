export const rupees = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN")}`;

export const formatDate = (value, withTime = false) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
      })
    : "";

export const VEHICLES = [
  { value: "", label: "All" },
  { value: "bike", label: "Bikes" },
  { value: "car", label: "Cars" },
  { value: "cycle", label: "Cycles" },
];

export const STATUS_LABELS = {
  awaiting_payment: "Awaiting payment",
  expired: "Payment not completed",
  pending: "New",
  processing: "Processing",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

// A random key so a double-clicked checkout creates one order, not two.
export const randomKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, "0")).join("");
