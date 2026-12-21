import mongoose from "mongoose";
import {
  INDIAN_STATES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
} from "../config/store.js";
import {
  EMAIL_PATTERN,
  PHONE_PATTERN,
  PINCODE_PATTERN,
} from "../utils/validate.js";

// A copy of the product as it was when bought, so old orders stay correct.
const itemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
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
  {
    status: String,
    message: { type: String, required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },

    // Long random key for the customer's own order pages.
    // Unlike a database id it cannot be guessed.
    accessToken: { type: String, required: true, unique: true },

    // Set when the customer was signed in at checkout (guests can buy too).
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },

    items: {
      type: [itemSchema],
      validate: [(items) => items.length > 0, "Your cart is empty."],
    },

    customer: {
      firstName: {
        type: String,
        required: [true, "Please enter your first name."],
        trim: true,
        maxlength: 60,
      },
      lastName: {
        type: String,
        required: [true, "Please enter your last name."],
        trim: true,
        maxlength: 60,
      },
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
        match: [
          PHONE_PATTERN,
          "Please enter a valid 10-digit Indian mobile number.",
        ],
        index: true,
      },
    },

    shippingAddress: {
      line1: {
        type: String,
        required: [true, "Please enter your address."],
        trim: true,
        maxlength: 200,
      },
      line2: {
        type: String,
        trim: true,
        maxlength: 200,
        default: "",
      },
      city: {
        type: String,
        required: [true, "Please enter your city."],
        trim: true,
        maxlength: 80,
      },
      state: {
        type: String,
        required: [true, "Please select your state."],
        enum: {
          values: INDIAN_STATES,
          message: "Please select a valid state.",
        },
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

    discount: { type: Number, default: 0, min: 0 },
    shippingFee: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 1 },
    currency: { type: String, default: "INR" },

    payment: {
      method: { type: String, enum: PAYMENT_METHODS, required: true },

      // pending = not paid yet / COD cash not collected
      // paid · failed · refunded
      status: {
        type: String,
        enum: ["pending", "paid", "failed", "refunded"],
        default: "pending",
      },

      discountPercent: { type: Number, default: 0 },

      // COD only: amount paid online upfront to confirm the order.
      advance: { type: Number, default: 0 },
      advancePaidAt: Date,

      linkId: {
        type: String,
        index: true,
        sparse: true,
      },

      linkUrl: String,
      // When the payment window closes (both ways of paying).
      linkExpiresAt: Date,

      // Razorpay order for the pop-up payment window (RAZORPAY_FLOW=popup).
      rzpOrderId: {
        type: String,
        index: true,
        sparse: true,
      },

      paymentId: String,
      paidAt: Date,
      refundedAt: Date,
    },

    delivery: {
      minDays: Number,
      maxDays: Number,
    },

    status: {
      type: String,
      enum: ORDER_STATUSES,
      required: true,
      index: true,
    },

    stockReserved: { type: Boolean, default: false },
    attention: { type: String, default: "" },

    placedAt: { type: Date, index: true },

    // Admin notification tracking.
    // false = new/unseen order.
    // true = admin has viewed the order.
    seenByAdmin: {
      type: Boolean,
      default: false,
      index: true,
    },

    shipping: {
      courier: { type: String, trim: true, maxlength: 80, default: "" },
      awb: { type: String, trim: true, maxlength: 80, default: "" },
      trackingUrl: { type: String, trim: true, maxlength: 500, default: "" },

      shippedAt: Date,
      deliveredAt: Date,
      estimatedDelivery: Date,

      // Shipway
      provider: String,
      shipwayOrderId: String,

      // Shiprocket
      shiprocketOrderNo: String,
      srOrderId: String,
      srShipmentId: String,

      carrierId: String,
      pushedAt: Date,
      manifestId: String,
      labelUrl: String,
      pickupDate: String,

      // Parcel details
      parcel: {
        weightKg: Number,
        lengthCm: Number,
        breadthCm: Number,
        heightCm: Number,
      },

      providerStatus: String,
      statusCode: String,
      etd: String,
      lastError: String,
      testMode: String,
      syncedAt: Date,

      events: {
        type: [
          {
            date: String,
            status: String,
            location: String,
            _id: false,
          },
        ],
        default: undefined,
      },
    },

    cancelledAt: Date,
    cancelReason: { type: String, default: "" },

    timeline: {
      type: [timelineSchema],
      default: [],
    },

    emails: {
      type: [
        {
          type: { type: String },
          to: String,
          ok: Boolean,
          error: String,
          at: Date,
          _id: false,
        },
      ],
      default: [],
    },

    source: { type: String, default: "Website" },

    // Where the shopper came from, so the redirect after payment returns there.
    links: {
      site: String,
      api: String,
    },

    // Same checkout sent twice (double click) returns the same order.
    checkoutKey: {
      type: String,
      unique: true,
      sparse: true,
    },

    // For Meta ads (Conversions API): matches the order to the ad click. Never shown to customers.
    tracking: {
      ip: String,
      userAgent: String,
      fbp: String, // Meta browser id cookie (_fbp)
      fbc: String, // Meta click id cookie (_fbc)
      pageUrl: String,
      capiClaimedAt: Date,
      capiSentAt: Date, // Purchase sent to Meta
      capiError: String,
    },
  },
  { timestamps: true },
);

orderSchema.index({ "shipping.awb": 1 });
orderSchema.index({ "shipping.shipwayOrderId": 1 }, { sparse: true });
orderSchema.index({ "shipping.srOrderId": 1 }, { sparse: true });

export default mongoose.model("Order", orderSchema);
