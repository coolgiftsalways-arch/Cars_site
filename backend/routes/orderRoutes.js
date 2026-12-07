
import { Router } from "express";

import {
  adminGetOrder,
  adminListOrders,
  adminResendEmail,
  adminStats,
  adminSyncPayment,
  adminUpdateOrder,
  adminOrderNotifications,
  adminMarkAllOrdersSeen,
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

import {
  admin,
  optionalAuth,
  protect,
} from "../middleware/authMiddleware.js";

import {
  checkoutLimiter,
  statusLimiter,
  trackLimiter,
} from "../middleware/rateLimiters.js";

const router = Router();

// Checkout
router.post("/quote", quote);
router.post("/checkout", checkoutLimiter, optionalAuth, checkout);

// Customer orders
router.get("/mine", protect, myOrders);
router.get("/track/:orderNumber", trackLimiter, trackOrder);

// Admin orders
router.get("/admin", protect, admin, adminListOrders);
router.get("/admin/stats", protect, admin, adminStats);

// Admin notifications
router.get(
  "/admin/notifications",
  protect,
  admin,
  adminOrderNotifications,
);

router.patch(
  "/admin/notifications/seen",
  protect,
  admin,
  adminMarkAllOrdersSeen,
);

// Individual admin order routes
router.get("/admin/:id", protect, admin, adminGetOrder);
router.patch("/admin/:id", protect, admin, adminUpdateOrder);

router.post(
  "/admin/:id/sync-payment",
  protect,
  admin,
  adminSyncPayment,
);

router.post(
  "/admin/:id/resend-email",
  protect,
  admin,
  adminResendEmail,
);

// Shipway
router.get("/admin/:id/couriers", protect, admin, couriers);
router.post("/admin/:id/ship", protect, admin, ship);
router.post("/admin/:id/send", protect, admin, send);
router.post("/admin/:id/sync", protect, admin, sync);
router.post("/admin/:id/tracking", protect, admin, track);

// Shiprocket
router.get(
  "/admin/:id/shiprocket/couriers",
  protect,
  admin,
  shiprocketCouriers,
);

router.post(
  "/admin/:id/shiprocket/ship",
  protect,
  admin,
  shiprocketShip,
);

router.post(
  "/admin/:id/shiprocket/send",
  protect,
  admin,
  shiprocketSend,
);

router.post(
  "/admin/:id/shiprocket/sync",
  protect,
  admin,
  shiprocketSync,
);

// Customer order pages
router.get("/:token/status", statusLimiter, orderStatus);
router.post("/:token/cancel-payment", statusLimiter, cancelPayment);
router.get("/:token", statusLimiter, getOrder);

export default router;
