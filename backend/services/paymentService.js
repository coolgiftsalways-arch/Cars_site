// Razorpay payments. Two ways to take the money (RAZORPAY_FLOW):
//
// "popup" (default) — Razorpay Orders + Standard Checkout. For every online order
// we create one Razorpay order (the full total for UPI, or the advance for COD)
// and the payment window opens straight on our pay page, with the customer's
// name, mobile and email already filled in, UPI apps first.
//
// "link" — Razorpay Payment Links: one fixed-amount link per order, shown as a
// QR code plus a "Pay" button that opens Razorpay's own page.
//
// Either way Razorpay tells us the result more than one way (any one is
// enough): the signed result from the payment window or redirect, a webhook,
// and our own status check (pay page polling + the background sweep).
//
// Docs: https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/
//       https://razorpay.com/docs/api/payments/payment-links/
import crypto from "node:crypto";
import { env, isRazorpayConfigured } from "../config/env.js";

export const isConfigured = isRazorpayConfigured;

async function request(path, { method = "GET", body } = {}) {
  if (!isConfigured()) throw new Error("Razorpay is not set up (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET).");

  const { keyId, keySecret, apiUrl } = env.razorpay;
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.error?.description || `Razorpay request failed (${response.status})`);
    error.status = response.status;
    error.code = data?.error?.code;
    throw error;
  }
  return data;
}

// amount is in rupees; Razorpay wants paise.
export function createPaymentLink({ amount, referenceId, description, customer, expiresAt, callbackUrl, notes }) {
  const payload = {
    amount: Math.round(amount * 100),
    currency: "INR",
    accept_partial: false,
    reference_id: referenceId,
    description: description.slice(0, 250),
    customer,
    notify: { sms: false, email: false },
    reminder_enable: false,
    expire_by: Math.floor(expiresAt.getTime() / 1000),
    callback_url: callbackUrl,
    callback_method: "get",
    notes,
  };

  if (env.razorpay.upiOnly) {
    payload.options = { checkout: { method: { upi: true, card: false, netbanking: false, wallet: false } } };
  }

  return request("/payment_links", { method: "POST", body: payload });
}

// ---------- Orders + Standard Checkout ("popup") ----------

// amount is in rupees; Razorpay wants paise.
export function createOrder({ amount, receipt, notes }) {
  return request("/orders", {
    method: "POST",
    body: { amount: Math.round(amount * 100), currency: "INR", receipt: String(receipt).slice(0, 40), notes },
  });
}

export const fetchOrderPayments = (orderId) => request(`/orders/${encodeURIComponent(orderId)}/payments`);

// amountPaise: the payment's own amount, exactly as Razorpay reported it.
export const capturePayment = (paymentId, amountPaise) =>
  request(`/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: "POST",
    body: { amount: amountPaise, currency: "INR" },
  });

// ---------- Payment Links ("link") ----------

export const fetchPaymentLink = (linkId) => request(`/payment_links/${encodeURIComponent(linkId)}`);

export const cancelPaymentLink = (linkId) =>
  request(`/payment_links/${encodeURIComponent(linkId)}/cancel`, { method: "POST" });

const hmac = (secret, value) => crypto.createHmac("sha256", secret).update(value).digest("hex");

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

// Proves the "you have paid" redirect really came from Razorpay.
export function verifyCallbackSignature({ linkId, referenceId, status, paymentId, signature }) {
  if (!isConfigured() || !signature) return false;
  const expected = hmac(env.razorpay.keySecret, `${linkId}|${referenceId}|${status}|${paymentId}`);
  return safeEqual(expected, signature);
}

// Proves the payment window's "paid" result really came from Razorpay.
export function verifyCheckoutSignature({ orderId, paymentId, signature }) {
  if (!isConfigured() || !orderId || !paymentId || !signature) return false;
  return safeEqual(hmac(env.razorpay.keySecret, `${orderId}|${paymentId}`), signature);
}

// Proves a webhook body really came from Razorpay. rawBody = exact bytes received.
export function verifyWebhookSignature(rawBody, signature) {
  const secret = env.razorpay.webhookSecret;
  if (!secret || !signature || !rawBody) return false;
  return safeEqual(hmac(secret, rawBody), signature);
}
