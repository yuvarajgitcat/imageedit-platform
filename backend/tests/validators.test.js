// Pure logic tests: no database, no server. Fast and safe to run anytime.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isEmail, isUsername, isStrongPassword, isObjectId, requireString,
  parsePagination, escapeRegex, jsonSizeOk, isPlainObject,
} from "../src/utils/validators.js";

test("email checks", () => {
  assert.equal(isEmail("a@b.co"), true);
  assert.equal(isEmail("no-at-sign"), false);
  assert.equal(isEmail({ $gt: "" }), false); // object is not an email
});

test("username checks", () => {
  assert.equal(isUsername("ravi_01"), true);
  assert.equal(isUsername("ab"), false);
  assert.equal(isUsername("Has Space"), false);
});

test("password strength", () => {
  assert.equal(isStrongPassword("abc12345"), true);
  assert.equal(isStrongPassword("abcdefgh"), false); // no digit
  assert.equal(isStrongPassword("12345678"), false); // no letter
  assert.equal(isStrongPassword("a1"), false);       // too short
  assert.equal(isStrongPassword("a1".repeat(40)), false); // too long
});

test("object id checks", () => {
  assert.equal(isObjectId("507f1f77bcf86cd799439011"), true);
  assert.equal(isObjectId("123"), false);
  assert.equal(isObjectId("twelve chars"), false); // mongoose.isValid would accept this
});

test("requireString blocks non-strings and bad lengths", () => {
  assert.equal(requireString("  hi  ", "x", { min: 2 }), "hi");
  assert.throws(() => requireString({ $ne: 1 }, "x"), /must be a string/);
  assert.throws(() => requireString("a", "x", { min: 2 }), /between/);
  assert.throws(() => requireString("a".repeat(300), "x"), /between/);
});

test("pagination defaults and limits", () => {
  assert.deepEqual(parsePagination({}), { page: 1, limit: 10, skip: 0 });
  assert.equal(parsePagination({ limit: "1000" }).limit, 50);
  assert.equal(parsePagination({ page: "-3" }).page, 1);
  assert.equal(parsePagination({ page: "3", limit: "10" }).skip, 20);
});

test("regex escape stops regex injection", () => {
  assert.equal(escapeRegex("a.b*c"), "a\\.b\\*c");
});

test("json size and plain object", () => {
  assert.equal(jsonSizeOk({ a: 1 }, 100), true);
  assert.equal(jsonSizeOk({ a: "x".repeat(200) }, 100), false);
  assert.equal(isPlainObject([]), false);
  assert.equal(isPlainObject({}), true);
});
