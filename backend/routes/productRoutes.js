import { Router } from "express";
import {
  adminGetProduct,
  adminListProducts,
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  reorderProducts,
  updateProduct,
} from "../controllers/productController.js";
import { admin, protect } from "../middleware/authMiddleware.js";
import { finishUploads, productMedia } from "../middleware/uploadMiddleware.js";

const router = Router();

router.get("/", listProducts);
router.get("/admin/all", protect, admin, adminListProducts); // above "/:slug"
router.get("/admin/:id", protect, admin, adminGetProduct);
router.put("/admin/order", protect, admin, reorderProducts);
router.get("/:slug", getProduct);

router.post("/", protect, admin, productMedia, finishUploads, createProduct);
router.patch("/:id", protect, admin, productMedia, finishUploads, updateProduct);
router.delete("/:id", protect, admin, deleteProduct);

export default router;
