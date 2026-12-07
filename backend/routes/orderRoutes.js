import { Router } from "express";
import {
  adminGetOrder,
  adminListOrders,
  adminResendEmail,
  adminStats,
  adminSyncPayment,
  adminUpdateOrder,
  cancelPayment,
  checkout,
  getOrder,
  myOrders,
  orderStatus,
  quote,
  trackOrder,
} from "../controllers/orderController.js";
import {
  couriers,
  send,
  ship,
  shiprocketCouriers,
  shiprocketSend,
  shiprocketShip,
  shiprocketSync,
  sync,
  track,
} from "../controllers/shippingController.js";
import { admin, optionalAuth, protect } from "../middleware/authMiddleware.js";
import { checkoutLimiter, statusLimiter, trackLimiter } from "../middleware/rateLimiters.js";

const router = Router();

router.post("/quote", quote);
router.post("/checkout", checkoutLimiter, optionalAuth, checkout);

// These fixed paths must stay above "/:token".
router.get("/mine", protect, myOrders);
router.get("/track/:orderNumber", trackLimiter, trackOrder);

router.get("/admin", protect, admin, adminListOrders);
router.get("/admin/stats", protect, admin, adminStats);
router.get("/admin/:id", protect, admin, adminGetOrder);
router.patch("/admin/:id", protect, admin, adminUpdateOrder);
router.post("/admin/:id/sync-payment", protect, admin, adminSyncPayment);
router.post("/admin/:id/resend-email", protect, admin, adminResendEmail);
// Shipway
router.get("/admin/:id/couriers", protect, admin, couriers);
router.post("/admin/:id/ship", protect, admin, ship); // book courier + AWB + label + pickup
router.post("/admin/:id/send", protect, admin, send); // only add the order in Shipway
router.post("/admin/:id/sync", protect, admin, sync); // pick up the AWB booked in Shipway
router.post("/admin/:id/tracking", protect, admin, track); // Shipway or Shiprocket
// Shiprocket
router.get("/admin/:id/shiprocket/couriers", protect, admin, shiprocketCouriers);
router.post("/admin/:id/shiprocket/ship", protect, admin, shiprocketShip);
router.post("/admin/:id/shiprocket/send", protect, admin, shiprocketSend);
router.post("/admin/:id/shiprocket/sync", protect, admin, shiprocketSync);

// The customer's own order pages: looked up by the private order key.
router.get("/:token/status", statusLimiter, orderStatus);
router.post("/:token/cancel-payment", statusLimiter, cancelPayment);
router.get("/:token", statusLimiter, getOrder);

export default router;
