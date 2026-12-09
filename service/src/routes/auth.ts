import { eq } from "drizzle-orm";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { HttpError, parseBody } from "../lib/http.js";
import { verifyPassword } from "../lib/password.js";
import { signToken } from "../lib/token.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

/** Frena ataques de fuerza bruta: 10 intentos por IP cada 15 minutos. */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Demasiados intentos. Espera unos minutos e intenta de nuevo." },
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Correo inválido")),
  password: z.string().min(1, "Escribe tu contraseña").max(200),
});

authRouter.post("/login", loginLimiter, async (req, res) => {
  const { email, password } = parseBody(loginSchema, req.body);
  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new HttpError(401, "Correo o contraseña incorrectos.");
  }
  const token = await signToken({ userId: user.id, role: user.role });
  res.json({
    token,
    user: { userId: user.id, email: user.email, name: user.name, role: user.role, departmentId: user.departmentId },
  });
});

/** Datos frescos de la sesión (el cliente los usa al abrir la app). */
authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});
