import { Preset } from "../models/preset.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireString, isPlainObject, jsonSizeOk } from "../utils/validators.js";
import { LIMITS } from "../config/constants.js";

const checkValues = (v) => {
  if (!isPlainObject(v) || Object.keys(v).length === 0) throw new ApiError(400, "values must be a non-empty object");
  if (!jsonSizeOk(v, 5 * 1024)) throw new ApiError(413, "values is too large");
  return v;
};

// GET /api/v1/presets
export const listPresets = asyncHandler(async (req, res) => {
  const items = await Preset.find({ owner: req.user._id }).sort({ name: 1 });
  res.status(200).json(new ApiResponse(200, items, "Presets"));
});

// POST /api/v1/presets  { name, values }
export const createPreset = asyncHandler(async (req, res) => {
  const name = requireString(req.body?.name, "name", { max: 40 });
  const values = checkValues(req.body?.values);
  const count = await Preset.countDocuments({ owner: req.user._id });
  if (count >= LIMITS.MAX_PRESETS_PER_USER) throw new ApiError(403, `You can save only ${LIMITS.MAX_PRESETS_PER_USER} presets`);

  // Duplicate name -> unique index fails -> error handler gives 409.
  const preset = await Preset.create({ owner: req.user._id, name, values });
  res.status(201).json(new ApiResponse(201, preset, "Preset saved"));
});

// PATCH /api/v1/presets/:id  { name?, values? }
export const updatePreset = asyncHandler(async (req, res) => {
  const update = {};
  if (req.body?.name !== undefined) update.name = requireString(req.body.name, "name", { max: 40 });
  if (req.body?.values !== undefined) update.values = checkValues(req.body.values);
  if (Object.keys(update).length === 0) throw new ApiError(400, "Nothing to update");

  const preset = await Preset.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id }, { $set: update }, { new: true, runValidators: true }
  );
  if (!preset) throw new ApiError(404, "Preset not found");
  res.status(200).json(new ApiResponse(200, preset, "Preset updated"));
});

// DELETE /api/v1/presets/:id
export const deletePreset = asyncHandler(async (req, res) => {
  const result = await Preset.deleteOne({ _id: req.params.id, owner: req.user._id });
  if (result.deletedCount === 0) throw new ApiError(404, "Preset not found");
  res.status(200).json(new ApiResponse(200, null, "Preset deleted"));
});
