import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { ApiResponse } from "./utils/ApiResponse.js";
import { notFound, errorHandler } from "./middlewares/error.middleware.js";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import projectRoutes from "./routes/project.routes.js";
import presetRoutes from "./routes/preset.routes.js";
import usageRoutes from "./routes/usage.routes.js";
import feedbackRoutes from "./routes/feedback.routes.js";
import adminRoutes from "./routes/admin.routes.js";

const app = express();
if (env.TRUST_PROXY) app.set("trust proxy", 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
// 15 MB: a 10 MB image becomes about 13.4 MB as base64 text.
app.use(express.json({ limit: "15mb" }));
app.use(cookieParser());

// Brute-force protection for login/register and the public feedback form.
const limiter = (max) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.isTest,
    handler: (_req, res) =>
      res.status(429).json({ statusCode: 429, success: false, message: "Too many requests. Try again later", errors: [], data: null }),
  });

app.get("/api/v1/healthcheck", (_req, res) =>
  res.status(200).json(new ApiResponse(200, { status: "ok", uptime: process.uptime() }, "Server is running"))
);

app.use("/api/v1/auth", limiter(30), authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/projects", projectRoutes);
app.use("/api/v1/presets", presetRoutes);
app.use("/api/v1/usage", usageRoutes);
app.use("/api/v1/feedback", limiter(10), feedbackRoutes);
app.use("/api/v1/admin", adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
