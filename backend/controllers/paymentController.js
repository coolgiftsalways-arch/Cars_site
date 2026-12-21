// Razorpay results: the payment window's result, the browser redirect after
// paying through a payment link, and the server-to-server webhook.
import Order from "../models/Order.js";
import { env } from "../config/env.js";
import * as razorpay from "../services/paymentService.js";
import { PLACED_STATUSES, publicStoreConfig } from "../config/store.js";
import { expireOrder, markPaid, syncPayment } from "../services/orderService.js";

// GET /api/payments/config — what checkout should offer (UPI / COD, discounts, advance).
export function paymentConfig(req, res) {
  res.set("Cache-Control", "no-store");
  res.json(publicStoreConfig());
}

const RZP_ID = /^[A-Za-z0-9_]{6,60}$/;
const SIGNATURE = /^[a-f0-9]{64}$/;

// POST /api/payments/verify — the pop-up payment window says "paid".
// { razorpay_order_id, razorpay_payment_id, razorpay_signature }
// The signature proves Razorpay sent it; we still ask Razorpay for the payment
// (and capture it if needed) before the order counts as paid.
export async function verifyCheckoutPayment(req, res) {
  const {
    razorpay_order_id: rzpOrderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  } = req.body || {};

  const wellFormed =
    RZP_ID.test(String(rzpOrderId || "")) && RZP_ID.test(String(paymentId || "")) && SIGNATURE.test(String(signature || ""));
  let order = wellFormed ? await Order.findOne({ "payment.rzpOrderId": rzpOrderId }) : null;

  if (!order || !razorpay.verifyCheckoutSignature({ orderId: rzpOrderId, paymentId, signature })) {
    return res.status(400).json({ message: "We couldn't confirm this payment. If money was taken, it will show up in a minute." });
  }

  try {
    order = await syncPayment(order);
  } catch (error) {
    // Razorpay unreachable for a moment: the pay page keeps checking and the sweep catches up.
    console.warn(`Payment confirmation check failed for ${order.orderNumber}: ${error.message}`);
  }

  res.set("Cache-Control", "no-store");
  res.json({ placed: PLACED_STATUSES.includes(order.status), status: order.status });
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
    } else {
      // Pop-up payments (Razorpay order): payment.captured / order.paid, or
      // payment.authorized on accounts that capture by hand.
      const rzpOrderId = payment?.order_id || event?.payload?.order?.entity?.id;
      const popupOrder =
        typeof rzpOrderId === "string" && RZP_ID.test(rzpOrderId)
          ? await Order.findOne({ "payment.rzpOrderId": rzpOrderId })
          : null;

      if (popupOrder) {
        if (["payment.captured", "order.paid"].includes(event.event) && typeof payment?.id === "string") {
          await markPaid(popupOrder._id, payment.id);
        } else if (["payment.authorized", "order.paid"].includes(event.event)) {
          await syncPayment(popupOrder);
        }
      }
    }
  } catch (error) {
    console.error("Razorpay webhook handling failed:", error.message);
  }

  res.json({ ok: true });
}
