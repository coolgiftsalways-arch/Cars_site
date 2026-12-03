import { Router } from "express";
import { adminListReviews, deleteReview, listReviews, upsertReview } from "../controllers/reviewController.js";
import { admin, protect } from "../middleware/authMiddleware.js";
import { trackLimiter } from "../middleware/rateLimiters.js";

const router = Router();

router.get("/", protect, admin, adminListReviews);
router.get("/product/:productId", listReviews);
router.post("/product/:productId", trackLimiter, upsertReview);
router.delete("/:id", protect, admin, deleteReview);

export default router;
