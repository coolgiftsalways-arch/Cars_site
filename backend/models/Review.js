import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    // Customers don't have accounts: a review is tied to the order it was bought in.
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    // Older reviews (from when customers could log in) have a user instead.
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    rating: { type: Number, required: [true, "Please choose a rating."], min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 120, default: "" },
    comment: { type: String, trim: true, maxlength: 2000, default: "" },
    // True when the review came with a real order for this product.
    verifiedPurchase: { type: Boolean, default: false },

    city: { type: String, trim: true, maxlength: 60, default: "" },
    images: { type: [String], default: [] }, // up to 4 photos
    // Where it came from: the product page, or added by the admin from a chat or call.
    source: { type: String, enum: ["website", "whatsapp", "instagram", "call", "email", "other"], default: "website" },
    // pending = waiting for the admin · approved = shown on the shop · hidden = kept but not shown
    // ("rejected", from the earlier approve/reject version, is treated as hidden).
    // Reviews saved before this field existed have no status and count as approved.
    status: { type: String, enum: ["pending", "approved", "hidden", "rejected"], default: "approved", index: true },
    reply: { type: String, trim: true, maxlength: 1000, default: "" }, // the store's public answer
    repliedAt: Date,
  },
  { timestamps: true },
);

// One review per order per product (posting again with the same order updates it).
reviewSchema.index({ product: 1, order: 1 }, { unique: true, partialFilterExpression: { order: { $type: "objectId" } } });

// Reviews shoppers can see (older reviews have no status at all).
export const VISIBLE = { status: { $nin: ["pending", "hidden", "rejected"] } };

// Keeps Product.rating / numReviews in step with the visible reviews.
reviewSchema.statics.recalculate = async function recalculate(productId) {
  const [stats] = await this.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)), ...VISIBLE } },
    { $group: { _id: "$product", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await mongoose.model("Product").updateOne(
    { _id: productId },
    { $set: { rating: stats ? Math.round(stats.avg * 10) / 10 : 0, numReviews: stats?.count || 0 } },
  );
};

export default mongoose.model("Review", reviewSchema);
