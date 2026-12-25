import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { verifyAccessToken } from "../utils/tokens.js";
import { User } from "../models/user.model.js";
import { isObjectId } from "../utils/validators.js";

// Use on every private route. Puts the logged-in user in req.user.
export const verifyJWT = asyncHandler(async (req, _res, next) => {
  const header = req.header("Authorization");
  const token =
    req.cookies?.accessToken ||
    (header && header.startsWith("Bearer ") ? header.slice(7) : null);
  if (!token) throw new ApiError(401, "Please log in first");

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch {
    throw new ApiError(401, "Session expired or invalid. Please log in again");
  }
  const user = await User.findById(decoded._id).select("-password -refreshTokenHash");
  if (!user) throw new ApiError(401, "Account no longer exists");
  req.user = user;
  next();
});

// Use AFTER verifyJWT on admin-only routes. Role is read from the database.
export const verifyAdmin = (req, _res, next) => {
  if (req.user?.role !== "admin") return next(new ApiError(403, "Admin access only"));
  next();
};

// router.param("id", validateObjectIdParam) rejects bad ids with 400.
export const validateObjectIdParam = (_req, _res, next, value) => {
  if (!isObjectId(value)) return next(new ApiError(400, "Invalid id"));
  next();
};

// For public routes that can also know who is logged in (e.g. feedback form).
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const header = req.header("Authorization");
  const token =
    req.cookies?.accessToken ||
    (header && header.startsWith("Bearer ") ? header.slice(7) : null);
  if (token) {
    try {
      const decoded = verifyAccessToken(token);
      req.user = await User.findById(decoded._id).select("-password -refreshTokenHash");
    } catch {
      /* invalid token on a public route is simply ignored */
    }
  }
  next();
});
