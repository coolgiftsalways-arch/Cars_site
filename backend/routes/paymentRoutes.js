import { Router } from "express";
import { paymentCallback, paymentConfig } from "../controllers/paymentController.js";

// The webhook (POST /api/payments/razorpay/webhook) is mounted in server.js
// because it needs the raw request body for its signature check.
const router = Router();

router.get("/config", paymentConfig);
router.get("/callback", paymentCallback);

export default router;
