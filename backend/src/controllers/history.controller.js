import { Project } from "../models/project.model.js";
import { EditHistory } from "../models/editHistory.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { isPlainObject, jsonSizeOk, parsePagination, pageInfo } from "../utils/validators.js";
import { TOOLS, LIMITS } from "../config/constants.js";

// POST /api/v1/projects/:id/history  { tool, params }
export const addStep = asyncHandler(async (req, res) => {
  const { tool, params = {} } = req.body || {};
  if (typeof tool !== "string" || !TOOLS.includes(tool)) {
    throw new ApiError(400, "tool is not a known tool name");
  }
  if (!isPlainObject(params) || !jsonSizeOk(params, LIMITS.MAX_HISTORY_PARAMS_BYTES)) {
    throw new ApiError(400, "params must be a small object");
  }

  // ONE atomic update gives the next step number. Even if two tabs save at the
  // same time, each gets a different number (no duplicates, no lost steps).
  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { $inc: { historySeq: 1 } },
    { new: true }
  );
  if (!project) throw new ApiError(404, "Project not found");

  const step = await EditHistory.create({
    project: project._id, owner: req.user._id, seq: project.historySeq, tool, params,
  });

  // Keep only the latest MAX_HISTORY_STEPS steps.
  const cutoff = project.historySeq - LIMITS.MAX_HISTORY_STEPS;
  if (cutoff > 0) await EditHistory.deleteMany({ project: project._id, seq: { $lte: cutoff } });

  res.status(201).json(new ApiResponse(201, step, "Step saved"));
});

// GET /api/v1/projects/:id/history?page=1&limit=20
export const listSteps = asyncHandler(async (req, res) => {
  const owned = await Project.exists({ _id: req.params.id, owner: req.user._id });
  if (!owned) throw new ApiError(404, "Project not found");

  const { page, limit, skip } = parsePagination(req.query);
  const filter = { project: req.params.id, owner: req.user._id };
  const [items, total] = await Promise.all([
    EditHistory.find(filter).sort({ seq: 1 }).skip(skip).limit(limit),
    EditHistory.countDocuments(filter),
  ]);
  res.status(200).json(new ApiResponse(200, { items, ...pageInfo(total, page, limit) }, "Edit history"));
});

// DELETE /api/v1/projects/:id/history   (reset)
export const clearSteps = asyncHandler(async (req, res) => {
  const owned = await Project.exists({ _id: req.params.id, owner: req.user._id });
  if (!owned) throw new ApiError(404, "Project not found");
  await EditHistory.deleteMany({ project: req.params.id, owner: req.user._id });
  res.status(200).json(new ApiResponse(200, null, "History cleared"));
});
