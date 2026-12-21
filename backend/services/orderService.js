// Everything that changes an order: taking and returning stock, turning a
// checkout into a real order, recording payments, moving an order through
// its statuses, and sending the matching emails.
import crypto from "node:crypto";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { env } from "../config/env.js";
import { PLACED_STATUSES } from "../config/store.js";
import { badRequest, conflict } from "../utils/apiResponse.js";
import { generateOrderNumber } from "../utils/orderNumber.js";
import * as razorpay from "./paymentService.js";
import { customerOrderEmail, newOrderAlert, sendMail } from "./emailService.js";
import { runInBackground } from "./background.js";
import { countCouponUse } from "./couponService.js";
import { markCartRecovered } from "./abandonedCartService.js";
import { isMetaCapiConfigured, sendPurchaseToMeta } from "./metaConversions.js";
import * as shipway from "./shipway.js";
import * as shiprocket from "./shiprocket.js";

// ---------- stock ----------

// Takes stock for every item. If any runs out, everything taken so far goes
// back and that item is returned (null means success).
export async function reserveStock(items) {
  const taken = [];
  for (const item of items) {
    const result = await Product.updateOne(
      { _id: item.product, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
    );
    if (result.modifiedCount === 0) {
      await releaseStock(taken);
      return item;
    }
    taken.push(item);
  }
  return null;
}

export async function releaseStock(items) {
  for (const item of items) {
    await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
  }
}

// ---------- emails ----------

async function logEmail(orderId, entry) {
  await Order.updateOne({ _id: orderId }, { $push: { emails: { $each: [{ ...entry, at: new Date() }], $slice: -40 } } });
}

export async function sendOrderEmail(orderId, type) {
  const order = await Order.findById(orderId);
  if (!order) return { ok: false, error: "Order not found." };

  const { subject, html, text } = customerOrderEmail(order, type);
  const to = order.customer.email;
  const result = await sendMail({ to, subject, html, text });
  await logEmail(order._id, { type, to, ok: result.ok, error: result.ok ? "" : result.error });
  if (!result.ok && !result.skipped) console.error(`Email "${type}" failed for ${order.orderNumber}: ${result.error}`);
  return result;
}

async function sendAdminAlert(orderId) {
  if (!env.orderAlertEmail) return;
  const order = await Order.findById(orderId);
  if (!order) return;
  const { subject, html, text } = newOrderAlert(order);
  const result = await sendMail({ to: env.orderAlertEmail, subject, html, text, replyTo: order.customer.email });
  await logEmail(order._id, { type: "admin-alert", to: env.orderAlertEmail, ok: result.ok, error: result.ok ? "" : result.error });
}

// Called once, the moment an order becomes real (COD placed / online paid).
function announceNewOrder(order) {
  runInBackground(`confirmation email ${order.orderNumber}`, () => sendOrderEmail(order._id, "confirmation"));
  runInBackground(`admin alert ${order.orderNumber}`, () => sendAdminAlert(order._id));
  runInBackground(`abandoned cart ${order.orderNumber}`, () => markCartRecovered(order));
  if (isMetaCapiConfigured()) {
    // One retry a minute later if Meta can't be reached.
    runInBackground(`meta purchase ${order.orderNumber}`, () =>
      sendPurchaseToMeta(order._id).catch(
        (error) =>
          new Promise((resolve, reject) => {
            console.warn(`Meta Purchase for ${order.orderNumber} failed, retrying: ${error.message}`);
            setTimeout(() => sendPurchaseToMeta(order._id).then(resolve, reject), env.isTest ? 10 : 60000).unref?.();
          }),
      ),
    );
  }
}

// ---------- creating orders ----------

export const newAccessToken = () => crypto.randomBytes(16).toString("hex");

// Saves a new order, retrying if the random order number is already taken.
export async function saveNewOrder(order) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    order.orderNumber = generateOrderNumber();
    try {
      await order.save();
      return order;
    } catch (error) {
      if (!(error?.code === 11000 && error?.keyPattern?.orderNumber)) throw error;
    }
  }
  throw new Error("Could not generate a unique order number.");
}

// Cash on Delivery without an advance: the order is real straight away.
export async function placeCodOrder(order) {
  const now = new Date();
  order.status = "pending";
  order.placedAt = now;
  order.seenByAdmin = false;
  order.payment.status = "pending";
  order.timeline.push({ status: "pending", message: "Order placed — Cash on Delivery.", at: now });
  await saveNewOrder(order);
  await countCouponUse(order.coupon?.code, 1);
  announceNewOrder(order);
  return order;
}

// ---------- online payments ----------

