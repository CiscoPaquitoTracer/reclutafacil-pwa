import { and, asc, count, desc, eq, gte, like, ne, or, sql } from "drizzle-orm";
import { db } from "./db/index.js";
import { candidates, departments, interviews, jobProfiles, stageEvents, STAGES, users, vacancies, type Stage } from "./db/schema.js";

/** Nombre del reclutador asignado al candidato (subconsulta para no duplicar joins). */
const assigneeName = sql<string | null>`(select u.name from users u where u.id = ${candidates.assignedTo})`;
/** "Hace una hora" en UTC: las entrevistas de la última hora siguen contando como próximas. */
const oneHourAgo = sql`(utc_timestamp() - interval 1 hour)`;

export async function getVacancyOptions() {
  return db
    .select({ id: vacancies.id, title: vacancies.title, status: vacancies.status })
    .from(vacancies)
    .orderBy(asc(vacancies.title));
}

export async function getCandidateOptions() {
  return db
    .select({ id: candidates.id, name: candidates.name, folio: candidates.folio, vacancy: vacancies.title })
    .from(candidates)
    .innerJoin(vacancies, eq(candidates.vacancyId, vacancies.id))
    .where(ne(candidates.stage, "descartado"))
    .orderBy(asc(candidates.name));
}

export async function getStageCounts() {
  const rows = await db.select({ stage: candidates.stage, n: count() }).from(candidates).groupBy(candidates.stage);
  const counts = Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<Stage, number>;
  for (const r of rows) counts[r.stage] = r.n;
  return counts;
}

export async function getPipeline() {
  return db
    .select({
      id: candidates.id,
      folio: candidates.folio,
      name: candidates.name,
      stage: candidates.stage,
      appliedAt: candidates.appliedAt,
      vacancy: vacancies.title,
      assignedTo: candidates.assignedTo,
      assignee: assigneeName,
      nextInterview: sql<Date | null>`(
        select min(i.scheduled_at) from interviews i
        where i.candidate_id = ${candidates.id}
          and i.status = 'programada'
          and i.scheduled_at >= ${oneHourAgo}
      )`.mapWith(interviews.scheduledAt),
    })
    .from(candidates)
    .innerJoin(vacancies, eq(candidates.vacancyId, vacancies.id))
    .where(ne(candidates.stage, "descartado"))
    .orderBy(desc(candidates.updatedAt));
}

const interviewColumns = {
  id: interviews.id,
  scheduledAt: interviews.scheduledAt,
  interviewer: interviews.interviewer,
  interviewerId: interviews.interviewerId,
  mode: interviews.mode,
  location: interviews.location,
  status: interviews.status,
  result: interviews.result,
  candidateId: candidates.id,
  candidate: candidates.name,
  folio: candidates.folio,
  vacancy: vacancies.title,
};

export async function getUpcomingInterviews(limit = 100) {
  return db
    .select(interviewColumns)
    .from(interviews)
    .innerJoin(candidates, eq(interviews.candidateId, candidates.id))
    .innerJoin(vacancies, eq(candidates.vacancyId, vacancies.id))
    .where(and(eq(interviews.status, "programada"), gte(interviews.scheduledAt, sql`${oneHourAgo}`)))
    .orderBy(asc(interviews.scheduledAt))
    .limit(limit);
}

export async function getPastInterviews() {
  return db
    .select(interviewColumns)
    .from(interviews)
    .innerJoin(candidates, eq(interviews.candidateId, candidates.id))
    .innerJoin(vacancies, eq(candidates.vacancyId, vacancies.id))
    .where(or(ne(interviews.status, "programada"), sql`${interviews.scheduledAt} < ${oneHourAgo}`))
    .orderBy(desc(interviews.scheduledAt));
}

export async function getCandidatesPerVacancy() {
  return db
    .select({ id: vacancies.id, title: vacancies.title, total: count(candidates.id) })
    .from(vacancies)
    .leftJoin(candidates, and(eq(candidates.vacancyId, vacancies.id), ne(candidates.stage, "descartado")))
    .groupBy(vacancies.id, vacancies.title)
    .orderBy(desc(count(candidates.id)), asc(vacancies.title));
}

export async function listCandidates(filters: { q?: string; vacancyId?: number; stage?: Stage }) {
  const conds = [];
  if (filters.q?.trim()) {
    const term = `%${filters.q.trim()}%`;
    conds.push(
      or(like(candidates.name, term), like(candidates.folio, term), like(candidates.email, term), like(vacancies.title, term)),
    );
  }
  if (filters.vacancyId) conds.push(eq(candidates.vacancyId, filters.vacancyId));
  if (filters.stage) conds.push(eq(candidates.stage, filters.stage));

  return db
    .select({
      id: candidates.id,
      folio: candidates.folio,
      name: candidates.name,
      email: candidates.email,
      phone: candidates.phone,
      stage: candidates.stage,
      appliedAt: candidates.appliedAt,
      vacancy: vacancies.title,
      assignee: assigneeName,
    })
    .from(candidates)
    .innerJoin(vacancies, eq(candidates.vacancyId, vacancies.id))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(asc(candidates.folio));
}

export async function getCandidate(id: number) {
  return db.query.candidates.findFirst({
    where: eq(candidates.id, id),
    with: {
      vacancy: true,
      assignee: { columns: { id: true, name: true } },
      interviews: { orderBy: desc(interviews.scheduledAt) },
      stageEvents: { orderBy: [desc(stageEvents.at), desc(stageEvents.id)] },
    },
  });
}

