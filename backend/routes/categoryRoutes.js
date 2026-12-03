import { Router } from "express";
import { adminListCategories, createCategory, deleteCategory, getCategory, listCategories, updateCategory } from "../controllers/categoryController.js";
import { admin, protect } from "../middleware/authMiddleware.js";
import upload, { finishUploads } from "../middleware/uploadMiddleware.js";

const router = Router();

router.get("/", listCategories);
router.get("/admin/all", protect, admin, adminListCategories); // above "/:slug"
router.get("/:slug", getCategory);

router.post("/", protect, admin, upload.single("image"), finishUploads, createCategory);
router.patch("/:id", protect, admin, upload.single("image"), finishUploads, updateCategory);
router.delete("/:id", protect, admin, deleteCategory);

export default router;
