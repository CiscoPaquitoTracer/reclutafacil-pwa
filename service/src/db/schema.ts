import { relations } from "drizzle-orm";
import { customType, datetime, index, int, mysqlEnum, mysqlTable, text, varchar } from "drizzle-orm/mysql-core";

export const STAGES = ["recibido", "revision", "entrevista", "seleccionado", "descartado"] as const;
export type Stage = (typeof STAGES)[number];

export const INTERVIEW_MODES = ["presencial", "videollamada", "telefonica"] as const;
export const INTERVIEW_STATUSES = ["programada", "realizada", "cancelada"] as const;
export const VACANCY_STATUSES = ["abierta", "pausada", "cerrada"] as const;
/** jefe_area es el SuperAdmin: administra los catálogos (equipo, departamentos y vacantes). */
export const ROLES = ["jefe_area", "reclutador", "director"] as const;
export type Role = (typeof ROLES)[number];

/** Los PDF de perfiles de puesto se guardan en la propia base (hasta 4 MB por envío). */
const longblob = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "longblob" });

/** Todas las fechas se guardan en UTC; el cliente las muestra en la zona de CDMX. */
const createdAt = () =>
  datetime("created_at", { mode: "date" })
    .notNull()
    .$defaultFn(() => new Date());

export const departments = mysqlTable("departments", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 60 }).notNull().unique(),
  createdAt: createdAt(),
});

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 160 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  role: mysqlEnum("role", ROLES).notNull().default("reclutador"),
  /** Solo para directores: el departamento cuya carpeta administran. */
  departmentId: int("department_id").references(() => departments.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const vacancies = mysqlTable("vacancies", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 120 }).notNull(),
  area: varchar("area", { length: 80 }).notNull(),
  openings: int("openings").notNull().default(1),
  status: mysqlEnum("status", VACANCY_STATUSES).notNull().default("abierta"),
  description: text("description"),
  createdAt: createdAt(),
});

export const candidates = mysqlTable(
  "candidates",
  {
    id: int("id").autoincrement().primaryKey(),
    folio: varchar("folio", { length: 12 }).notNull().unique(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 160 }).notNull().unique(),
    phone: varchar("phone", { length: 30 }),
    vacancyId: int("vacancy_id")
      .notNull()
      .references(() => vacancies.id, { onDelete: "restrict" }),
    stage: mysqlEnum("stage", STAGES).notNull().default("recibido"),
    source: varchar("source", { length: 60 }),
    notes: text("notes"),
    /** Reclutador que tomó al candidato y le da seguimiento. */
    assignedTo: int("assigned_to").references(() => users.id, { onDelete: "set null" }),
    appliedAt: datetime("applied_at", { mode: "date" }).notNull(),
    updatedAt: datetime("updated_at", { mode: "date" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("candidates_vacancy_idx").on(t.vacancyId),
    index("candidates_stage_idx").on(t.stage),
    index("candidates_assigned_idx").on(t.assignedTo),
  ],
);

export const interviews = mysqlTable(
  "interviews",
  {
    id: int("id").autoincrement().primaryKey(),
    candidateId: int("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "cascade" }),
    scheduledAt: datetime("scheduled_at", { mode: "date" }).notNull(),
    /** Nombre visible del entrevistador (se conserva aunque se borre el usuario). */
    interviewer: varchar("interviewer", { length: 120 }).notNull(),
    interviewerId: int("interviewer_id").references(() => users.id, { onDelete: "set null" }),
    mode: mysqlEnum("mode", INTERVIEW_MODES).notNull().default("presencial"),
    location: varchar("location", { length: 200 }),
    status: mysqlEnum("status", INTERVIEW_STATUSES).notNull().default("programada"),
    result: text("result"),
    createdAt: createdAt(),
  },
  (t) => [index("interviews_scheduled_idx").on(t.scheduledAt), index("interviews_interviewer_idx").on(t.interviewerId)],
);

/** Bitácora de cambios de etapa: permite el seguimiento y los indicadores de tiempo. */
export const stageEvents = mysqlTable(
  "stage_events",
  {
    id: int("id").autoincrement().primaryKey(),
    candidateId: int("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "cascade" }),
    fromStage: mysqlEnum("from_stage", STAGES),
    toStage: mysqlEnum("to_stage", STAGES).notNull(),
    note: varchar("note", { length: 255 }),
    at: datetime("at", { mode: "date" }).notNull(),
  },
  (t) => [index("stage_events_candidate_idx").on(t.candidateId)],
);

export const jobProfiles = mysqlTable(
  "job_profiles",
  {
    id: int("id").autoincrement().primaryKey(),
    departmentId: int("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "cascade" }),
    fileName: varchar("file_name", { length: 160 }).notNull(),
    size: int("size").notNull(),
    data: longblob("data").notNull(),
    uploadedBy: int("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("job_profiles_department_idx").on(t.departmentId)],
);

export const usersRelations = relations(users, ({ one, many }) => ({
  assigned: many(candidates),
  department: one(departments, { fields: [users.departmentId], references: [departments.id] }),
}));

export const vacanciesRelations = relations(vacancies, ({ many }) => ({
  candidates: many(candidates),
}));

export const departmentsRelations = relations(departments, ({ many }) => ({
  profiles: many(jobProfiles),
  directors: many(users),
}));

export const jobProfilesRelations = relations(jobProfiles, ({ one }) => ({
  department: one(departments, { fields: [jobProfiles.departmentId], references: [departments.id] }),
}));

export const candidatesRelations = relations(candidates, ({ one, many }) => ({
  vacancy: one(vacancies, { fields: [candidates.vacancyId], references: [vacancies.id] }),
  assignee: one(users, { fields: [candidates.assignedTo], references: [users.id] }),
  interviews: many(interviews),
  stageEvents: many(stageEvents),
}));

export const interviewsRelations = relations(interviews, ({ one }) => ({
  candidate: one(candidates, { fields: [interviews.candidateId], references: [candidates.id] }),
}));

export const stageEventsRelations = relations(stageEvents, ({ one }) => ({
  candidate: one(candidates, { fields: [stageEvents.candidateId], references: [candidates.id] }),
}));