// Records a successful payment exactly once, however many times Razorpay
// (or our own status check) reports it.
export async function markPaid(orderId, paymentId = "") {
  const now = new Date();

  const current = await Order.findById(orderId).select("payment.method payment.advance total");
  if (!current) return null;
  const codAdvance = current.payment.method === "cod";
  const due = current.total - (current.payment.advance || 0);

  const order = await Order.findOneAndUpdate(
    {
      _id: orderId,
      "payment.method": codAdvance ? "cod" : "upi",
      "payment.status": { $in: ["pending", "failed"] },
      status: { $in: ["awaiting_payment", "expired"] },
    },
    {
      $set: codAdvance
        ? {
            status: "pending",
            placedAt: now,
            seenByAdmin: false,
            "payment.status": "pending", // the cash balance is still to be collected
            "payment.paymentId": paymentId,
            "payment.advancePaidAt": now,
          }
        : {
            status: "pending",
            placedAt: now,
            seenByAdmin: false,
            "payment.status": "paid",
            "payment.paymentId": paymentId,
            "payment.paidAt": now,
          },
      $push: {
        timeline: {
          status: "pending",
          message: codAdvance
            ? `₹${current.payment.advance.toLocaleString("en-IN")} advance received — order confirmed. Pay ₹${due.toLocaleString("en-IN")} in cash on delivery.`
            : "Payment received. Your order is confirmed.",
          at: now,
        },
      },
    },
    { new: true },
  );

  if (!order) return null; // already recorded
  await countCouponUse(order.coupon?.code, 1);

  // Rare: the money arrived after the payment window closed and the stock was
  // already put back. Take it again if we still can.
  if (!order.stockReserved) {
    const missing = await reserveStock(order.items);
    if (missing) {
      order.attention = `Paid after the payment window closed and "${missing.name}" is now out of stock. Restock it or refund the customer.`;
      await Order.updateOne({ _id: order._id }, { $set: { attention: order.attention } });
      console.warn(`Order ${order.orderNumber} needs attention: ${order.attention}`);
    } else {
      order.stockReserved = true;
      await Order.updateOne({ _id: order._id }, { $set: { stockReserved: true } });
    }
  }

  announceNewOrder(order);
  return order;
}

// Gives up on a checkout that was never paid: stock goes back and the payment
// link is closed so it can't be paid later by accident.
export async function expireOrder(orderId, { cancelLink = true, message } = {}) {
  const before = await Order.findOneAndUpdate(
    { _id: orderId, status: "awaiting_payment" },
    {
      $set: { status: "expired", "payment.status": "failed", stockReserved: false },
      $push: { timeline: { status: "expired", message: message || "Payment was not completed.", at: new Date() } },
    },
    { new: false },
  );
  if (!before) return null;

  if (before.stockReserved) await releaseStock(before.items);

  if (cancelLink && before.payment?.linkId && razorpay.isConfigured()) {
    runInBackground(`cancel payment link ${before.orderNumber}`, () =>
      razorpay.cancelPaymentLink(before.payment.linkId).catch(() => {}),
    );
  }
  return before;
}

// Pop-up payments: a payment Razorpay has "authorized" but not yet "captured"
// (accounts set to manual capture) is captured here, so the money is really taken.
async function capturedPaymentFor(rzpOrderId) {
  const list = await razorpay.fetchOrderPayments(rzpOrderId);
  const payments = Array.isArray(list?.items) ? list.items : [];
  const captured = payments.find((payment) => payment.status === "captured");
  if (captured) return captured;

  const authorized = payments.find((payment) => payment.status === "authorized");
  if (!authorized) return null;
  try {
    const result = await razorpay.capturePayment(authorized.id, authorized.amount);
    if (result?.status === "captured") return result;
  } catch (error) {
    // Captured meanwhile by Razorpay or another check: look again below.
    console.warn(`Capture of ${authorized.id} failed: ${error.message}`);
  }
  const again = await razorpay.fetchOrderPayments(rzpOrderId);
  return (Array.isArray(again?.items) ? again.items : []).find((payment) => payment.status === "captured") || null;
}

// Asks Razorpay whether an unpaid order has been paid meanwhile. Returns the up-to-date order.
export async function syncPayment(order) {
  const unpaid = ["awaiting_payment", "expired"].includes(order.status);
  if (!unpaid || !razorpay.isConfigured()) return order;

  if (order.payment?.rzpOrderId) {
    const payment = await capturedPaymentFor(order.payment.rzpOrderId);
    if (!payment) return order;
    await markPaid(order._id, typeof payment.id === "string" ? payment.id : "");
    return Order.findById(order._id);
  }

  if (!order.payment?.linkId) return order;

  const link = await razorpay.fetchPaymentLink(order.payment.linkId);
  if (link.status === "paid") {
    const payments = Array.isArray(link.payments) ? link.payments : [];
    const captured = payments.find((payment) => payment.status === "captured") || payments[0];
    await markPaid(order._id, captured?.payment_id || "");
    return Order.findById(order._id);
  }
  return order;
}

