/** Tipos de las respuestas de la API (las fechas llegan como texto ISO). */
export const STAGES = ["recibido", "revision", "entrevista", "seleccionado", "descartado"] as const;
export type Stage = (typeof STAGES)[number];
export const INTERVIEW_MODES = ["presencial", "videollamada", "telefonica"] as const;
export type InterviewMode = (typeof INTERVIEW_MODES)[number];
export const INTERVIEW_STATUSES = ["programada", "realizada", "cancelada"] as const;
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number];
export const VACANCY_STATUSES = ["abierta", "pausada", "cerrada"] as const;
export type VacancyStatus = (typeof VACANCY_STATUSES)[number];
export type Role = "jefe_area" | "reclutador" | "director";

export type SessionUser = { userId: number; email: string; name: string; role: Role; departmentId: number | null };

export type VacancyOption = { id: number; title: string; status: VacancyStatus };
export type CandidateOption = { id: number; name: string; folio: string; vacancy: string };

export type PipelineCard = {
  id: number;
  folio: string;
  name: string;
  stage: Stage;
  appliedAt: string;
  vacancy: string;
  assignedTo: number | null;
  assignee: string | null;
  nextInterview: string | null;
};

export type InterviewRow = {
  id: number;
  scheduledAt: string;
  interviewer: string;
  interviewerId: number | null;
  mode: InterviewMode;
  location: string | null;
  status: InterviewStatus;
  result: string | null;
  candidateId: number;
  candidate: string;
  folio: string;
  vacancy: string;
};

export type Dashboard = {
  counts: Record<Stage, number>;
  pipeline: PipelineCard[];
  upcoming: InterviewRow[];
  perVacancy: { id: number; title: string; total: number }[];
  vacancies: VacancyOption[];
};

export type CandidateRow = {
  id: number;
  folio: string;
  name: string;
  email: string;
  phone: string | null;
  stage: Stage;
  appliedAt: string;
  vacancy: string;
  assignee: string | null;
};

export type Vacancy = {
  id: number;
  title: string;
  area: string;
  openings: number;
  status: VacancyStatus;
  description: string | null;
};

export type CandidateDetail = {
  id: number;
  folio: string;
  name: string;
  email: string;
  phone: string | null;
  vacancyId: number;
  stage: Stage;
  source: string | null;
  notes: string | null;
  assignedTo: number | null;
  appliedAt: string;
  vacancy: Vacancy;
  assignee: { id: number; name: string } | null;
  interviews: Omit<InterviewRow, "candidateId" | "candidate" | "folio" | "vacancy">[];
  stageEvents: { id: number; fromStage: Stage | null; toStage: Stage; note: string | null; at: string }[];
};

export type VacancyWithStats = Vacancy & { byStage: Record<Stage, number>; total: number };

export type RecruiterStats = { id: number; name: string; email: string; active: number; selected: number; scheduled: number; done: number };

export type Reports = {
  counts: Record<Stage, number>;
  vacancies: VacancyWithStats[];
  bySource: { source: string; n: number }[];
  interviewStatus: { status: InterviewStatus; n: number }[];
  avgDaysToHire: number | null;
  weekly: { week: string; n: number }[];
  recruiters: RecruiterStats[];
  unassigned: number;
};

export type Department = { id: number; name: string };
export type Director = { id: number; name: string; email: string; departmentId: number | null; department: string | null };
export type Team = { recruiters: RecruiterStats[]; directors: Director[]; departments: Department[] };

export type ProfileFile = { id: number; departmentId: number; fileName: string; size: number; createdAt: string };
export type ProfileFolder = Department & { files: ProfileFile[]; directors: string[] };
