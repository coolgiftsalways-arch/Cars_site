// Starts the AutoGadgete API.
import mongoose from "mongoose";
import { env, checkEnv, isCloudinaryConfigured } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { createApp, hasFrontendBuild } from "./app.js";
import Review from "./models/Review.js";
import User from "./models/User.js";
import { startPaymentSweep } from "./services/paymentSweep.js";
import { startTrackingSweep } from "./services/trackingSweep.js";
import { backgroundIdle } from "./services/background.js";
import { loadStoreSettings, startSettingsRefresh } from "./services/storeSettings.js";

// Makes sure the ADMIN_EMAIL account exists, is an admin and uses
// ADMIN_PASSWORD — backend/.env is the source of truth for the admin login.
async function ensureAdmin() {
  if (!env.adminEmail || !env.adminPassword) return;
  const user = await User.findOne({ email: env.adminEmail }).select("+password");
  if (!user) {
    await User.create({ name: "Admin", email: env.adminEmail, password: env.adminPassword, role: "admin" });
    console.log(`Admin account created: ${env.adminEmail}`);
    return;
  }
  const changes = [];
  if (user.role !== "admin") {
    user.role = "admin";
    changes.push("promoted to admin");
  }
  if (!(await user.matchPassword(env.adminPassword))) {
    user.password = env.adminPassword; // hashed on save; signs out old sessions
    changes.push("password updated from ADMIN_PASSWORD");
  }
  if (changes.length) {
    await user.save();
    console.log(`Admin ${env.adminEmail}: ${changes.join(", ")}.`);
  } else {
    console.log(`Admin account ready: ${env.adminEmail}`);
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Keeps trying to reach MongoDB: 5 s, 10 s, 20 s … up to 60 s between tries.
async function connectWithRetry(isStopping) {
  for (let attempt = 1, delay = 5000; !isStopping(); attempt += 1, delay = Math.min(delay * 2, 60000)) {
    try {
      await connectDB(env.mongoUri);
      return true;
    } catch (error) {
      console.error(`✖ MongoDB connection failed (try ${attempt}): ${error.message}`);
      if (/whitelist|ip address|Could not connect to any servers/i.test(error.message)) {
        console.error("  → MongoDB Atlas → Network Access → Add IP Address → allow this server (or 0.0.0.0/0).");
      }
      console.error(`  Retrying in ${delay / 1000} s…`);
      await wait(delay);
    }
  }
  return false;
}

async function main() {
  const { errors, warnings } = checkEnv();
  warnings.forEach((warning) => console.warn("⚠", warning));
  if (errors.length) {
    errors.forEach((error) => console.error("✖", error));
    process.exit(1);
  }

  console.log(
    isCloudinaryConfigured()
      ? `Uploads → Cloudinary (${env.cloudinary.cloudName}/${env.cloudinary.folder})`
      : "Uploads → local folder backend/uploads (set CLOUDINARY_* in .env for deploys)",
  );

  if (hasFrontendBuild()) console.log("Shop → serving the React build from frontend/dist (same domain as the API)");
  else if (env.isProd) console.warn('⚠ frontend/dist not found — run "npm run build" in the project folder so this server also serves the shop.');

  // Listen straight away (hosts like Hostinger restart an app that isn't listening within a
  // few seconds), then connect to MongoDB in the background. Until it is connected the API
  // answers "starting up" (503) and the shop pages still load.
  const server = createApp().listen(env.port, () => console.log(`Server running on http://localhost:${env.port}`));

  let stopSweep = () => {};
  let stopping = false;
  connectWithRetry(() => stopping).then(async (connected) => {
    if (!connected) return;
    // Settings saved in Admin → Settings (UPI discount, COD, delivery days…) override .env.
    await loadStoreSettings()
      .then(() => console.log("Store settings loaded (Admin → Settings over .env)"))
      .catch((error) => console.warn("⚠ Store settings could not be loaded, using .env values:", error.message));
    const stopSettings = startSettingsRefresh();
    await ensureAdmin().catch((error) => console.error("⚠ Could not check the admin account:", error.message));
    // Swaps the old "one review per user" index for "one review per order".
    await Review.syncIndexes().catch((error) => console.warn("⚠ Could not update review indexes:", error.message));
    const stopPayments = startPaymentSweep();
    const stopTracking = startTrackingSweep(); // Shipway tracking every 3 hours
    stopSweep = () => {
      stopPayments();
      stopTracking();
      stopSettings();
    };
  });

  const shutdown = async () => {
    stopping = true;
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
