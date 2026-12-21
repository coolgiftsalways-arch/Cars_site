import mongoose from "mongoose";

// Small key/value store. "storeSettings" holds what was changed in Admin → Settings.
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    value: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true },
);

export default mongoose.model("Setting", settingSchema);
