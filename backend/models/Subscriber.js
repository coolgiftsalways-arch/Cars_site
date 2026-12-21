import mongoose from "mongoose";

// Emails from the "Get offers & new arrivals first" box in the shop footer.
// See them in Admin → Subscribers (and download them as a CSV for your email tool).
const subscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    // The page the shopper was on when they signed up.
    page: { type: String, default: "", maxlength: 200 },
  },
  { timestamps: true },
);

export default mongoose.model("Subscriber", subscriberSchema);
