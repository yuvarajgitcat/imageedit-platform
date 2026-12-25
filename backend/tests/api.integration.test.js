// FULL flow test. Needs a real MongoDB. It is skipped unless you set:
//   MONGODB_URI_TEST=mongodb://127.0.0.1:27017/imageedit_test
// WARNING: this database is wiped at the start. Never point it at real data.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";

const URI = process.env.MONGODB_URI_TEST;
const skip = !URI && "MONGODB_URI_TEST not set (integration tests skipped)";

import { fileURLToPath } from "node:url";
process.env.NODE_ENV = "test";
process.env.MONGODB_URI = URI || "mongodb://127.0.0.1:27017/unused";
process.env.ACCESS_TOKEN_SECRET = "test-access-secret-test-access-secret";
process.env.REFRESH_TOKEN_SECRET = "test-refresh-secret-test-refresh-secret";
process.env.UPLOAD_DIR = fileURLToPath(new URL("../.tmp-test-uploads-int", import.meta.url));

const request = (await import("supertest")).default;
const { default: app } = await import("../src/app.js");
const mongoose = (await import("mongoose")).default;
const { connectDB, disconnectDB } = await import("../src/db/connect.js");
const { User } = await import("../src/models/user.model.js");
const fs = await import("node:fs");

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const userA = { fullName: "User A", username: "usera", email: "a@example.com", password: "abc12345", consent: true };
const userB = { fullName: "User B", username: "userb", email: "b@example.com", password: "abc12345", consent: true };

before(async () => {
  if (skip) return;
  await connectDB(URI);
  await mongoose.connection.dropDatabase();
  await Promise.all(mongoose.modelNames().map((m) => mongoose.model(m).syncIndexes()));
});
after(async () => {
  if (skip) return;
  fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true });
  await disconnectDB();
});

async function registerAndLogin(u) {
  await request(app).post("/api/v1/auth/register").send(u).expect(201);
  const res = await request(app).post("/api/v1/auth/login").send({ identifier: u.email, password: u.password }).expect(200);
  return res.body.data.accessToken;
}
const auth = (t) => ({ Authorization: `Bearer ${t}` });

test("register, duplicate, login, wrong password", { skip }, async () => {
  await request(app).post("/api/v1/auth/register").send(userA).expect(201);
  const dup = await request(app).post("/api/v1/auth/register").send(userA);
  assert.equal(dup.status, 409);
  await request(app).post("/api/v1/auth/login").send({ identifier: "usera", password: "abc12345" }).expect(200);
  await request(app).post("/api/v1/auth/login").send({ identifier: "usera", password: "wrong1234" }).expect(401);
  await request(app).post("/api/v1/auth/login").send({ identifier: "nobody", password: "abc12345" }).expect(401);
});

test("role cannot be set from the request", { skip }, async () => {
  await request(app).post("/api/v1/auth/register").send({ ...userB, role: "admin" }).expect(201);
  const u = await User.findOne({ username: "userb" });
  assert.equal(u.role, "user");
});

test("project flow: create, list, image, rename, history, delete", { skip }, async () => {
  const token = await registerAndLogin({ ...userA, username: "usera2", email: "a2@example.com" });
  const created = await request(app).post("/api/v1/projects").set(auth(token))
    .send({ name: "Holiday", image: PNG, width: 1, height: 1, editState: { brightness: 10 } }).expect(201);
  const id = created.body.data._id;

  const list = await request(app).get("/api/v1/projects?q=holi").set(auth(token)).expect(200);
  assert.equal(list.body.data.total, 1);

  const img = await request(app).get(`/api/v1/projects/${id}/image`).set(auth(token)).expect(200);
  assert.equal(img.headers["content-type"].startsWith("image/png"), true);

  await request(app).patch(`/api/v1/projects/${id}`).set(auth(token)).send({ name: "Holiday 2" }).expect(200);
  await request(app).patch(`/api/v1/projects/${id}`).set(auth(token)).send({}).expect(400);

  // 5 steps added at the same moment must get 5 different numbers
  const results = await Promise.all(
    Array.from({ length: 5 }, () => request(app).post(`/api/v1/projects/${id}/history`).set(auth(token)).send({ tool: "blur", params: { r: 2 } }))
  );
  results.forEach((r) => assert.equal(r.status, 201));
  const seqs = results.map((r) => r.body.data.seq).sort((a, b) => a - b);
  assert.deepEqual(seqs, [1, 2, 3, 4, 5]);

  await request(app).post(`/api/v1/projects/${id}/history`).set(auth(token)).send({ tool: "not-a-tool" }).expect(400);
  await request(app).delete(`/api/v1/projects/${id}`).set(auth(token)).expect(200);
  await request(app).get(`/api/v1/projects/${id}`).set(auth(token)).expect(404);
});

test("bad uploads are rejected", { skip }, async () => {
  const token = await registerAndLogin({ ...userA, username: "usera3", email: "a3@example.com" });
  const fake = "data:image/png;base64," + Buffer.from("not an image").toString("base64");
  await request(app).post("/api/v1/projects").set(auth(token)).send({ name: "x", image: fake }).expect(415);
  await request(app).post("/api/v1/projects").set(auth(token)).send({ name: "x", image: "data:image/gif;base64,R0lGODlh" }).expect(415);
  await request(app).post("/api/v1/projects").set(auth(token)).send({ image: PNG }).expect(400);
});

