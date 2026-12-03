import mongoose from "mongoose";
import { VEHICLE_TYPES } from "../config/store.js";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Please enter a product name."], trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sku: { type: String, trim: true, maxlength: 40, default: "" },
    brand: { type: String, trim: true, maxlength: 60, default: "" },
    shortDescription: { type: String, trim: true, maxlength: 300, default: "" },
    description: { type: String, trim: true, maxlength: 8000, default: "" },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", index: true },
    vehicleType: { type: String, enum: VEHICLE_TYPES, default: "universal", index: true },
    // Whole rupees.
    price: { type: Number, required: [true, "Please enter a price."], min: [1, "Price must be at least ₹1."] },
    compareAtPrice: { type: Number, min: 0, default: 0 }, // "MRP" shown struck through
    stock: { type: Number, min: 0, default: 0 },
    images: { type: [String], default: [] },
    videos: { type: [String], default: [] }, // "/uploads/…mp4" — shown in the product gallery after the photos
    colors: { type: [String], default: [] },
    features: { type: [String], default: [] },
    tags: { type: [String], default: [], index: true },
    featured: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ["active", "draft"], default: "active", index: true },
    // Place in the shop, set from the admin Products list (Sr no 1 = shown first).
    sortOrder: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
  },
  { timestamps: true },
);

productSchema.index({ status: 1, sortOrder: 1, createdAt: 1 });
productSchema.index({ name: "text", brand: "text", tags: "text", shortDescription: "text" });

export default mongoose.model("Product", productSchema);
