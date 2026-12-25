import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { env } from "../config/env.js";

export const signAccessToken = (user) =>
  jwt.sign({ _id: user._id, role: user.role }, env.ACCESS_TOKEN_SECRET, {
    expiresIn: env.ACCESS_TOKEN_EXPIRY,
  });

export const signRefreshToken = (user) =>
  jwt.sign({ _id: user._id, jti: crypto.randomUUID() }, env.REFRESH_TOKEN_SECRET, {
    expiresIn: env.REFRESH_TOKEN_EXPIRY,
  });

export const verifyAccessToken = (t) => jwt.verify(t, env.ACCESS_TOKEN_SECRET);
export const verifyRefreshToken = (t) => jwt.verify(t, env.REFRESH_TOKEN_SECRET);

// We store only a hash of the refresh token, never the token itself.
export const hashToken = (t) => crypto.createHash("sha256").update(t).digest("hex");

const baseCookie = {
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? "none" : "lax",
};
export const accessCookieOptions = { ...baseCookie, maxAge: 15 * 60 * 1000 };
export const refreshCookieOptions = { ...baseCookie, maxAge: 7 * 24 * 60 * 60 * 1000 };
export const clearCookieOptions = baseCookie;
