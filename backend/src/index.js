import fs from "node:fs";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { connectDB } from "./db/connect.js";
import app from "./app.js";

async function main() {
  fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });
  await connectDB();
  console.log("MongoDB connected");

  const server = app.listen(env.PORT, () =>
    console.log(`Server running on http://localhost:${env.PORT}  (${env.NODE_ENV})`)
  );

  // Close cleanly when you press Ctrl+C or the host stops the app.
  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

process.on("unhandledRejection", (err) => {
  console.error("Unhandled rejection:", err);
  process.exit(1);
});

main().catch((err) => {
  console.error("Failed to start:", err.message);
  process.exit(1);
});
