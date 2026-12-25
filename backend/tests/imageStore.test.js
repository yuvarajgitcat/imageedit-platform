// Tests the image checks. Uses a temporary upload folder, no database.
import { fileURLToPath } from "node:url";
process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/unused";
process.env.ACCESS_TOKEN_SECRET = "test-access-secret-test-access-secret";
process.env.REFRESH_TOKEN_SECRET = "test-refresh-secret-test-refresh-secret";
process.env.UPLOAD_DIR = fileURLToPath(new URL("../.tmp-test-uploads", import.meta.url));

import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const { decodeDataUrl, saveImage, removeUserImages, imagePath } = await import("../src/utils/imageStore.js");

// 1x1 PNG
const PNG_B64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const png = `data:image/png;base64,${PNG_B64}`;

after(async () => { await removeUserImages("tester"); });

test("valid png is accepted", () => {
  const r = decodeDataUrl(png);
  assert.equal(r.mime, "image/png");
  assert.equal(r.ext, "png");
});

test("wrong format text is rejected", () => {
  assert.throws(() => decodeDataUrl("hello"), (e) => e.statusCode === 400);
  assert.throws(() => decodeDataUrl(123), (e) => e.statusCode === 400);
});

test("gif and svg are not allowed", () => {
  assert.throws(() => decodeDataUrl("data:image/gif;base64,R0lGODlh"), (e) => e.statusCode === 415);
  assert.throws(() => decodeDataUrl("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="), (e) => e.statusCode === 415);
});

test("fake image (text renamed as png) is rejected", () => {
  const fake = "data:image/png;base64," + Buffer.from("this is not a png at all").toString("base64");
  assert.throws(() => decodeDataUrl(fake), (e) => e.statusCode === 415);
});

test("png label with jpeg bytes is rejected", () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]).toString("base64");
  assert.throws(() => decodeDataUrl(`data:image/png;base64,${jpeg}`), (e) => e.statusCode === 415);
});

test("file is saved inside the user's own folder only", async () => {
  const name = await saveImage("tester", decodeDataUrl(png));
  assert.match(name, /^[0-9a-f-]{36}\.png$/);
  assert.equal(fs.existsSync(imagePath("tester", name)), true);
  // a path trick cannot escape the folder
  assert.equal(imagePath("tester", "../../etc/passwd").includes(".."), false);
});
