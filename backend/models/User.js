import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { INDIAN_STATES } from "../config/store.js";
import { EMAIL_PATTERN, PHONE_PATTERN, PINCODE_PATTERN } from "../utils/validate.js";

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, maxlength: 40, default: "Home" },
    line1: { type: String, required: [true, "Please enter your address."], trim: true, maxlength: 200 },
    line2: { type: String, trim: true, maxlength: 200, default: "" },
    city: { type: String, required: [true, "Please enter your city."], trim: true, maxlength: 80 },
    state: { type: String, required: true, enum: { values: INDIAN_STATES, message: "Please select a valid state." } },
    pincode: { type: String, required: true, match: [PINCODE_PATTERN, "Please enter a valid 6-digit PIN code."] },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Please enter your name."], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, "Please enter your email address."],
      unique: true,
      trim: true,
      lowercase: true,
      match: [EMAIL_PATTERN, "Please enter a valid email address."],
    },
    phone: { type: String, match: [PHONE_PATTERN, "Please enter a valid 10-digit Indian mobile number."] },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ["customer", "admin"], default: "customer", index: true },
    addresses: { type: [addressSchema], default: [] },
    // Bumped on password change: signs out every older login token.
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) this.tokenVersion = (this.tokenVersion || 0) + 1;
});

userSchema.methods.matchPassword = function matchPassword(plain) {
  return bcrypt.compare(String(plain || ""), this.password || "");
};

userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    phone: this.phone || "",
    role: this.role,
    addresses: this.addresses,
    createdAt: this.createdAt,
  };
};

export default mongoose.model("User", userSchema);
