import { User } from "../models/user.model.js";
import { Project } from "../models/project.model.js";
import { Feedback } from "../models/feedback.model.js";
import { UsageStat } from "../models/usageStat.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePagination, escapeRegex, pageInfo } from "../utils/validators.js";

// GET /api/v1/admin/users?page=1&limit=10&q=ravi
export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { role: "user" };
  if (typeof req.query.q === "string" && req.query.q.trim()) {
    const rx = { $regex: escapeRegex(req.query.q.trim().slice(0, 50)), $options: "i" };
    filter.$or = [{ username: rx }, { email: rx }, { fullName: rx }];
  }
  const [items, total] = await Promise.all([
    User.find(filter).select("-password -refreshTokenHash").sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.status(200).json(new ApiResponse(200, { items, ...pageInfo(total, page, limit) }, "Registered users"));
});

// GET /api/v1/admin/stats
export const getStats = asyncHandler(async (_req, res) => {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [totalUsers, newUsers7d, totalProjects, feedbackCount, images, tools] = await Promise.all([
    User.countDocuments({ role: "user" }),
    User.countDocuments({ role: "user", createdAt: { $gte: weekAgo } }),
    Project.countDocuments(),
    Feedback.countDocuments(),
    UsageStat.findOne({ key: "images_processed" }),
    UsageStat.find({ key: /^tool:/ }).sort({ count: -1 }).limit(5),
  ]);
  res.status(200).json(
    new ApiResponse(200, {
      totalUsers,
      newUsersLast7Days: newUsers7d,
      totalSavedProjects: totalProjects,
      imagesProcessed: images?.count ?? 0,
      feedbackMessages: feedbackCount,
      mostUsedTools: tools.map((t) => ({ tool: t.key.slice(5), count: t.count })),
    }, "Dashboard statistics")
  );
});

// GET /api/v1/admin/feedback?page=1&limit=10
export const listFeedback = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const [items, total] = await Promise.all([
    Feedback.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
    Feedback.countDocuments(),
  ]);
  res.status(200).json(new ApiResponse(200, { items, ...pageInfo(total, page, limit) }, "Feedback messages"));
});
