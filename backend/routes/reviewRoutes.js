import { Router } from "express";
import { adminListReviews, deleteReview, listReviews, upsertReview } from "../controllers/reviewController.js";
import { admin, protect } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", protect, admin, adminListReviews);
router.get("/product/:productId", listReviews);
router.post("/product/:productId", protect, upsertReview);
router.delete("/:id", protect, deleteReview);

export default router;
