// Background job for unpaid online checkouts. Once a minute it asks Razorpay
// about every checkout still waiting for money: paid ones become real orders
// (covers the customer who paid and closed the page), ones whose payment
// window has passed are closed and their stock goes back on the shelf.
import Order from "../models/Order.js";
import { env } from "../config/env.js";
import { isDbReady } from "../config/db.js";
import * as razorpay from "./paymentService.js";
import { expireOrder, syncPayment } from "./orderService.js";

const SWEEP_EVERY_MS = 60 * 1000;
const GRACE_MS = 2 * 60 * 1000; // extra time for a payment made at the last second
const GIVE_UP_MS = 60 * 60 * 1000; // close it even if Razorpay can't be reached
// Pop-up payments can't be switched off at Razorpay like a payment link, so
// checkouts closed in the last few hours are checked for a late payment.
const LATE_CHECK_EVERY = 5; // sweeps
const LATE_WINDOW_MS = 3 * 60 * 60 * 1000;

let running = false;
let sweeps = 0;

export async function sweepPendingPayments() {
  if (running || !isDbReady()) return { checked: 0, paid: 0, expired: 0 };
  running = true;
  const result = { checked: 0, paid: 0, expired: 0 };

  try {
    const orders = await Order.find({ status: "awaiting_payment" }).sort({ createdAt: 1 }).limit(200);
    const windowMs = env.store.paymentWindowMinutes * 60 * 1000;

    for (const order of orders) {
      result.checked += 1;
      const deadline = (order.payment?.linkExpiresAt?.getTime() ?? order.createdAt.getTime() + windowMs) + GRACE_MS;

      let current = order;
      let reachedRazorpay = true;
      if ((order.payment?.linkId || order.payment?.rzpOrderId) && razorpay.isConfigured()) {
        try {
          current = await syncPayment(order);
        } catch (error) {
          reachedRazorpay = false;
          console.warn(`Payment check failed for ${order.orderNumber}: ${error.message}`);
        }
      }

      if (current.status !== "awaiting_payment") {
        result.paid += 1;
        continue;
      }

      // Don't close an order we couldn't check — unless it is long overdue.
      const safeToExpire = reachedRazorpay || Date.now() > deadline + GIVE_UP_MS;
      if (Date.now() > deadline && safeToExpire) {
        await expireOrder(order._id, { message: "Payment window closed without payment." });
        result.expired += 1;
      }
    }

    sweeps += 1;
    if (sweeps % LATE_CHECK_EVERY === 1 && razorpay.isConfigured()) {
      const recent = await Order.find({
        status: "expired",
        "payment.rzpOrderId": { $exists: true },
        "payment.linkExpiresAt": { $gt: new Date(Date.now() - LATE_WINDOW_MS) },
      })
        .sort({ createdAt: 1 })
        .limit(100);
      for (const order of recent) {
        try {
          const current = await syncPayment(order);
          if (current.status !== "expired") result.paid += 1;
        } catch (error) {
          console.warn(`Late payment check failed for ${order.orderNumber}: ${error.message}`);
        }
      }
    }
  } catch (error) {
    console.error("Payment sweep failed:", error.message);
  } finally {
    running = false;
  }
  return result;
}

export function startPaymentSweep() {
  const timer = setInterval(sweepPendingPayments, SWEEP_EVERY_MS);
  timer.unref();
  setTimeout(sweepPendingPayments, 5000).unref(); // catch up after a restart
  return () => clearInterval(timer);
}
