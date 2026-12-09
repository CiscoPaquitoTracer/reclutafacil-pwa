import type { Stage } from "./types";

export const PIPELINE: Exclude<Stage, "descartado">[] = ["recibido", "revision", "entrevista", "seleccionado"];

export const STAGE_META: Record<
  Stage,
  { label: string; short: string; description: string; badge: string; column: string; dot: string }
> = {
  recibido: {
    label: "Recibidos",
    short: "Recibido",
    description: "Enviaron su solicitud o currículum.",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-200",
    column: "bg-blue-50/70 border-blue-100 dark:bg-blue-500/5 dark:border-blue-500/20",
    dot: "bg-blue-500",
  },
  revision: {
    label: "En revisión",
    short: "En revisión",
    description: "Se evalúan sus requisitos.",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200",
    column: "bg-amber-50/70 border-amber-100 dark:bg-amber-500/5 dark:border-amber-500/20",
    dot: "bg-amber-500",
  },
  entrevista: {
    label: "Entrevistas",
    short: "Entrevista",
    description: "Con entrevista pendiente o programada.",
    badge: "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200",
    column: "bg-violet-50/70 border-violet-100 dark:bg-violet-500/5 dark:border-violet-500/20",
    dot: "bg-violet-500",
  },
  seleccionado: {
    label: "Seleccionados",
    short: "Seleccionado",
    description: "Elegidos para continuar con la contratación.",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
    column: "bg-emerald-50/70 border-emerald-100 dark:bg-emerald-500/5 dark:border-emerald-500/20",
    dot: "bg-emerald-500",
  },
  descartado: {
    label: "Historial",
    short: "No seleccionado",
    description: "Guardados en el historial para futuras vacantes.",
    badge: "bg-zinc-100 text-zinc-700 dark:bg-zinc-500/20 dark:text-zinc-300",
    column: "bg-zinc-50 border-zinc-200",
    dot: "bg-zinc-400",
  },
};

export const MODE_LABEL = { presencial: "Presencial", videollamada: "Videollamada", telefonica: "Telefónica" } as const;
export const INTERVIEW_STATUS_LABEL = { programada: "Programada", realizada: "Realizada", cancelada: "Cancelada" } as const;
export const VACANCY_STATUS_LABEL = { abierta: "Abierta", pausada: "Pausada", cerrada: "Cerrada" } as const;
