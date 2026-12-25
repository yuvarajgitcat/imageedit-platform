import { User } from "../models/user.model.js";
import { UserSettings } from "../models/userSettings.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  signAccessToken, signRefreshToken, verifyRefreshToken, hashToken,
  accessCookieOptions, refreshCookieOptions, clearCookieOptions,
} from "../utils/tokens.js";
import {
  requireString, isEmail, isUsername, isStrongPassword,
} from "../utils/validators.js";

const publicUser = (u) => ({
  _id: u._id, fullName: u.fullName, username: u.username, email: u.email,
  role: u.role, createdAt: u.createdAt,
});

async function issueTokens(user, res) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await User.updateOne({ _id: user._id }, { refreshTokenHash: hashToken(refreshToken) });
  res
    .cookie("accessToken", accessToken, accessCookieOptions)
    .cookie("refreshToken", refreshToken, refreshCookieOptions);
  return { accessToken, refreshToken };
}

// POST /api/v1/auth/register
export const register = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const fullName = requireString(body.fullName, "fullName", { min: 2, max: 80 });
  const username = requireString(body.username, "username", { min: 3, max: 20 }).toLowerCase();
  const email = requireString(body.email, "email", { max: 254 }).toLowerCase();

  if (!isUsername(username)) {
    throw new ApiError(400, "username can have only letters, numbers and underscore (3-20 characters)");
  }
  if (!isEmail(email)) throw new ApiError(400, "email is not valid");
  if (!isStrongPassword(body.password)) {
    throw new ApiError(400, "password must be 8-64 characters with at least one letter and one number");
  }
  // The privacy notice must be accepted (checkbox on the sign-up form).
  if (body.consent !== true) {
    throw new ApiError(400, "You must accept the privacy notice to register");
  }

  const user = await User.create({
    fullName, username, email, password: body.password,
    role: "user", // role can never come from the request
    consent: User.consentFor(),
  });
  await UserSettings.create({ user: user._id });

  res.status(201).json(new ApiResponse(201, publicUser(user), "Registered successfully. Please log in"));
});

async function loginWithRole(req, res, role) {
  const body = req.body || {};
  const identifier = requireString(body.identifier ?? body.email ?? body.username, "identifier", { max: 254 }).toLowerCase();
  const password = requireString(body.password, "password", { max: 64 });

  const user = await User.findOne({
    $or: [{ email: identifier }, { username: identifier }],
  }).select("+password");

  // Same message for every failure, so attackers cannot find which emails exist.
  const invalid = new ApiError(401, "Invalid credentials");
  if (!user || user.role !== role) throw invalid;
  if (!(await user.isPasswordCorrect(password))) throw invalid;

  const tokens = await issueTokens(user, res);
  res.status(200).json(new ApiResponse(200, { user: publicUser(user), ...tokens }, "Logged in successfully"));
}

// POST /api/v1/auth/login  (normal users only)
export const login = asyncHandler((req, res) => loginWithRole(req, res, "user"));

// POST /api/v1/auth/admin/login  (admins only)
export const adminLogin = asyncHandler((req, res) => loginWithRole(req, res, "admin"));

// POST /api/v1/auth/logout
export const logout = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $unset: { refreshTokenHash: 1 } });
  res
    .clearCookie("accessToken", clearCookieOptions)
    .clearCookie("refreshToken", clearCookieOptions)
    .status(200)
    .json(new ApiResponse(200, null, "Logged out"));
});

// POST /api/v1/auth/refresh-token
export const refreshToken = asyncHandler(async (req, res) => {
  const incoming = req.cookies?.refreshToken || req.body?.refreshToken;
  if (typeof incoming !== "string" || !incoming) throw new ApiError(401, "Refresh token missing");

  let decoded;
  try {
    decoded = verifyRefreshToken(incoming);
  } catch {
    throw new ApiError(401, "Refresh token expired or invalid. Please log in again");
  }
  const user = await User.findById(decoded._id).select("+refreshTokenHash");
  if (!user) throw new ApiError(401, "Account no longer exists");

  if (!user.refreshTokenHash || user.refreshTokenHash !== hashToken(incoming)) {
    // An old (already used) token came again: treat as theft and log everyone out.
    await User.updateOne({ _id: user._id }, { $unset: { refreshTokenHash: 1 } });
    throw new ApiError(401, "Refresh token already used. Please log in again");
  }
  const tokens = await issueTokens(user, res);
  res.status(200).json(new ApiResponse(200, tokens, "Token refreshed"));
});

// POST /api/v1/auth/change-password
export const changePassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  requireString(oldPassword, "oldPassword", { max: 64 });
  if (!isStrongPassword(newPassword)) {
    throw new ApiError(400, "newPassword must be 8-64 characters with at least one letter and one number");
  }
  if (oldPassword === newPassword) throw new ApiError(400, "New password must be different");

  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.isPasswordCorrect(oldPassword))) throw new ApiError(401, "Old password is wrong");

  user.password = newPassword;
  user.refreshTokenHash = undefined; // all other devices must log in again
  await user.save();

  res
    .clearCookie("accessToken", clearCookieOptions)
    .clearCookie("refreshToken", clearCookieOptions)
    .status(200)
    .json(new ApiResponse(200, null, "Password changed. Please log in again"));
});
