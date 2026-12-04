/** Zona horaria del negocio: todas las fechas se muestran e interpretan en CDMX. */
export const APP_TZ = "America/Mexico_City";

const dateFmt = new Intl.DateTimeFormat("es-MX", { timeZone: APP_TZ, day: "2-digit", month: "2-digit", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("es-MX", { timeZone: APP_TZ, hour: "2-digit", minute: "2-digit", hour12: true });
const longFmt = new Intl.DateTimeFormat("es-MX", { timeZone: APP_TZ, weekday: "long", day: "numeric", month: "long" });
const isoParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

type D = Date | string;
const toDate = (d: D) => (typeof d === "string" ? new Date(d) : d);

export const fmtDate = (d: D) => dateFmt.format(toDate(d));
export const fmtTime = (d: D) => timeFmt.format(toDate(d));
export const fmtDateTime = (d: D) => `${fmtDate(d)} · ${fmtTime(d)}`;
export const fmtLong = (d: D) => longFmt.format(toDate(d));

/** Valor para <input type="datetime-local"> en la zona del negocio. */
export function toLocalInput(d: D) {
  const p = Object.fromEntries(isoParts.formatToParts(toDate(d)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Valor para <input type="date"> en la zona del negocio. */
export const toDateInput = (d: D) => toLocalInput(d).slice(0, 10);

export function relativeDays(from: D, to = new Date()) {
  return Math.max(0, Math.round((to.getTime() - toDate(from).getTime()) / 86_400_000));
}
