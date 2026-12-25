import dotenv from "dotenv";
import path from "node:path";

dotenv.config();

const required = ["MONGODB_URI", "ACCESS_TOKEN_SECRET", "REFRESH_TOKEN_SECRET"];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  throw new Error(
    `Missing environment variables: ${missing.join(", ")}. Copy .env.example to .env and fill them.`
  );
}

const NODE_ENV = process.env.NODE_ENV || "development";

if (NODE_ENV === "production") {
  for (const k of ["ACCESS_TOKEN_SECRET", "REFRESH_TOKEN_SECRET"]) {
    if (process.env[k].length < 32 || process.env[k].startsWith("change-me")) {
      throw new Error(`${k} is too weak for production.`);
    }
  }
}

export const env = {
  NODE_ENV,
  PORT: Number(process.env.PORT) || 8000,
  MONGODB_URI: process.env.MONGODB_URI,
  CORS_ORIGIN: (process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  ACCESS_TOKEN_SECRET: process.env.ACCESS_TOKEN_SECRET,
  REFRESH_TOKEN_SECRET: process.env.REFRESH_TOKEN_SECRET,
  ACCESS_TOKEN_EXPIRY: process.env.ACCESS_TOKEN_EXPIRY || "15m",
  REFRESH_TOKEN_EXPIRY: process.env.REFRESH_TOKEN_EXPIRY || "7d",
  UPLOAD_DIR: path.resolve(process.env.UPLOAD_DIR || "./uploads"),
  TRUST_PROXY: process.env.TRUST_PROXY === "true",
  isProd: NODE_ENV === "production",
  isTest: NODE_ENV === "test",
};
