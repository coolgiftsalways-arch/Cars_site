import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },

    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },

    comment: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    verifiedPurchase: {
      type: Boolean,
      default: false,
    },

    // NEW: Review approval system
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
  },
  { timestamps: true },
);

reviewSchema.index(
  { product: 1, order: 1 },
  {
    unique: true,
    partialFilterExpression: {
      order: { $type: "objectId" },
    },
  },
);

// Only approved reviews count towards product ratings
reviewSchema.statics.recalculate = async function (productId) {
  const [stats] = await this.aggregate([
    {
      $match: {
        product: new mongoose.Types.ObjectId(String(productId)),
        status: "approved",
      },
    },
    {
      $group: {
        _id: "$product",
        avg: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  await mongoose.model("Product").updateOne(
    { _id: productId },
    {
      $set: {
        rating: stats ? Math.round(stats.avg * 10) / 10 : 0,
        numReviews: stats?.count || 0,
      },
    },
  );
};

export default mongoose.model("Review", reviewSchema);
