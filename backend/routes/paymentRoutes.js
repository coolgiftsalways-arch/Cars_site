import { Router } from "express";
import { paymentCallback, paymentConfig, verifyCheckoutPayment } from "../controllers/paymentController.js";
import { statusLimiter } from "../middleware/rateLimiters.js";

// The webhook (POST /api/payments/razorpay/webhook) is mounted in server.js
// because it needs the raw request body for its signature check.
const router = Router();

router.get("/config", paymentConfig);
router.get("/callback", paymentCallback);
router.post("/verify", statusLimiter, verifyCheckoutPayment);

export default router;