export async function listVacancies() {
  const rows = await db
    .select({
      id: vacancies.id,
      title: vacancies.title,
      area: vacancies.area,
      openings: vacancies.openings,
      status: vacancies.status,
      description: vacancies.description,
      stage: candidates.stage,
      n: count(candidates.id),
    })
    .from(vacancies)
    .leftJoin(candidates, eq(candidates.vacancyId, vacancies.id))
    .groupBy(vacancies.id, candidates.stage)
    .orderBy(asc(vacancies.title));

  type Row = Omit<(typeof rows)[number], "stage" | "n"> & { byStage: Record<Stage, number>; total: number };
  const map = new Map<number, Row>();
  for (const { stage, n, ...v } of rows) {
    const entry =
      map.get(v.id) ?? { ...v, total: 0, byStage: Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<Stage, number> };
    if (stage) {
      entry.byStage[stage] += n;
      entry.total += n;
    }
    map.set(v.id, entry);
  }
  return [...map.values()];
}

/** Lunes de la semana de postulación, en hora de CDMX (UTC-6). */
const weekOf = sql<string>`date_format(
  date_sub(date(convert_tz(${candidates.appliedAt}, '+00:00', '-06:00')),
           interval weekday(convert_tz(${candidates.appliedAt}, '+00:00', '-06:00')) day),
  '%Y-%m-%d')`;

export async function getReports() {
  const [bySource, interviewStatus, hires, weekly] = await Promise.all([
    db
      .select({ source: sql<string>`coalesce(${candidates.source}, 'Sin especificar')`.as("source"), n: count() })
      .from(candidates)
      .groupBy(sql`source`)
      .orderBy(desc(count())),
    db.select({ status: interviews.status, n: count() }).from(interviews).groupBy(interviews.status),
    // Días desde la postulación hasta llegar a "seleccionado"
    db
      .select({ days: sql<number>`timestampdiff(second, ${candidates.appliedAt}, ${stageEvents.at}) / 86400`.mapWith(Number) })
      .from(stageEvents)
      .innerJoin(candidates, eq(stageEvents.candidateId, candidates.id))
      .where(eq(stageEvents.toStage, "seleccionado")),
    db
      .select({ week: weekOf.as("week"), n: count() })
      .from(candidates)
      .groupBy(sql`week`)
      .orderBy(sql`week`),
  ]);

  const avgDaysToHire = hires.length ? hires.reduce((a, h) => a + h.days, 0) / hires.length : null;
  return { bySource, interviewStatus, avgDaysToHire, weekly };
}

/** Carga de trabajo por reclutador: solo la consulta el jefe de área. */
export async function getRecruiterStats() {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      active: sql<number>`(select count(*) from candidates c where c.assigned_to = ${users.id} and c.stage not in ('seleccionado', 'descartado'))`.mapWith(Number),
      selected: sql<number>`(select count(*) from candidates c where c.assigned_to = ${users.id} and c.stage = 'seleccionado')`.mapWith(Number),
      scheduled: sql<number>`(select count(*) from interviews i where i.interviewer_id = ${users.id} and i.status = 'programada' and i.scheduled_at >= ${oneHourAgo})`.mapWith(Number),
      done: sql<number>`(select count(*) from interviews i where i.interviewer_id = ${users.id} and i.status = 'realizada')`.mapWith(Number),
    })
    .from(users)
    .where(eq(users.role, "reclutador"))
    .orderBy(asc(users.name));
}

export async function countUnassigned() {
  const [row] = await db
    .select({ n: count() })
    .from(candidates)
    .where(and(sql`${candidates.assignedTo} is null`, ne(candidates.stage, "descartado"), ne(candidates.stage, "seleccionado")));
  return row?.n ?? 0;
}

/** Una carpeta por departamento, con sus PDF (sin el contenido binario) y sus directores. */
export async function getProfileFolders() {
  const [depts, files, directors] = await Promise.all([
    db.select({ id: departments.id, name: departments.name }).from(departments).orderBy(asc(departments.name)),
    db
      .select({
        id: jobProfiles.id,
        departmentId: jobProfiles.departmentId,
        fileName: jobProfiles.fileName,
        size: jobProfiles.size,
        createdAt: jobProfiles.createdAt,
      })
      .from(jobProfiles)
      .orderBy(desc(jobProfiles.createdAt)),
    db
      .select({ name: users.name, departmentId: users.departmentId })
      .from(users)
      .where(eq(users.role, "director"))
      .orderBy(asc(users.name)),
  ]);
  return depts.map((d) => ({
    ...d,
    files: files.filter((f) => f.departmentId === d.id),
    directors: directors.filter((u) => u.departmentId === d.id).map((u) => u.name),
  }));
}

export async function getDepartments() {
  return db.select({ id: departments.id, name: departments.name }).from(departments).orderBy(asc(departments.name));
}

export async function getDirectors() {
  return db
    .select({ id: users.id, name: users.name, email: users.email, departmentId: users.departmentId, department: departments.name })
    .from(users)
    .leftJoin(departments, eq(users.departmentId, departments.id))
    .where(eq(users.role, "director"))
    .orderBy(asc(users.name));
}
