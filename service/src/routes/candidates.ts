import { eq, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { candidates, STAGES, stageEvents, type Stage } from "../db/schema.js";
import { fromLocalInput, isLocalDate } from "../lib/dates.js";
import { badRequest, conflict, forbidden, idParam, notFound, optionalText, parseBody } from "../lib/http.js";
import { recruiter, staff } from "../middleware/auth.js";
import { getCandidate, listCandidates } from "../queries.js";

export const candidatesRouter = Router();
candidatesRouter.use(staff);

export const candidateSchema = z.object({
  name: z.string().trim().min(3, "Escribe el nombre completo").max(120),
  email: z.string().trim().toLowerCase().pipe(z.email("Correo inválido")),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[\d\s()+-]*$/, "Solo números, espacios y + ( ) -")
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  vacancyId: z.coerce.number().int().positive("Elige una vacante"),
  source: optionalText(60),
  notes: optionalText(),
  appliedAt: z.string().refine(isLocalDate, "Fecha requerida"),
});

const stageSchema = z.object({ stage: z.enum(STAGES), note: optionalText(255) });

async function nextFolio() {
  const [row] = await db
    .select({ max: sql<number | null>`max(cast(substring(${candidates.folio}, 3) as unsigned))`.mapWith(Number) })
    .from(candidates);
  return `C-${String((row?.max ?? 0) + 1).padStart(3, "0")}`;
}

async function emailTaken(email: string, exceptId?: number) {
  const found = await db.query.candidates.findFirst({ where: eq(candidates.email, email), columns: { id: true, folio: true } });
  return found && found.id !== exceptId ? found : null;
}

const isDuplicate = (err: unknown) => (err as { code?: string })?.code === "ER_DUP_ENTRY";

candidatesRouter.get("/", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.slice(0, 100) : undefined;
  const vacancyId = Number(req.query.vacante) || undefined;
  const etapa = req.query.etapa as Stage | undefined;
  const stage = etapa && STAGES.includes(etapa) ? etapa : undefined;
  res.json(await listCandidates({ q, vacancyId, stage }));
});

candidatesRouter.get("/:id", async (req, res) => {
  const c = await getCandidate(idParam(req));
  if (!c) throw notFound("El candidato no existe.");
  res.json(c);
});

candidatesRouter.post("/", recruiter, async (req, res) => {
  const user = req.user!;
  const data = parseBody(candidateSchema, req.body);

  // Regla: folio único y sin registros duplicados (se valida por correo).
  const dup = await emailTaken(data.email);
  if (dup) throw conflict(`Ya existe un registro con ese correo (folio ${dup.folio}).`, { email: ["Correo duplicado"] });

  const now = new Date();
  // Dos altas al mismo tiempo pueden calcular el mismo folio: se reintenta.
  for (let attempt = 0; attempt < 3; attempt++) {
    const folio = await nextFolio();
    try {
      await db.transaction(async (tx) => {
        const [created] = await tx
          .insert(candidates)
          .values({
            ...data,
            folio,
            appliedAt: fromLocalInput(data.appliedAt),
            stage: "recibido",
            updatedAt: now,
            // Quien lo registra lo toma automáticamente.
            assignedTo: user.userId,
          })
          .$returningId();
        await tx.insert(stageEvents).values({ candidateId: created.id, fromStage: null, toStage: "recibido", at: now, note: "Registro inicial" });
      });
      res.status(201).json({ message: `Candidato registrado con folio ${folio}.`, folio });
      return;
    } catch (err) {
      if (!isDuplicate(err)) throw err;
      if (await emailTaken(data.email)) throw conflict("Ya existe un registro con ese correo.", { email: ["Correo duplicado"] });
    }
  }
  throw conflict("No se pudo asignar un folio. Intenta de nuevo.");
});

candidatesRouter.put("/:id", recruiter, async (req, res) => {
  const id = idParam(req);
  const data = parseBody(candidateSchema, req.body);
  const dup = await emailTaken(data.email, id);
  if (dup) throw conflict(`Ese correo pertenece al folio ${dup.folio}.`, { email: ["Correo duplicado"] });

  const [result] = await db
    .update(candidates)
    .set({ ...data, appliedAt: fromLocalInput(data.appliedAt), updatedAt: new Date() })
    .where(eq(candidates.id, id));
  if (result.affectedRows === 0) throw notFound("El candidato no existe.");
  res.json({ message: "Datos actualizados." });
});

/** Cambio de etapa: queda registrado en la bitácora con su fecha. */
candidatesRouter.patch("/:id/stage", recruiter, async (req, res) => {
  const id = idParam(req);
  const { stage, note } = parseBody(stageSchema, req.body);
  const current = await db.query.candidates.findFirst({ where: eq(candidates.id, id), columns: { stage: true } });
  if (!current) throw notFound("El candidato ya no existe.");
  if (current.stage === stage) return void res.json({ message: "Sin cambios." });

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.update(candidates).set({ stage, updatedAt: now }).where(eq(candidates.id, id));
    await tx.insert(stageEvents).values({ candidateId: id, fromStage: current.stage, toStage: stage, at: now, note: note ?? null });
  });
  res.json({ message: "Etapa actualizada." });
});

/** El reclutador toma al candidato: queda asignado a él para seguimiento y entrevistas. */
candidatesRouter.post("/:id/take", recruiter, async (req, res) => {
  const id = idParam(req);
  const user = req.user!;
  const current = await db.query.candidates.findFirst({ where: eq(candidates.id, id), columns: { assignedTo: true } });
  if (!current) throw notFound("El candidato ya no existe.");
  if (current.assignedTo && current.assignedTo !== user.userId) throw forbidden("Este candidato ya lo atiende otro reclutador.");
  await db.update(candidates).set({ assignedTo: user.userId, updatedAt: new Date() }).where(eq(candidates.id, id));
  res.json({ message: "Ahora tienes a este candidato asignado." });
});

candidatesRouter.delete("/:id", recruiter, async (req, res) => {
  const id = idParam(req);
  const [result] = await db.delete(candidates).where(eq(candidates.id, id));
  if (result.affectedRows === 0) throw badRequest("El candidato ya no existe.");
  res.json({ message: "Candidato eliminado." });
});
