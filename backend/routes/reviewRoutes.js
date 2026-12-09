import { Router } from "express";

import {
  adminListReviews,
  approveReview,
  rejectReview,
  deleteReview,
  listReviews,
  upsertReview,
} from "../controllers/reviewController.js";

import { admin, protect } from "../middleware/authMiddleware.js";
import { trackLimiter } from "../middleware/rateLimiters.js";

const router = Router();

// ADMIN ROUTES
router.get("/", protect, admin, adminListReviews);

router.patch("/:id/approve", protect, admin, approveReview);

router.patch("/:id/reject", protect, admin, rejectReview);

router.delete("/:id", protect, admin, deleteReview);

// CUSTOMER ROUTES
router.get("/product/:productId", listReviews);

router.post("/product/:productId", trackLimiter, upsertReview);

export default router;
