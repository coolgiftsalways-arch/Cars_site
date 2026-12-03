import mongoose from "mongoose";
import { VEHICLE_TYPES } from "../config/store.js";

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Please enter a category name."], trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    image: { type: String, default: "" },
    // Which hero world this category belongs to: bike / car / cycle / universal.
    vehicleType: { type: String, enum: VEHICLE_TYPES, default: "universal", index: true },
    sortOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export default mongoose.model("Category", categorySchema);
