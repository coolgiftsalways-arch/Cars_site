import mongoose from "mongoose";
import { PHONE_PATTERN } from "../utils/validate.js";

// A shopper who typed their mobile number at checkout. Kept until they order
// (status "recovered") or the admin follows up (Admin → Abandoned carts).
const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    name: String,
    slug: String,
    image: String,
    color: String,
    price: { type: Number, min: 0 },
    quantity: { type: Number, min: 1 },
  },
  { _id: false },
);

const abandonedCartSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, match: PHONE_PATTERN },
    firstName: { type: String, default: "" },
    lastName: { type: String, default: "" },
    email: { type: String, default: "" },
    city: { type: String, default: "" },
    state: { type: String, default: "" },
    pincode: { type: String, default: "" },

    items: [itemSchema],
    subtotal: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, default: "" },

    // open → contacted / dismissed, and recovered once an order is placed.
    status: { type: String, enum: ["open", "contacted", "dismissed", "recovered"], default: "open" },
    contactCount: { type: Number, default: 0 },
    contactedAt: Date,
    recoveredAt: Date,
    recoveredOrder: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    recoveredTotal: { type: Number, default: 0 },

    // Secret for the "restore your cart" link sent to the shopper.
    restoreToken: { type: String, required: true, unique: true },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

abandonedCartSchema.index({ phone: 1, status: 1 });
abandonedCartSchema.index({ status: 1, lastActivityAt: -1 });
// Old carts clean themselves up after 90 days.
abandonedCartSchema.index({ lastActivityAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export default mongoose.model("AbandonedCart", abandonedCartSchema);
