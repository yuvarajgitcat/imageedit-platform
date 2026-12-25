import { ApiError } from "./ApiError.js";
import { LIMITS } from "../config/constants.js";

const OBJECT_ID = /^[a-f\d]{24}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME = /^[a-z0-9_]{3,20}$/;

export const isObjectId = (v) => typeof v === "string" && OBJECT_ID.test(v);
export const isEmail = (v) => typeof v === "string" && v.length <= 254 && EMAIL.test(v);
export const isUsername = (v) => typeof v === "string" && USERNAME.test(v);
export const isPlainObject = (v) =>
  v !== null && typeof v === "object" && !Array.isArray(v);

// At least 8 chars (max 64), one letter and one digit.
export const isStrongPassword = (v) =>
  typeof v === "string" &&
  v.length >= 8 &&
  v.length <= 64 &&
  /[A-Za-z]/.test(v) &&
  /\d/.test(v);

// Every input must be the type we expect. This also blocks NoSQL injection
// like { "email": { "$gt": "" } }, because objects are rejected as strings.
export function requireString(value, field, { min = 1, max = 200 } = {}) {
  if (typeof value !== "string") {
    throw new ApiError(400, `${field} must be a string`);
  }
  const v = value.trim();
  if (v.length < min || v.length > max) {
    throw new ApiError(400, `${field} must be between ${min} and ${max} characters`);
  }
  return v;
}

export function jsonSizeOk(value, maxBytes = LIMITS.MAX_JSON_FIELD_BYTES) {
  try {
    return Buffer.byteLength(JSON.stringify(value)) <= maxBytes;
  } catch {
    return false;
  }
}

export function parsePagination(query) {
  let page = parseInt(query.page, 10);
  let limit = parseInt(query.limit, 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  if (!Number.isFinite(limit) || limit < 1) limit = 10;
  limit = Math.min(limit, LIMITS.MAX_PAGE_SIZE);
  return { page, limit, skip: (page - 1) * limit };
}

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function pageInfo(total, page, limit) {
  return { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}
