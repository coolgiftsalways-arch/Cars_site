import { Router } from "express";
import { createCoupon, deleteCoupon, listCoupons, updateCoupon } from "../controllers/couponController.js";
import { admin, protect } from "../middleware/authMiddleware.js";

// Admin only. Shoppers apply a code through /api/orders/quote and /checkout.
const router = Router();
router.use(protect, admin);
router.get("/", listCoupons);
router.post("/", createCoupon);
router.patch("/:id", updateCoupon);
router.delete("/:id", deleteCoupon);

export default router;
