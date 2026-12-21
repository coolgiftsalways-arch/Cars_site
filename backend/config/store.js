// Store rules shared by the storefront, checkout and emails. The server is the
// only place prices are calculated — the browser just displays these results.
import { env, isRazorpayConfigured } from "./env.js";

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar",
  "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa",
  "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka",
  "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

// The three worlds the storefront is built around (see the hero slideshow).
// "universal" shows on the Bikes, Cars and Cycles pages; "gadget" (desk gadgets, gifts…)
// shows only in the Shop, never on a vehicle page.
export const VEHICLE_TYPES = ["bike", "car", "cycle", "universal", "gadget"];

export const PAYMENT_METHODS = ["upi", "cod"];

//   awaiting_payment – online checkout started, money not received yet
//   expired          – never paid; stock was put back
//   pending          – a real order (paid online or COD placed)
//   processing / shipped / out_for_delivery / delivered / cancelled
export const ORDER_STATUSES = [
  "awaiting_payment", "expired", "pending", "processing",
  "shipped", "out_for_delivery", "delivered", "cancelled",
];

export const PLACED_STATUSES = ["pending", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"];

export const STATUS_LABELS = {
  awaiting_payment: "Awaiting payment",
  expired: "Payment not completed",
  pending: "Order placed",
  processing: "Processing",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const isUpiAvailable = () => isRazorpayConfigured();
export const isCodAvailable = () => env.store.codEnabled;

export function shippingFor(subtotal) {
  const { shippingFee, freeShippingAbove } = env.store;
  if (!shippingFee) return 0;
  if (freeShippingAbove > 0 && subtotal >= freeShippingAbove) return 0;
  return shippingFee;
}

export function deliveryFor(method) {
  const window = method === "upi" ? env.store.upiDelivery : env.store.codDelivery;
  return { minDays: Math.min(window.minDays, window.maxDays), maxDays: Math.max(window.minDays, window.maxDays) };
}

// COD advance: paid online to confirm a COD order (needs Razorpay).
export const codAdvanceFor = (total) =>
  isUpiAvailable() && env.store.codAdvance > 0 ? Math.min(env.store.codAdvance, Math.max(0, total)) : 0;

export const advancePaid = (order) =>
  order?.payment?.method === "cod" && order.payment.advancePaidAt ? order.payment.advance || 0 : 0;
export const amountDue = (order) => Math.max(0, (order?.total || 0) - advancePaid(order));

// All amounts are whole rupees. The payment-method discount comes off the
// subtotal; the total never drops below ₹1 (Razorpay's minimum charge).
// Coupon first, then the payment-method discount (UPI_DISCOUNT_PERCENT /
// COD_DISCOUNT_PERCENT) on what is left. The total never drops below ₹1.
export function priceOrder(subtotal, method, couponDiscount = 0) {
  const discountPercent =
    method === "upi" ? env.store.upiDiscountPercent : method === "cod" ? env.store.codDiscountPercent : 0;
  const shippingFee = shippingFor(subtotal);

  const coupon = Math.max(0, Math.min(Math.round(couponDiscount), subtotal + shippingFee - 1));
  const afterCoupon = subtotal - coupon;

  let discount = Math.round((afterCoupon * discountPercent) / 100);
  discount = Math.max(0, Math.min(discount, afterCoupon + shippingFee - 1));

  const total = afterCoupon - discount + shippingFee;
  const advance = method === "cod" ? codAdvanceFor(total) : 0;

  return {
    subtotal,
    couponDiscount: coupon,
    discount,
    discountPercent,
    shippingFee,
    total,
    advance,
    payNow: method === "cod" ? advance : total,
    payOnDelivery: method === "cod" ? total - advance : 0,
    delivery: deliveryFor(method),
  };
}

// What the storefront needs to know before checkout.
export function publicStoreConfig() {
  return {
    storeName: env.store.name,
    currency: "INR",
    maxQuantityPerItem: env.store.maxQuantityPerItem,
    shipping: { fee: env.store.shippingFee, freeAbove: env.store.freeShippingAbove },
    payment: {
      upi: {
        enabled: isUpiAvailable(),
        discountPercent: env.store.upiDiscountPercent,
        delivery: deliveryFor("upi"),
        windowMinutes: env.store.paymentWindowMinutes,
      },
      cod: {
        enabled: isCodAvailable(),
        discountPercent: env.store.codDiscountPercent,
        advance: codAdvanceFor(Infinity),
        delivery: deliveryFor("cod"),
      },
    },
    support: { email: env.store.supportEmail, phone: env.store.supportPhone, whatsapp: env.store.whatsapp },
    states: INDIAN_STATES,
    vehicleTypes: VEHICLE_TYPES,
  };
}
