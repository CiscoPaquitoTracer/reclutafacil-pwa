/** Zona del negocio: Ciudad de México (sin horario de verano desde 2022). */
const APP_OFFSET = "-06:00";

/** Interpreta "YYYY-MM-DDTHH:mm" o "YYYY-MM-DD" como hora de CDMX y regresa la fecha en UTC. */
export function fromLocalInput(value: string) {
  const v = value.length === 10 ? `${value}T12:00` : value.slice(0, 16);
  const d = new Date(`${v}:00${APP_OFFSET}`);
  if (Number.isNaN(d.getTime())) throw new Error("Fecha inválida");
  return d;
}

export const isLocalDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(fromLocalSafe(v));
export const isLocalDateTime = (v: string) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) && !Number.isNaN(fromLocalSafe(v));

function fromLocalSafe(v: string) {
  try {
    return fromLocalInput(v).getTime();
  } catch {
    return Number.NaN;
  }
}
