import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { hashPassword, verifyPassword } from "../src/lib/password.js";
import { signToken, verifyToken } from "../src/lib/token.js";
import { requireRole } from "../src/middleware/auth.js";

const app = createApp();

describe("contraseñas", () => {
  it("guarda un hash con sal y lo verifica", async () => {
    const hash = await hashPassword("secreta123");
    expect(hash).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    expect(await verifyPassword("secreta123", hash)).toBe(true);
    expect(await verifyPassword("otra", hash)).toBe(false);
  });

  it("dos hashes de la misma contraseña son distintos", async () => {
    expect(await hashPassword("abc12345")).not.toBe(await hashPassword("abc12345"));
  });
});

describe("tokens", () => {
  it("firma y valida el rol", async () => {
    const token = await signToken({ userId: 7, role: "reclutador" });
    expect(await verifyToken(token)).toEqual({ userId: 7, role: "reclutador" });
  });

  it("rechaza un token alterado", async () => {
    const token = await signToken({ userId: 7, role: "reclutador" });
    const [h, , s] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ userId: 1, role: "jefe_area" })).toString("base64url");
    expect(await verifyToken(`${h}.${forged}.${s}`)).toBeNull();
  });
});

describe("rutas protegidas", () => {
  it("health responde sin sesión", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
  });

  it.each(["/candidates", "/dashboard", "/reports", "/team", "/profiles"])("%s exige token", async (path) => {
    const res = await request(app).get(path);
    expect(res.status).toBe(401);
  });

  it("rechaza un token inválido", async () => {
    const res = await request(app).get("/candidates").set("Authorization", "Bearer no-es-un-token");
    expect(res.status).toBe(401);
  });

  it("login valida los campos antes de consultar la base", async () => {
    const res = await request(app).post("/auth/login").send({ email: "no-es-correo", password: "" });
    expect(res.status).toBe(400);
    expect(res.body.errors.email).toBeDefined();
    expect(res.body.errors.password).toBeDefined();
  });

  it("requireRole bloquea a otros roles", () => {
    const guard = requireRole("jefe_area");
    let error: { status?: number } | undefined;
    guard({ user: { role: "reclutador" } } as never, {} as never, (e?: unknown) => (error = e as typeof error));
    expect(error?.status).toBe(403);
  });
});
