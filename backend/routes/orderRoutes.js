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

// The customer's own order pages: looked up by the private order key.
router.get("/:token/status", statusLimiter, orderStatus);
router.post("/:token/cancel-payment", statusLimiter, cancelPayment);
router.get("/:token", statusLimiter, getOrder);

export default router;
