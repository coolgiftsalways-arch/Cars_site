import { Router } from "express";
import { getMe, listUsers, login, register, setRole, updateMe } from "../controllers/userController.js";
import { admin, protect } from "../middleware/authMiddleware.js";
import { authLimiter } from "../middleware/rateLimiters.js";

const router = Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.get("/me", protect, getMe);
router.patch("/me", protect, updateMe);

router.get("/", protect, admin, listUsers);
router.patch("/:id/role", protect, admin, setRole);

export default router;
