import { eq } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { candidates, vacancies, VACANCY_STATUSES } from "../db/schema.js";
import { conflict, idParam, notFound, optionalText, parseBody } from "../lib/http.js";
import { staff } from "../middleware/auth.js";
import { listVacancies } from "../queries.js";

/** Catálogo de vacantes: lo administran el jefe de área (SuperAdmin) y los reclutadores. */
export const vacanciesRouter = Router();
vacanciesRouter.use(staff);

export const vacancySchema = z.object({
  title: z.string().trim().min(3, "Escribe el puesto").max(120),
  area: z.string().trim().min(2, "Escribe el área").max(80),
  openings: z.coerce.number().int().min(1, "Mínimo 1").max(99, "Máximo 99"),
  status: z.enum(VACANCY_STATUSES),
  description: optionalText(),
});

vacanciesRouter.get("/", async (_req, res) => {
  res.json(await listVacancies());
});

vacanciesRouter.post("/", async (req, res) => {
  const data = parseBody(vacancySchema, req.body);
  await db.insert(vacancies).values(data);
  res.status(201).json({ message: "Vacante creada." });
});

vacanciesRouter.put("/:id", async (req, res) => {
  const id = idParam(req);
  const data = parseBody(vacancySchema, req.body);
  const [result] = await db.update(vacancies).set(data).where(eq(vacancies.id, id));
  if (result.affectedRows === 0) throw notFound("La vacante no existe.");
  res.json({ message: "Vacante actualizada." });
});

vacanciesRouter.delete("/:id", async (req, res) => {
  const id = idParam(req);
  const used = await db.query.candidates.findFirst({ where: eq(candidates.vacancyId, id), columns: { id: true } });
  if (used) throw conflict("Tiene candidatos asociados. Mejor márcala como cerrada.");
  await db.delete(vacancies).where(eq(vacancies.id, id));
  res.json({ message: "Vacante eliminada." });
});
