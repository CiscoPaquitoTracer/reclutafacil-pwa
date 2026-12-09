import { Router } from "express";
import { boss, staff } from "../middleware/auth.js";
import {
  countUnassigned,
  getCandidatesPerVacancy,
  getPipeline,
  getRecruiterStats,
  getReports,
  getStageCounts,
  getUpcomingInterviews,
  getVacancyOptions,
  listVacancies,
} from "../queries.js";

export const dashboardRouter = Router();

/** Panel de inicio: el jefe de área ve además los indicadores y candidatos por vacante. */
dashboardRouter.get("/dashboard", staff, async (req, res) => {
  const isBoss = req.user!.role === "jefe_area";
  const [counts, pipeline, upcoming, perVacancy, vacancies] = await Promise.all([
    getStageCounts(),
    getPipeline(),
    getUpcomingInterviews(isBoss ? 5 : 8),
    isBoss ? getCandidatesPerVacancy() : Promise.resolve([]),
    getVacancyOptions(),
  ]);
  res.json({ counts, pipeline, upcoming, perVacancy, vacancies });
});

dashboardRouter.get("/options/vacancies", staff, async (_req, res) => {
  res.json(await getVacancyOptions());
});

/** Estadísticas: exclusivas del jefe de área. */
dashboardRouter.get("/reports", boss, async (_req, res) => {
  const [counts, vacancies, reports, recruiters, unassigned] = await Promise.all([
    getStageCounts(),
    listVacancies(),
    getReports(),
    getRecruiterStats(),
    countUnassigned(),
  ]);
  res.json({ counts, vacancies, ...reports, recruiters, unassigned });
});
