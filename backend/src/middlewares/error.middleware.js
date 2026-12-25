import { ApiError } from "../utils/ApiError.js";
import { env } from "../config/env.js";

export const notFound = (req, _res, next) =>
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  let status = err.statusCode || 500;
  let message = err.message || "Internal Server Error";
  let errors = err.errors || [];

  if (err.type === "entity.parse.failed") {
    status = 400; message = "Request body is not valid JSON";
  } else if (err.type === "entity.too.large") {
    status = 413; message = "Request body is too large";
  } else if (err.name === "ValidationError" && err.errors) {
    status = 400; message = "Validation failed";
    errors = Object.values(err.errors).map((e) => e.message);
  } else if (err.name === "CastError") {
    status = 400; message = "Invalid value for " + err.path;
  } else if (err.code === 11000) {
    status = 409;
    // For combined indexes (owner + name) show the useful field ("name"), not "owner".
    const keys = Object.keys(err.keyPattern || {});
    const field = keys.filter((k) => !["owner", "project", "user"].includes(k)).pop() || keys[0] || "value";
    message = `${field} already exists`;
  }

  if (status >= 500) {
    console.error(err);
    if (env.isProd) message = "Internal Server Error";
  }

  res.status(status).json({ statusCode: status, success: false, message, errors, data: null });
};
