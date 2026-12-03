import { Router } from "express";
import {
  adminGetProduct,
  adminListProducts,
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
} from "../controllers/productController.js";
import { admin, protect } from "../middleware/authMiddleware.js";
import { checkUploadSizes, productMedia } from "../middleware/uploadMiddleware.js";

const router = Router();

router.get("/", listProducts);
router.get("/admin/all", protect, admin, adminListProducts); // above "/:slug"
router.get("/admin/:id", protect, admin, adminGetProduct);
router.get("/:slug", getProduct);

router.post("/", protect, admin, productMedia, checkUploadSizes, createProduct);
router.patch("/:id", protect, admin, productMedia, checkUploadSizes, updateProduct);
router.delete("/:id", protect, admin, deleteProduct);

export default router;
