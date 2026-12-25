import { User } from "../models/user.model.js";
import { UserSettings } from "../models/userSettings.model.js";
import { Project } from "../models/project.model.js";
import { EditHistory } from "../models/editHistory.model.js";
import { Preset } from "../models/preset.model.js";
import { Feedback } from "../models/feedback.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { removeUserImages } from "../utils/imageStore.js";
import { clearCookieOptions } from "../utils/tokens.js";
import { requireString, isEmail, isPlainObject } from "../utils/validators.js";
import { THEMES, TEXT_SPACINGS, CONSENT_VERSION } from "../config/constants.js";

// GET /api/v1/users/me
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, req.user, "Current user"));
});

// PATCH /api/v1/users/me  (fullName and/or email)
export const updateMe = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const update = {};
  if (body.fullName !== undefined) update.fullName = requireString(body.fullName, "fullName", { min: 2, max: 80 });
  if (body.email !== undefined) {
    const email = requireString(body.email, "email", { max: 254 }).toLowerCase();
    if (!isEmail(email)) throw new ApiError(400, "email is not valid");
    update.email = email;
  }
  if (Object.keys(update).length === 0) throw new ApiError(400, "Nothing to update");

  const user = await User.findByIdAndUpdate(req.user._id, update, { new: true, runValidators: true })
    .select("-password -refreshTokenHash");
  res.status(200).json(new ApiResponse(200, user, "Profile updated"));
});

// DELETE /api/v1/users/me  { "password": "..." }
// Deletes the account and EVERYTHING the user saved (privacy requirement).
export const deleteMe = asyncHandler(async (req, res) => {
  if (req.user.role === "admin") throw new ApiError(403, "Admin accounts cannot be deleted here");
  const password = requireString(req.body?.password, "password", { max: 64 });

  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.isPasswordCorrect(password))) throw new ApiError(401, "Password is wrong");

  const id = user._id;
  await removeUserImages(id); // files first, then database records
  await Promise.all([
    EditHistory.deleteMany({ owner: id }),
    Project.deleteMany({ owner: id }),
    Preset.deleteMany({ owner: id }),
    UserSettings.deleteOne({ user: id }),
    Feedback.updateMany({ user: id }, { user: null }), // keep message, remove link to user
  ]);
  await User.deleteOne({ _id: id });

  res
    .clearCookie("accessToken", clearCookieOptions)
    .clearCookie("refreshToken", clearCookieOptions)
    .status(200)
    .json(new ApiResponse(200, null, "Account and all saved data deleted"));
});

// DELETE /api/v1/users/me/images  { "password": "..." }
// Deletes only saved images/projects, keeps the account.
export const deleteMyImages = asyncHandler(async (req, res) => {
  const password = requireString(req.body?.password, "password", { max: 64 });
  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.isPasswordCorrect(password))) throw new ApiError(401, "Password is wrong");

  await removeUserImages(user._id);
  await Promise.all([
    EditHistory.deleteMany({ owner: user._id }),
    Project.deleteMany({ owner: user._id }),
  ]);
  res.status(200).json(new ApiResponse(200, null, "All saved images deleted"));
});

// GET /api/v1/users/me/settings  (accessibility)
// Returns the user's settings; creates the default ones if missing.
// If two requests create at the same time, the unique index stops the second
// one (error 11000) and we simply read the first one.
async function getOrCreateSettings(userId) {
  let settings = await UserSettings.findOne({ user: userId });
  if (settings) return settings;
  try {
    return await UserSettings.create({ user: userId });
  } catch (err) {
    if (err.code === 11000) return UserSettings.findOne({ user: userId });
    throw err;
  }
}

export const getSettings = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, await getOrCreateSettings(req.user._id), "Settings"));
});

// PATCH /api/v1/users/me/settings
export const updateSettings = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!isPlainObject(b)) throw new ApiError(400, "Body must be an object");
  const update = {};

  if (b.fontSize !== undefined) {
    if (!Number.isInteger(b.fontSize) || b.fontSize < 12 || b.fontSize > 32) {
      throw new ApiError(400, "fontSize must be a whole number from 12 to 32");
    }
    update.fontSize = b.fontSize;
  }
  if (b.theme !== undefined) {
    if (!THEMES.includes(b.theme)) throw new ApiError(400, `theme must be one of: ${THEMES.join(", ")}`);
    update.theme = b.theme;
  }
  if (b.textSpacing !== undefined) {
    if (!TEXT_SPACINGS.includes(b.textSpacing)) throw new ApiError(400, `textSpacing must be one of: ${TEXT_SPACINGS.join(", ")}`);
    update.textSpacing = b.textSpacing;
  }
  for (const k of ["reducedMotion", "keyboardNavigation"]) {
    if (b[k] !== undefined) {
      if (typeof b[k] !== "boolean") throw new ApiError(400, `${k} must be true or false`);
      update[k] = b[k];
    }
  }
  if (Object.keys(update).length === 0) throw new ApiError(400, "Nothing to update");

  await getOrCreateSettings(req.user._id);
  const settings = await UserSettings.findOneAndUpdate(
    { user: req.user._id }, { $set: update }, { new: true, runValidators: true }
  );
  res.status(200).json(new ApiResponse(200, settings, "Settings saved"));
});

// GET /api/v1/users/me/consent
export const getConsent = asyncHandler(async (req, res) => {
  const consent = req.user.toObject().consent ?? {};
  res.status(200).json(new ApiResponse(200, { ...consent, currentVersion: CONSENT_VERSION }, "Consent record"));
});
