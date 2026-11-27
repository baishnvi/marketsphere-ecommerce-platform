import request from "supertest";
import app from "../src/app";
import { resetDb } from "./setup";

describe("auth", () => {
  beforeAll(async () => { await resetDb(); });

  it("registers a customer", async () => {
    const res = await request(app).post("/auth/register").send({ email: "a@b.com", password: "password123", name: "Alice" });
    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toBeTruthy();
  });

  it("rejects duplicate email", async () => {
    const res = await request(app).post("/auth/register").send({ email: "a@b.com", password: "password123", name: "Alice2" });
    expect(res.status).toBe(409);
  });

  it("logs in", async () => {
    const res = await request(app).post("/auth/login").send({ email: "a@b.com", password: "password123" });
    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe("CUSTOMER");
  });

  it("rejects bad password", async () => {
    const res = await request(app).post("/auth/login").send({ email: "a@b.com", password: "wrong" });
    expect(res.status).toBe(401);
  });
});