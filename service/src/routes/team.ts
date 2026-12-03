import { eq, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { candidates, departments, interviews, jobProfiles, users } from "../db/schema.js";
import { badRequest, conflict, idParam, notFound, parseBody } from "../lib/http.js";
import { hashPassword } from "../lib/password.js";
import { getDepartments, getDirectors, getRecruiterStats } from "../queries.js";

/**
 * Catálogos del SuperAdmin (jefe de área): cuentas del equipo y departamentos.
 * app.ts protege /team y /departments con el guardia `boss`.
 */
export const teamRouter = Router();

const MEMBER_ROLES = ["reclutador", "director"] as const;
const MEMBER_LABEL = { reclutador: "Reclutador", director: "Director" } as const;

export const memberSchema = z.object({
  role: z.enum(MEMBER_ROLES),
  name: z.string().trim().min(3, "Escribe el nombre completo").max(120),
  email: z.string().trim().toLowerCase().pipe(z.email("Correo inválido")),
  // Al editar puede ir vacía: significa "no cambiar la contraseña".
  password: z
    .string()
    .max(100)
    .refine((v) => v === "" || v.length >= 8, "Mínimo 8 caracteres")
    .default(""),
  departmentId: z.coerce.number().int().positive().nullable().optional(),
});

const departmentSchema = z.object({ name: z.string().trim().min(2, "Escribe el nombre del departamento").max(60) });

teamRouter.get("/team", async (_req, res) => {
  const [recruiters, directors, depts] = await Promise.all([getRecruiterStats(), getDirectors(), getDepartments()]);
  res.json({ recruiters, directors, departments: depts });
});

async function resolveMember(body: unknown, id: number | null) {
  const data = parseBody(memberSchema, body);
  if (!id && !data.password) throw badRequest("Revisa los campos marcados.", { password: ["Contraseña requerida"] });

  let departmentId: number | null = null;
  if (data.role === "director") {
    const dept = data.departmentId
      ? await db.query.departments.findFirst({ where: eq(departments.id, data.departmentId), columns: { id: true } })
      : undefined;
    if (!dept) throw badRequest("Elige el departamento del director.", { departmentId: ["Departamento requerido"] });
    departmentId = dept.id;
  }

  const taken = await db.query.users.findFirst({ where: eq(users.email, data.email), columns: { id: true } });
  if (taken && taken.id !== id) throw conflict("Ese correo ya tiene una cuenta.", { email: ["Correo en uso"] });
  return { ...data, departmentId };
}

teamRouter.post("/team", async (req, res) => {
  const { role, name, email, password, departmentId } = await resolveMember(req.body, null);
  await db.insert(users).values({ name, email, role, departmentId, passwordHash: await hashPassword(password) });
  res.status(201).json({ message: `Cuenta creada para ${name}.` });
});

teamRouter.put("/team/:id", async (req, res) => {
  const id = idParam(req);
  const { role, name, email, password, departmentId } = await resolveMember(req.body, id);
  const target = await db.query.users.findFirst({ where: eq(users.id, id), columns: { role: true } });
  if (!target || target.role !== role) throw notFound(`${MEMBER_LABEL[role]} no encontrado.`);

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ name, email, departmentId, ...(password ? { passwordHash: await hashPassword(password) } : {}) })
      .where(eq(users.id, id));
    // Las entrevistas guardan el nombre visible: se actualiza también.
    if (role === "reclutador") await tx.update(interviews).set({ interviewer: name }).where(eq(interviews.interviewerId, id));
  });
  res.json({ message: `${MEMBER_LABEL[role]} actualizado.` });
});

teamRouter.delete("/team/:id", async (req, res) => {
  const id = idParam(req);
  const target = await db.query.users.findFirst({ where: eq(users.id, id), columns: { role: true } });
  if (!target || target.role === "jefe_area") throw notFound("Cuenta no encontrada.");
  // Sus candidatos quedan sin asignar; las entrevistas y los PDF conservan el historial.
  await db.transaction(async (tx) => {
    await tx.update(candidates).set({ assignedTo: null }).where(eq(candidates.assignedTo, id));
    await tx.update(interviews).set({ interviewerId: null }).where(eq(interviews.interviewerId, id));
    await tx.update(jobProfiles).set({ uploadedBy: null }).where(eq(jobProfiles.uploadedBy, id));
    await tx.delete(users).where(eq(users.id, id));
  });
  res.json({
    message: target.role === "reclutador" ? "Reclutador eliminado. Sus candidatos quedaron sin asignar." : "Director eliminado.",
  });
});

/* ------------------------ Carpetas de departamento ------------------------ */

async function assertFreeName(name: string, id: number | null) {
  const taken = await db.query.departments.findFirst({ where: sql`lower(${departments.name}) = lower(${name})`, columns: { id: true } });
  if (taken && taken.id !== id) throw conflict("Ya existe una carpeta con ese nombre.", { name: ["Nombre en uso"] });
}

teamRouter.post("/departments", async (req, res) => {
  const { name } = parseBody(departmentSchema, req.body);
  await assertFreeName(name, null);
  await db.insert(departments).values({ name });
  res.status(201).json({ message: `Carpeta «${name}» creada.` });
});

teamRouter.put("/departments/:id", async (req, res) => {
  const id = idParam(req);
  const { name } = parseBody(departmentSchema, req.body);
  await assertFreeName(name, id);
  await db.update(departments).set({ name }).where(eq(departments.id, id));
  res.json({ message: "Carpeta renombrada." });
});

teamRouter.delete("/departments/:id", async (req, res) => {
  const id = idParam(req);
  const hasFiles = await db.query.jobProfiles.findFirst({ where: eq(jobProfiles.departmentId, id), columns: { id: true } });
  if (hasFiles) throw conflict("La carpeta tiene archivos. Elimínalos primero.");
  await db.transaction(async (tx) => {
    await tx.update(users).set({ departmentId: null }).where(eq(users.departmentId, id));
    await tx.delete(departments).where(eq(departments.id, id));
  });
  res.json({ message: "Carpeta eliminada." });
});
