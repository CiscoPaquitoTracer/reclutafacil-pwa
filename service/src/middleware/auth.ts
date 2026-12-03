import { eq } from "drizzle-orm";
import type { NextFunction, Request, Response } from "express";
import { db } from "../db/index.js";
import { users, type Role } from "../db/schema.js";
import { HttpError } from "../lib/http.js";
import { verifyToken } from "../lib/token.js";

export type SessionUser = { userId: number; email: string; name: string; role: Role; departmentId: number | null };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}

/**
 * Exige un token Bearer válido y vuelve a leer al usuario en la base en cada petición:
 * si el jefe de área elimina la cuenta o le cambia el rol, se aplica de inmediato.
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  const payload = token ? await verifyToken(token) : null;
  if (!payload) return next(new HttpError(401, "Inicia sesión para continuar."));

  const user = await db.query.users.findFirst({
    where: eq(users.id, payload.userId),
    columns: { id: true, email: true, name: true, role: true, departmentId: true },
  });
  if (!user) return next(new HttpError(401, "Tu cuenta ya no existe."));

  req.user = { userId: user.id, email: user.email, name: user.name, role: user.role, departmentId: user.departmentId };
  next();
}

/** Restringe la ruta a ciertos roles. Va después de requireAuth. */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new HttpError(401, "Inicia sesión para continuar."));
    if (!roles.includes(req.user.role)) return next(new HttpError(403, "Tu rol no tiene acceso a esta sección."));
    next();
  };
}

/** Atajos de los permisos del sistema. */
export const staff = requireRole("jefe_area", "reclutador"); // reclutamiento: candidatos, vacantes, entrevistas
export const recruiter = requireRole("reclutador"); // solo los reclutadores modifican candidatos y entrevistas
export const boss = requireRole("jefe_area"); // SuperAdmin: catálogos, equipo y reportes
