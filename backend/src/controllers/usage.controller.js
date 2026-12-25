import { UsageStat } from "../models/usageStat.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { TOOLS } from "../config/constants.js";

// $inc with upsert is atomic: 100 users at the same moment never lose a count.
const bump = (key, by = 1) =>
  UsageStat.updateOne({ key }, { $inc: { count: by } }, { upsert: true });

// POST /api/v1/usage  { tool }   -> call once each time a tool is applied
export const trackTool = asyncHandler(async (req, res) => {
  const { tool } = req.body || {};
  if (typeof tool !== "string" || !TOOLS.includes(tool)) throw new ApiError(400, "tool is not a known tool name");
  await bump(`tool:${tool}`);
  res.status(200).json(new ApiResponse(200, null, "Counted"));
});

// POST /api/v1/usage/image-processed  { count? }  -> call once per exported image
export const trackImage = asyncHandler(async (req, res) => {
  let count = req.body?.count ?? 1;
  if (!Number.isInteger(count) || count < 1 || count > 20) throw new ApiError(400, "count must be a whole number from 1 to 20");
  await bump("images_processed", count);
  res.status(200).json(new ApiResponse(200, null, "Counted"));
});
