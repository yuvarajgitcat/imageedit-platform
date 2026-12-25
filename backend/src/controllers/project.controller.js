import fs from "node:fs";
import { Project } from "../models/project.model.js";
import { EditHistory } from "../models/editHistory.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { decodeDataUrl, saveImage, removeImage, imagePath } from "../utils/imageStore.js";
import {
  requireString, isPlainObject, jsonSizeOk, parsePagination, escapeRegex, pageInfo,
} from "../utils/validators.js";
import { LIMITS } from "../config/constants.js";

const view = (p) => ({
  _id: p._id, name: p.name, width: p.width, height: p.height,
  imageMime: p.imageMime, imageSize: p.imageSize,
  editState: p.editState, historySteps: p.historySeq,
  imageUrl: `/api/v1/projects/${p._id}/image`,
  createdAt: p.createdAt, updatedAt: p.updatedAt,
});

const optionalDimension = (v, field) => {
  if (v === undefined) return undefined;
  if (!Number.isInteger(v) || v < 1 || v > 20000) throw new ApiError(400, `${field} must be a whole number from 1 to 20000`);
  return v;
};

const checkEditState = (v) => {
  if (!isPlainObject(v)) throw new ApiError(400, "editState must be an object");
  if (!jsonSizeOk(v)) throw new ApiError(413, "editState is too large");
  return v;
};

// POST /api/v1/projects  { name, image: "data:image/png;base64,...", editState?, width?, height? }
export const createProject = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const name = requireString(b.name, "name", { max: 60 });
  const editState = b.editState === undefined ? {} : checkEditState(b.editState);
  const width = optionalDimension(b.width, "width");
  const height = optionalDimension(b.height, "height");
  const decoded = decodeDataUrl(b.image);

  const count = await Project.countDocuments({ owner: req.user._id });
  if (count >= LIMITS.MAX_PROJECTS_PER_USER) {
    throw new ApiError(403, `You can save only ${LIMITS.MAX_PROJECTS_PER_USER} projects. Delete one first`);
  }

  const imageFile = await saveImage(req.user._id, decoded);
  try {
    const project = await Project.create({
      owner: req.user._id, name, imageFile, imageMime: decoded.mime,
      imageSize: decoded.buffer.length, width, height, editState,
    });
    res.status(201).json(new ApiResponse(201, view(project), "Project saved"));
  } catch (err) {
    await removeImage(req.user._id, imageFile); // do not leave orphan files
    throw err;
  }
});

// GET /api/v1/projects?page=1&limit=10&q=holiday
export const listProjects = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { owner: req.user._id };
  if (typeof req.query.q === "string" && req.query.q.trim()) {
    filter.name = { $regex: escapeRegex(req.query.q.trim().slice(0, 60)), $options: "i" };
  }
  const [items, total] = await Promise.all([
    Project.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit),
    Project.countDocuments(filter),
  ]);
  res.status(200).json(new ApiResponse(200, { items: items.map(view), ...pageInfo(total, page, limit) }, "Projects"));
});

// Finds a project only if it belongs to the logged-in user.
// Someone else's project gives 404 (not 403), so ids cannot be guessed.
async function ownProject(req) {
  const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
  if (!project) throw new ApiError(404, "Project not found");
  return project;
}

// GET /api/v1/projects/:id
export const getProject = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, view(await ownProject(req)), "Project"));
});

// GET /api/v1/projects/:id/image
export const getProjectImage = asyncHandler(async (req, res) => {
  const project = await ownProject(req);
  const file = imagePath(req.user._id, project.imageFile);
  if (!fs.existsSync(file)) throw new ApiError(404, "Image file is missing");
  res.set({ "Content-Type": project.imageMime, "Cache-Control": "private, no-store" });
  res.sendFile(file, { dotfiles: "allow" });
});

// PATCH /api/v1/projects/:id  { name?, editState?, image?, width?, height? }
export const updateProject = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const update = {};
  if (b.name !== undefined) update.name = requireString(b.name, "name", { max: 60 });
  if (b.editState !== undefined) update.editState = checkEditState(b.editState);
  if (b.width !== undefined) update.width = optionalDimension(b.width, "width");
  if (b.height !== undefined) update.height = optionalDimension(b.height, "height");

  let decoded = null;
  if (b.image !== undefined) decoded = decodeDataUrl(b.image);
  if (Object.keys(update).length === 0 && !decoded) throw new ApiError(400, "Nothing to update");

  const existing = await ownProject(req);
  let newFile = null;
  if (decoded) {
    newFile = await saveImage(req.user._id, decoded);
    Object.assign(update, { imageFile: newFile, imageMime: decoded.mime, imageSize: decoded.buffer.length });
  }
  try {
    const project = await Project.findOneAndUpdate(
      { _id: existing._id, owner: req.user._id },
      { $set: update },
      { new: true, runValidators: true }
    );
    if (!project) throw new ApiError(404, "Project not found"); // deleted at the same moment
    if (newFile) await removeImage(req.user._id, existing.imageFile);
    res.status(200).json(new ApiResponse(200, view(project), "Project updated"));
  } catch (err) {
    if (newFile) await removeImage(req.user._id, newFile);
    throw err;
  }
});

// DELETE /api/v1/projects/:id
export const deleteProject = asyncHandler(async (req, res) => {
  const project = await ownProject(req);
  await removeImage(req.user._id, project.imageFile);
  await EditHistory.deleteMany({ project: project._id });
  await Project.deleteOne({ _id: project._id });
  res.status(200).json(new ApiResponse(200, null, "Project deleted"));
});
