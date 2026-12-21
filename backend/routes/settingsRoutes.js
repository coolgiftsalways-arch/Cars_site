import { Router } from "express";
import { getSettings, updateSettings } from "../controllers/settingsController.js";
import { admin, protect } from "../middleware/authMiddleware.js";

// Admin only: Admin → Settings.
const router = Router();
router.use(protect, admin);
router.get("/", getSettings);
router.put("/", updateSettings);

export default router;
