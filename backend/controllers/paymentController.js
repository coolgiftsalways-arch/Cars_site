// Razorpay results: the browser redirect after paying, and the server-to-server webhook.
import Order from "../models/Order.js";
import { env } from "../config/env.js";
import { publicStoreConfig } from "../config/store.js";
import * as razorpay from "../services/paymentService.js";
import { expireOrder, markPaid } from "../services/orderService.js";

// GET /api/payments/config — what checkout should offer (UPI / COD, discounts, advance).
export function paymentConfig(req, res) {
  res.set("Cache-Control", "no-store");
  res.json(publicStoreConfig());
}

// GET /api/payments/callback
// Razorpay sends the customer's browser here after they pay through the link.
export async function paymentCallback(req, res) {
  const {
    razorpay_payment_id: paymentId,
    razorpay_payment_link_id: linkId,
    razorpay_payment_link_reference_id: referenceId,
    razorpay_payment_link_status: status,
    razorpay_signature: signature,
  } = req.query;

  const allStrings = [paymentId, linkId, referenceId, status, signature].every(
    (value) => typeof value === "string" && value.length > 0 && value.length < 200,
  );

  const order = allStrings ? await Order.findOne({ "payment.linkId": linkId }) : null;
  const site = order?.links?.site || env.clientUrl;
  if (!order) return res.redirect(`${site}/order-failed`);

  // Proves this redirect really came from Razorpay and not a typed-in address.
  const genuine = razorpay.verifyCallbackSignature({ linkId, referenceId, status, paymentId, signature });
  if (!genuine || status !== "paid") return res.redirect(`${site}/order-failed?order=${order.accessToken}`);

  await markPaid(order._id, paymentId);
  res.redirect(`${site}/order-success?order=${order.accessToken}`);
}

// POST /api/payments/razorpay/webhook (raw body — mounted before express.json in server.js)
// Confirms the order even if the customer closes the page right after paying.
export async function razorpayWebhook(req, res) {
  const rawBody = Buffer.isBuffer(req.body) ? req.body : null;

  if (!env.razorpay.webhookSecret) return res.status(503).json({ message: "Webhook secret is not configured." });
  if (!razorpay.verifyWebhookSignature(rawBody, req.get("x-razorpay-signature"))) {
    return res.status(400).json({ message: "Invalid signature." });
  }

  let event;
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return res.status(400).json({ message: "Invalid payload." });
  }

  // Always answer 200 from here on so Razorpay doesn't keep retrying.
  try {
    const link = event?.payload?.payment_link?.entity;
    const payment = event?.payload?.payment?.entity;
    const order = typeof link?.id === "string" ? await Order.findOne({ "payment.linkId": link.id }) : null;

    if (order) {
      if (event.event === "payment_link.paid") {
        await markPaid(order._id, typeof payment?.id === "string" ? payment.id : "");
      } else if (["payment_link.expired", "payment_link.cancelled"].includes(event.event)) {
        await expireOrder(order._id, { cancelLink: false });
      }
    }
  } catch (error) {
    console.error("Razorpay webhook handling failed:", error.message);
  }

  res.json({ ok: true });
}
