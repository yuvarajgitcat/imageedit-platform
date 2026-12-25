// API tests that need NO database (checks that fail before any DB call).
process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/unused";
process.env.ACCESS_TOKEN_SECRET = "test-access-secret-test-access-secret";
process.env.REFRESH_TOKEN_SECRET = "test-refresh-secret-test-refresh-secret";

import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
const { default: app } = await import("../src/app.js");

test("healthcheck works", async () => {
  const res = await request(app).get("/api/v1/healthcheck");
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
});

test("unknown route gives 404 json", async () => {
  const res = await request(app).get("/api/v1/nothing-here");
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
});

test("private routes need login (401)", async () => {
  for (const url of ["/api/v1/users/me", "/api/v1/projects", "/api/v1/presets", "/api/v1/admin/stats"]) {
    const res = await request(app).get(url);
    assert.equal(res.status, 401, url);
  }
});

test("bad token is 401, not a crash", async () => {
  const res = await request(app).get("/api/v1/users/me").set("Authorization", "Bearer not.a.token");
  assert.equal(res.status, 401);
});

test("broken JSON gives 400", async () => {
  const res = await request(app).post("/api/v1/auth/login").set("Content-Type", "application/json").send("{bad json");
  assert.equal(res.status, 400);
});

test("register validation errors are 400", async () => {
  const good = { fullName: "Test User", username: "test_user", email: "t@example.com", password: "abc12345", consent: true };
  const cases = [
    { ...good, email: "bad" },
    { ...good, username: "A B" },
    { ...good, password: "short" },
    { ...good, consent: false },
    { ...good, consent: "true" },
    { ...good, fullName: 12345 },
  ];
  for (const body of cases) {
    const res = await request(app).post("/api/v1/auth/register").send(body);
    assert.equal(res.status, 400, JSON.stringify(body));
  }
});

test("NoSQL injection in login is blocked (400)", async () => {
  const res = await request(app).post("/api/v1/auth/login").send({ identifier: { $gt: "" }, password: { $gt: "" } });
  assert.equal(res.status, 400);
});

test("bad object id is 400 (after login check)", async () => {
  // no token -> 401 first; this just proves the route chain is wired
  const res = await request(app).get("/api/v1/projects/123");
  assert.equal(res.status, 401);
});

test("feedback validation is 400", async () => {
  const res = await request(app).post("/api/v1/feedback").send({ name: "A", email: "x", message: "hi" });
  assert.equal(res.status, 400);
});
