import mongoose from "mongoose";
import { INDIAN_STATES, ORDER_STATUSES, PAYMENT_METHODS } from "../config/store.js";
import { EMAIL_PATTERN, PHONE_PATTERN, PINCODE_PATTERN } from "../utils/validate.js";

// A copy of the product as it was when bought, so old orders stay correct.
const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    sku: String,
    slug: String,
    image: String,
    color: String,
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const timelineSchema = new mongoose.Schema(
  { status: String, message: { type: String, required: true }, at: { type: Date, default: Date.now } },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    // Long random key for the customer's own order pages (payment screen,
    // thank-you page). Unlike a database id it cannot be guessed.
    accessToken: { type: String, required: true, unique: true },
    // Set when the customer was signed in at checkout (guests can buy too).
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },

    items: { type: [itemSchema], validate: [(items) => items.length > 0, "Your cart is empty."] },

    customer: {
      firstName: { type: String, required: [true, "Please enter your first name."], trim: true, maxlength: 60 },
      lastName: { type: String, required: [true, "Please enter your last name."], trim: true, maxlength: 60 },
      email: {
        type: String,
        required: [true, "Please enter your email address."],
        trim: true,
        lowercase: true,
        match: [EMAIL_PATTERN, "Please enter a valid email address."],
      },
      phone: {
        type: String,
        required: [true, "Please enter your mobile number."],
        match: [PHONE_PATTERN, "Please enter a valid 10-digit Indian mobile number."],
        index: true,
      },
    },

    shippingAddress: {
      line1: { type: String, required: [true, "Please enter your address."], trim: true, maxlength: 200 },
      line2: { type: String, trim: true, maxlength: 200, default: "" },
      city: { type: String, required: [true, "Please enter your city."], trim: true, maxlength: 80 },
      state: {
        type: String,
        required: [true, "Please select your state."],
        enum: { values: INDIAN_STATES, message: "Please select a valid state." },
      },
      pincode: {
        type: String,
        required: [true, "Please enter your PIN code."],
        match: [PINCODE_PATTERN, "Please enter a valid 6-digit PIN code."],
      },
    },

    // Whole rupees.
    subtotal: { type: Number, required: true, min: 0 },
    // Coupon code used at checkout (a copy, so deleting the coupon keeps history).
    coupon: {
      code: { type: String, default: "" },
      discount: { type: Number, default: 0, min: 0 },
    },
    discount: { type: Number, default: 0, min: 0 }, // UPI / COD discount (on top of the coupon)
    shippingFee: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 1 },
    currency: { type: String, default: "INR" },

    payment: {
      method: { type: String, enum: PAYMENT_METHODS, required: true },
      // pending = not paid yet / COD cash not collected · paid · failed · refunded
      status: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
      discountPercent: { type: Number, default: 0 },
      // COD only: amount paid online upfront to confirm the order.
      advance: { type: Number, default: 0 },
      advancePaidAt: Date,
      linkId: { type: String, index: true, sparse: true }, // Razorpay payment link (plink_…)
      linkUrl: String,
      linkExpiresAt: Date,
      paymentId: String, // Razorpay payment (pay_…)
      paidAt: Date,
      refundedAt: Date,
    },

    delivery: { minDays: Number, maxDays: Number },
    status: { type: String, enum: ORDER_STATUSES, required: true, index: true },
    stockReserved: { type: Boolean, default: false },
    attention: { type: String, default: "" }, // needs a human (e.g. paid after stock ran out)
    placedAt: { type: Date, index: true },
    seenByAdmin: { type: Boolean, default: true, index: true },

    shipping: {
      courier: { type: String, trim: true, maxlength: 80, default: "" },
      awb: { type: String, trim: true, maxlength: 80, default: "" },
      trackingUrl: { type: String, trim: true, maxlength: 500, default: "" },
      shippedAt: Date,
      deliveredAt: Date,
      estimatedDelivery: Date,

      // Shipway (filled in by the Shipway buttons in Admin → Orders)
      provider: String, // "shipway" or "shiprocket"
      shipwayOrderId: String, // order number in Shipway if different (AGT-XXXXXXXX-R1 after a resend)
      // Shiprocket (filled in by the Shiprocket buttons in Admin → Orders)
      shiprocketOrderNo: String, // order number in Shiprocket if different (AGT-XXXXXXXX-R1 after a resend)
      srOrderId: String, // Shiprocket's own order id
      srShipmentId: String, // Shiprocket shipment id (needed to book the courier)
      carrierId: String, // Shipway / Shiprocket courier id
      pushedAt: Date, // when the order was sent to Shipway / Shiprocket
      manifestId: String,
      labelUrl: String,
      pickupDate: String,
      // Parcel sent to Shipway (set in the admin panel; otherwise the SHIPWAY_* defaults)
      parcel: { weightKg: Number, lengthCm: Number, breadthCm: Number, heightCm: Number },
      providerStatus: String, // latest status text from Shipway, e.g. "In transit"
      statusCode: String, // Shipway status code, e.g. "INT", "DEL"
      etd: String, // courier's expected delivery date
      lastError: String,
      testMode: String, // "mock" / "create_only" while testing
      syncedAt: Date,
      events: {
        type: [{ date: String, status: String, location: String, _id: false }],
        default: undefined,
      },
    },

    cancelledAt: Date,
    cancelReason: { type: String, default: "" },
    timeline: { type: [timelineSchema], default: [] },
    emails: {
      type: [{ type: { type: String }, to: String, ok: Boolean, error: String, at: Date, _id: false }],
      default: [],
    },

    source: { type: String, default: "Website" },
    // Where the shopper came from, so the redirect after payment returns there.
    links: { site: String, api: String },
    // Same checkout sent twice (double click) returns the same order.
    checkoutKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true },
);

orderSchema.index({ "shipping.awb": 1 });
orderSchema.index({ "shipping.shipwayOrderId": 1 }, { sparse: true });
orderSchema.index({ "shipping.srOrderId": 1 }, { sparse: true });

export default mongoose.model("Order", orderSchema);