// ---------- admin status changes ----------

const timelineMessage = (status, order) => {
  switch (status) {
    case "pending": return "Order received.";
    case "processing": return "Your order is confirmed and being prepared.";
    case "shipped": {
      const { courier, awb } = order.shipping || {};
      return `Your order has shipped${courier ? ` with ${courier}` : ""}.${awb ? ` Tracking number ${awb}.` : ""}`;
    }
    case "out_for_delivery": return "Out for delivery.";
    case "delivered": return "Delivered.";
    case "cancelled": return "Order cancelled.";
    default: return "Order updated.";
  }
};

const STATUS_EMAILS = ["shipped", "out_for_delivery", "delivered", "cancelled"];

export async function changeOrderStatus(order, nextStatus, { reason = "", notify = true } = {}) {
  const previous = order.status;

  if (!PLACED_STATUSES.includes(nextStatus)) throw badRequest("That is not a valid order status.");
  if (!PLACED_STATUSES.includes(previous)) throw conflict("This checkout was never paid, so it has no order status to change.");
  if (previous === nextStatus) return { order, changed: false };

  const now = new Date();
  const isCod = order.payment.method === "cod";

  if (nextStatus === "cancelled") {
    // Cancel the shipment in Shipway too (best effort — not possible once the courier has it).
    const ship = order.shipping;
    if (ship?.provider === "shipway" && ship.pushedAt && !ship.testMode && shipway.isConfigured()) {
      try {
        await shipway.cancel({ awb: ship.awb, orderNumber: shipway.shipwayId(order) });
        ship.providerStatus = "CANCELLED";
      } catch (error) {
        ship.lastError = `Couldn't cancel in Shipway: ${error.message}`;
      }
    }
    if (ship?.provider === "shiprocket" && ship.pushedAt && !ship.testMode && shiprocket.isConfigured()) {
      try {
        await shiprocket.cancel({ awb: ship.awb, srOrderId: ship.srOrderId });
        ship.providerStatus = "CANCELLED";
      } catch (error) {
        ship.lastError = `Couldn't cancel in Shiprocket: ${error.message}`;
      }
    }
    if (order.stockReserved) {
      await releaseStock(order.items);
      order.stockReserved = false;
    }
    order.cancelledAt = now;
    order.cancelReason = reason;
    await countCouponUse(order.coupon?.code, -1);
    if (isCod && order.payment.status === "pending") order.payment.status = "failed";
  } else {
    if (previous === "cancelled") {
      if (order.payment.status === "refunded") {
        throw conflict("This order has been refunded, so it can't be re-opened.");
      }
      const missing = await reserveStock(order.items);
      if (missing) throw conflict(`Can't re-open this order — "${missing.name}" doesn't have enough stock.`);
      order.stockReserved = true;
      await countCouponUse(order.coupon?.code, 1);
      order.cancelledAt = undefined;
      order.cancelReason = "";
      if (isCod && order.payment.status === "failed") order.payment.status = "pending";
    }

    const hasShipped = ["shipped", "out_for_delivery", "delivered"].includes(nextStatus);
    if (hasShipped && !order.shipping.shippedAt) order.shipping.shippedAt = now;
    if (!hasShipped) order.shipping.shippedAt = undefined;

    if (nextStatus === "delivered") {
      order.shipping.deliveredAt = now;
      // Cash is collected at the door.
      if (isCod && order.payment.status === "pending") {
        order.payment.status = "paid";
        order.payment.paidAt = now;
      }
    } else if (previous === "delivered") {
      order.shipping.deliveredAt = undefined;
      if (isCod && order.payment.status === "paid") {
        order.payment.status = "pending";
        order.payment.paidAt = undefined;
      }
    }
  }

  order.status = nextStatus;
  order.timeline.push({ status: nextStatus, message: timelineMessage(nextStatus, order), at: now });
  await order.save();

  if (notify && STATUS_EMAILS.includes(nextStatus)) {
    runInBackground(`${nextStatus} email ${order.orderNumber}`, () => sendOrderEmail(order._id, nextStatus));
  }
  return { order, changed: true, previous };
}

// Records a refund made in the Razorpay dashboard (or undoes that record).
export async function setRefunded(order, refunded) {
  if (order.payment.method !== "upi") throw badRequest("Only online payments can be marked as refunded.");

  if (refunded) {
    if (order.payment.status !== "paid") throw conflict("Only a paid order can be refunded.");
    order.payment.status = "refunded";
    order.payment.refundedAt = new Date();
    order.timeline.push({ status: order.status, message: "Refund issued.", at: new Date() });
  } else {
    if (order.payment.status !== "refunded") return order;
    order.payment.status = "paid";
    order.payment.refundedAt = undefined;
  }
  await order.save();
  return order;
}
