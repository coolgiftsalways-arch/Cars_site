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
import upload from "../middleware/uploadMiddleware.js";

const router = Router();

router.get("/", listProducts);
router.get("/admin/all", protect, admin, adminListProducts); // above "/:slug"
router.get("/admin/:id", protect, admin, adminGetProduct);
router.get("/:slug", getProduct);

router.post("/", protect, admin, upload.array("images", 8), createProduct);
router.patch("/:id", protect, admin, upload.array("images", 8), updateProduct);
router.delete("/:id", protect, admin, deleteProduct);

export default router;
