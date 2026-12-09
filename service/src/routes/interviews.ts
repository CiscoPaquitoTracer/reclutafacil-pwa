import { eq } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { candidates, INTERVIEW_MODES, INTERVIEW_STATUSES, interviews, stageEvents } from "../db/schema.js";
import { fromLocalInput, isLocalDateTime } from "../lib/dates.js";
import { forbidden, idParam, notFound, optionalText, parseBody } from "../lib/http.js";
import { recruiter, staff } from "../middleware/auth.js";
import { getCandidateOptions, getPastInterviews, getUpcomingInterviews } from "../queries.js";

export const interviewsRouter = Router();
interviewsRouter.use(staff);

export const interviewSchema = z.object({
  candidateId: z.coerce.number().int().positive("Elige un candidato"),
  scheduledAt: z.string().refine(isLocalDateTime, "Fecha y hora requeridas"),
  mode: z.enum(INTERVIEW_MODES),
  location: optionalText(200),
});

const interviewUpdateSchema = z.object({
  status: z.enum(INTERVIEW_STATUSES),
  result: optionalText(),
});

interviewsRouter.get("/", async (_req, res) => {
  const [upcoming, past, candidateOptions] = await Promise.all([getUpcomingInterviews(), getPastInterviews(), getCandidateOptions()]);
  res.json({ upcoming, past, candidates: candidateOptions });
});

/** Quien programa la entrevista es quien la hace: queda ligada a su cuenta. */
interviewsRouter.post("/", recruiter, async (req, res) => {
  const user = req.user!;
  const { scheduledAt, ...data } = parseBody(interviewSchema, req.body);

  const candidate = await db.query.candidates.findFirst({
    where: eq(candidates.id, data.candidateId),
    columns: { stage: true, assignedTo: true },
  });
  if (!candidate) throw notFound("El candidato no existe.");
  if (candidate.assignedTo && candidate.assignedTo !== user.userId) throw forbidden("Este candidato lo atiende otro reclutador.");

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.insert(interviews).values({
      ...data,
      interviewer: user.name,
      interviewerId: user.userId,
      scheduledAt: fromLocalInput(scheduledAt),
    });
    // Regla: si el candidato aún no tenía responsable, queda asignado a quien lo entrevistará.
    if (!candidate.assignedTo) {
      await tx.update(candidates).set({ assignedTo: user.userId }).where(eq(candidates.id, data.candidateId));
    }
    // Regla: al programar una entrevista, el candidato pasa a "Entrevista" si aún no llegaba.
    if (candidate.stage === "recibido" || candidate.stage === "revision") {
      await tx.update(candidates).set({ stage: "entrevista", updatedAt: now }).where(eq(candidates.id, data.candidateId));
      await tx.insert(stageEvents).values({
        candidateId: data.candidateId,
        fromStage: candidate.stage,
        toStage: "entrevista",
        at: now,
        note: "Entrevista programada",
      });
    }
  });
  res.status(201).json({ message: "Entrevista programada." });
});

interviewsRouter.put("/:id", recruiter, async (req, res) => {
  const id = idParam(req);
  const data = parseBody(interviewUpdateSchema, req.body);
  const [result] = await db.update(interviews).set(data).where(eq(interviews.id, id));
  if (result.affectedRows === 0) throw notFound("La entrevista no existe.");
  res.json({ message: "Entrevista actualizada." });
});

interviewsRouter.delete("/:id", recruiter, async (req, res) => {
  await db.delete(interviews).where(eq(interviews.id, idParam(req)));
  res.json({ message: "Entrevista eliminada." });
});
