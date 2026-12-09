import { Router } from "express";
import {
  adminCartCount,
  adminDeleteCart,
  adminListCarts,
  adminUpdateCart,
  captureCart,
  restoreCart,
} from "../controllers/abandonedCartController.js";
import { admin, protect } from "../middleware/authMiddleware.js";
import { cartCaptureLimiter, trackLimiter } from "../middleware/rateLimiters.js";

const router = Router();

// Shoppers
router.post("/abandoned", cartCaptureLimiter, captureCart);
router.get("/restore/:token", trackLimiter, restoreCart);

// Admin
router.get("/admin", protect, admin, adminListCarts);
router.get("/admin/count", protect, admin, adminCartCount);
router.patch("/admin/:id", protect, admin, adminUpdateCart);
router.delete("/admin/:id", protect, admin, adminDeleteCart);

export default router;
