import { Feedback } from "../models/feedback.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireString, isEmail } from "../utils/validators.js";

// POST /api/v1/feedback  { name, email, message }   (public; rate limited)
export const createFeedback = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const name = requireString(b.name, "name", { min: 2, max: 80 });
  const email = requireString(b.email, "email", { max: 254 }).toLowerCase();
  const message = requireString(b.message, "message", { min: 5, max: 2000 });
  if (!isEmail(email)) throw new ApiError(400, "email is not valid");

  await Feedback.create({ name, email, message, user: req.user?._id ?? null });
  res.status(201).json(new ApiResponse(201, null, "Thank you for your feedback"));
});
