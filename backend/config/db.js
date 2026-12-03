import mongoose from "mongoose";

// Unknown fields in a query filter are dropped instead of matching everything.
mongoose.set("strictQuery", true);

export async function connectDB(uri) {
  if (!uri) throw new Error("MONGO_URI is not set");

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });

  const { host, name } = mongoose.connection;
  console.log(`MongoDB connected: ${host}/${name}`);

  mongoose.connection.on("error", (error) => console.error("MongoDB error:", error.message));
  mongoose.connection.on("disconnected", () => console.warn("MongoDB disconnected — retrying automatically."));

  return mongoose.connection;
}

export const isDbReady = () => mongoose.connection.readyState === 1;
