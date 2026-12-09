import { Router } from "express";
import {
  adminApproveAll,
  adminCreateReview,
  adminListReviews,
  adminUpdateReview,
  deleteReview,
  listReviews,
  upsertReview,
} from "../controllers/reviewController.js";
import { admin, protect } from "../middleware/authMiddleware.js";
import { trackLimiter } from "../middleware/rateLimiters.js";
import { finishUploads, reviewMedia } from "../middleware/uploadMiddleware.js";

const router = Router();

// Shoppers
router.get("/product/:productId", listReviews);
router.post("/product/:productId", trackLimiter, upsertReview);

// Admin
router.get("/", protect, admin, adminListReviews);
router.post("/", protect, admin, reviewMedia, finishUploads, adminCreateReview);
router.post("/approve-all", protect, admin, adminApproveAll);
router.patch("/:id", protect, admin, reviewMedia, finishUploads, adminUpdateReview);
router.delete("/:id", protect, admin, deleteReview);

export default router;
