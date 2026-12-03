// Starts the AutoGadgete API.
import mongoose from "mongoose";
import { env, checkEnv } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";
import User from "./models/User.js";
import { startPaymentSweep } from "./services/paymentSweep.js";
import { backgroundIdle } from "./services/background.js";

// Makes sure the ADMIN_EMAIL account exists and is an admin.
async function ensureAdmin() {
  if (!env.adminEmail || !env.adminPassword) return;
  const user = await User.findOne({ email: env.adminEmail });
  if (!user) {
    await User.create({ name: "Admin", email: env.adminEmail, password: env.adminPassword, role: "admin" });
    console.log(`Admin account created: ${env.adminEmail}`);
  } else if (user.role !== "admin") {
    user.role = "admin";
    await user.save();
    console.log(`${env.adminEmail} promoted to admin.`);
  }
}

async function main() {
  const { errors, warnings } = checkEnv();
  warnings.forEach((warning) => console.warn("⚠", warning));
  if (errors.length) {
    errors.forEach((error) => console.error("✖", error));
    process.exit(1);
  }

  await connectDB(env.mongoUri);
  await ensureAdmin();

  const server = createApp().listen(env.port, () => console.log(`API running on http://localhost:${env.port}`));
  const stopSweep = startPaymentSweep();

  const shutdown = async () => {
    stopSweep();
    server.close();
    await backgroundIdle();
    await mongoose.disconnect();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error("Server failed to start:", error.message);
  process.exit(1);
});
