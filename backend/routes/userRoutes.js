import { Router } from "express";
import { getMe, listUsers, login, setRole, updateMe } from "../controllers/userController.js";
import { admin, protect } from "../middleware/authMiddleware.js";
import { authLimiter } from "../middleware/rateLimiters.js";

const router = Router();

// Customers don't have accounts (they check out as guests), so there is no public sign-up.
// Login is for the admin panel; the admin account is created from ADMIN_EMAIL / ADMIN_PASSWORD.
router.post("/login", authLimiter, login);
router.get("/me", protect, getMe);
router.patch("/me", protect, updateMe);

router.get("/", protect, admin, listUsers);
router.patch("/:id/role", protect, admin, setRole);

export default router;