test("a user cannot see another user's project (404)", { skip }, async () => {
  const t1 = await registerAndLogin({ ...userA, username: "owner1", email: "o1@example.com" });
  const t2 = await registerAndLogin({ ...userA, username: "other1", email: "ot1@example.com" });
  const p = await request(app).post("/api/v1/projects").set(auth(t1)).send({ name: "Private", image: PNG }).expect(201);
  const id = p.body.data._id;
  await request(app).get(`/api/v1/projects/${id}`).set(auth(t2)).expect(404);
  await request(app).get(`/api/v1/projects/${id}/image`).set(auth(t2)).expect(404);
  await request(app).patch(`/api/v1/projects/${id}`).set(auth(t2)).send({ name: "hack" }).expect(404);
  await request(app).delete(`/api/v1/projects/${id}`).set(auth(t2)).expect(404);
  await request(app).post(`/api/v1/projects/${id}/history`).set(auth(t2)).send({ tool: "blur" }).expect(404);
});

test("presets: create, duplicate name, delete", { skip }, async () => {
  const token = await registerAndLogin({ ...userA, username: "preset1", email: "p1@example.com" });
  const c = await request(app).post("/api/v1/presets").set(auth(token)).send({ name: "Warm", values: { temperature: 20 } }).expect(201);
  await request(app).post("/api/v1/presets").set(auth(token)).send({ name: "Warm", values: { temperature: 5 } }).expect(409);
  await request(app).delete(`/api/v1/presets/${c.body.data._id}`).set(auth(token)).expect(200);
});

test("settings: defaults, update, bad value", { skip }, async () => {
  const token = await registerAndLogin({ ...userA, username: "set1", email: "s1@example.com" });
  const get = await request(app).get("/api/v1/users/me/settings").set(auth(token)).expect(200);
  assert.equal(get.body.data.fontSize, 16);
  await request(app).patch("/api/v1/users/me/settings").set(auth(token)).send({ theme: "high-contrast", fontSize: 20 }).expect(200);
  await request(app).patch("/api/v1/users/me/settings").set(auth(token)).send({ theme: "neon" }).expect(400);
  await request(app).patch("/api/v1/users/me/settings").set(auth(token)).send({ fontSize: 99 }).expect(400);
});

test("admin: only admin can open admin routes; user login and admin login are separate", { skip }, async () => {
  const userToken = await registerAndLogin({ ...userA, username: "plain1", email: "pl1@example.com" });
  await request(app).get("/api/v1/admin/stats").set(auth(userToken)).expect(403);

  await User.create({ fullName: "Admin", username: "boss", email: "boss@example.com", password: "abc12345", role: "admin" });
  await request(app).post("/api/v1/auth/login").send({ identifier: "boss", password: "abc12345" }).expect(401);
  const login = await request(app).post("/api/v1/auth/admin/login").send({ identifier: "boss", password: "abc12345" }).expect(200);
  const adminToken = login.body.data.accessToken;
  await request(app).post("/api/v1/auth/admin/login").send({ identifier: "plain1", password: "abc12345" }).expect(401);

  await request(app).post("/api/v1/usage").set(auth(userToken)).send({ tool: "blur" }).expect(200);
  await request(app).post("/api/v1/usage/image-processed").set(auth(userToken)).send({}).expect(200);
  const stats = await request(app).get("/api/v1/admin/stats").set(auth(adminToken)).expect(200);
  assert.equal(stats.body.data.mostUsedTools[0].tool, "blur");
  assert.equal(stats.body.data.imagesProcessed, 1);
  await request(app).get("/api/v1/admin/users").set(auth(adminToken)).expect(200);
});

test("refresh token rotation: old token cannot be reused", { skip }, async () => {
  await request(app).post("/api/v1/auth/register").send({ ...userA, username: "rot1", email: "rot1@example.com" }).expect(201);
  const login = await request(app).post("/api/v1/auth/login").send({ identifier: "rot1", password: "abc12345" }).expect(200);
  const oldRefresh = login.body.data.refreshToken;
  await request(app).post("/api/v1/auth/refresh-token").send({ refreshToken: oldRefresh }).expect(200);
  await request(app).post("/api/v1/auth/refresh-token").send({ refreshToken: oldRefresh }).expect(401);
});

test("delete account removes everything", { skip }, async () => {
  const token = await registerAndLogin({ ...userA, username: "bye1", email: "bye1@example.com" });
  await request(app).post("/api/v1/projects").set(auth(token)).send({ name: "Gone", image: PNG }).expect(201);
  await request(app).delete("/api/v1/users/me").set(auth(token)).send({ password: "wrong1234" }).expect(401);
  await request(app).delete("/api/v1/users/me").set(auth(token)).send({ password: "abc12345" }).expect(200);
  assert.equal(await User.countDocuments({ username: "bye1" }), 0);
  await request(app).get("/api/v1/users/me").set(auth(token)).expect(401);
});
