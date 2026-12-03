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
  },
  { timestamps: true },
);

// One review per order per product (posting again with the same order updates it).
reviewSchema.index({ product: 1, order: 1 }, { unique: true, partialFilterExpression: { order: { $type: "objectId" } } });

// Keeps Product.rating / numReviews in step with the reviews.
reviewSchema.statics.recalculate = async function recalculate(productId) {
  const [stats] = await this.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)) } },
    { $group: { _id: "$product", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await mongoose.model("Product").updateOne(
    { _id: productId },
    { $set: { rating: stats ? Math.round(stats.avg * 10) / 10 : 0, numReviews: stats?.count || 0 } },
  );
};

export default mongoose.model("Review", reviewSchema);
