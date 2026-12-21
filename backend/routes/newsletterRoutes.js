import { Router } from "express";
import {
  adminDeleteSubscriber,
  adminExportSubscribers,
  adminListSubscribers,
  subscribe,
} from "../controllers/newsletterController.js";
import { admin, protect } from "../middleware/authMiddleware.js";
import { newsletterLimiter } from "../middleware/rateLimiters.js";

const router = Router();

// Shoppers (footer signup box)
router.post("/", newsletterLimiter, subscribe);

// Admin
router.get("/admin", protect, admin, adminListSubscribers);
router.get("/admin/export", protect, admin, adminExportSubscribers);
router.delete("/admin/:id", protect, admin, adminDeleteSubscriber);

export default router;
