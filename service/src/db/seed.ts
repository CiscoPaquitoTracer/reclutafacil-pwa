/**
 * Datos ficticios para el demo. BORRA candidatos, vacantes y entrevistas y vuelve a sembrar:
 *   npm run db:seed                      (local)
 *   docker exec rf-prod-api node dist/db/seed.js   (en el EC2)
 * Las cuentas se crean si no existen, con la contraseña de SEED_PASSWORD.
 * Las fechas son relativas a hoy para que el demo siempre se vea "vivo".
 */
import { eq } from "drizzle-orm";
import { hashPassword } from "../lib/password.js";
import { db, pool } from "./index.js";
import { candidates, departments, interviews, stageEvents, users, vacancies, type Role, type Stage } from "./schema.js";

const DAY = 86_400_000;
const daysAgo = (d: number, hour = 10) => {
  const t = new Date(Date.now() - d * DAY);
  t.setUTCHours(hour + 6, 0, 0, 0); // hora de CDMX → UTC
  return t;
};
const daysFromNow = (d: number, hour: number, min = 0) => {
  const t = new Date(Date.now() + d * DAY);
  t.setUTCHours(hour + 6, min, 0, 0);
  return t;
};

const ACCOUNTS: { email: string; name: string; role: Role; department?: string }[] = [
  { email: "jefe@reclutafacil.mx", name: "Jefe de Área", role: "jefe_area" },
  { email: "laura@reclutafacil.mx", name: "Laura Méndez", role: "reclutador" },
  { email: "marco@reclutafacil.mx", name: "Marco Salinas", role: "reclutador" },
  { email: "contabilidad@reclutafacil.mx", name: "Rosa Iglesias", role: "director", department: "Contabilidad" },
];

const DEPARTMENTS = ["Contabilidad", "Producción", "Tecnología"];

const VACANCIES = [
  { title: "Auxiliar administrativo", area: "Administración", openings: 2, description: "Control de archivo, captura de datos y apoyo a dirección." },
  { title: "Analista de RH", area: "Capital Humano", openings: 1, description: "Reclutamiento, nómina y clima laboral." },
  { title: "Diseñador gráfico", area: "Marketing", openings: 1, description: "Piezas para redes sociales e impresos." },
  { title: "Contador", area: "Finanzas", openings: 1, description: "Contabilidad general y declaraciones." },
  { title: "Recepcionista", area: "Administración", openings: 1, description: "Atención a visitas y conmutador." },
  { title: "Asistente de marketing", area: "Marketing", openings: 1, description: "Apoyo en campañas y métricas." },
  { title: "Desarrollador web", area: "Tecnología", openings: 1, description: "Mantenimiento del sitio y sistemas internos." },
] as const;

type V = (typeof VACANCIES)[number]["title"];

const PEOPLE: { name: string; vacancy: V; stage: Stage; applied: number; source: string; phone: string }[] = [
  { name: "Ana Torres", vacancy: "Auxiliar administrativo", stage: "recibido", applied: 3, source: "Bolsa de trabajo", phone: "55 1234 5678" },
  { name: "Carlos Mendoza", vacancy: "Analista de RH", stage: "revision", applied: 6, source: "LinkedIn", phone: "55 2345 6789" },
  { name: "Valeria Cruz", vacancy: "Asistente de marketing", stage: "entrevista", applied: 9, source: "Referido", phone: "55 3456 7890" },
  { name: "Luis Pérez", vacancy: "Recepcionista", stage: "recibido", applied: 2, source: "Página web", phone: "55 4567 8901" },
  { name: "María López", vacancy: "Contador", stage: "revision", applied: 5, source: "Bolsa de trabajo", phone: "55 5678 9012" },
  { name: "Diego Castro", vacancy: "Desarrollador web", stage: "entrevista", applied: 10, source: "LinkedIn", phone: "55 6789 0123" },
  { name: "Sofía Ramírez", vacancy: "Auxiliar administrativo", stage: "recibido", applied: 1, source: "Página web", phone: "55 7890 1234" },
  { name: "Jorge Silva", vacancy: "Diseñador gráfico", stage: "revision", applied: 7, source: "Referido", phone: "55 8901 2345" },
  { name: "Lucía Gómez", vacancy: "Diseñador gráfico", stage: "entrevista", applied: 8, source: "LinkedIn", phone: "55 9012 3456" },
  { name: "Fernanda Ruiz", vacancy: "Auxiliar administrativo", stage: "seleccionado", applied: 15, source: "Bolsa de trabajo", phone: "55 0123 4567" },
  { name: "Andrés Vega", vacancy: "Analista de RH", stage: "seleccionado", applied: 13, source: "Referido", phone: "55 1122 3344" },
  { name: "Paola Herrera", vacancy: "Analista de RH", stage: "revision", applied: 4, source: "LinkedIn", phone: "55 2233 4455" },
  { name: "Ricardo Navarro", vacancy: "Contador", stage: "descartado", applied: 12, source: "Página web", phone: "55 3344 5566" },
  { name: "Daniela Ortiz", vacancy: "Recepcionista", stage: "descartado", applied: 11, source: "Bolsa de trabajo", phone: "55 4455 6677" },
];

const ORDER: Stage[] = ["recibido", "revision", "entrevista", "seleccionado"];

const slug = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, ".");

async function upsertCatalogs() {
  for (const name of DEPARTMENTS) {
    const exists = await db.query.departments.findFirst({ where: eq(departments.name, name) });
    if (!exists) await db.insert(departments).values({ name });
  }
  const password = process.env.SEED_PASSWORD ?? "demo1234";
  for (const a of ACCOUNTS) {
    if (await db.query.users.findFirst({ where: eq(users.email, a.email) })) continue;
    const dept = a.department ? await db.query.departments.findFirst({ where: eq(departments.name, a.department) }) : undefined;
    await db.insert(users).values({
      email: a.email,
      name: a.name,
      role: a.role,
      departmentId: dept?.id ?? null,
      passwordHash: await hashPassword(password),
    });
    console.log(`✓ ${a.email} (${a.role})`);
  }
}

async function main() {
  await db.delete(stageEvents);
  await db.delete(interviews);
  await db.delete(candidates);
  await db.delete(vacancies);
  await upsertCatalogs();

  const recruiters = await db.select({ id: users.id, name: users.name }).from(users).where(eq(users.role, "reclutador"));
  const laura = recruiters.find((r) => r.name === "Laura Méndez") ?? recruiters[0];
  const other = recruiters.find((r) => r.id !== laura?.id) ?? laura;
  const pick = (i: number) => (i % 2 ? laura : other);

  const vacancyId = {} as Record<V, number>;
  for (const [i, v] of VACANCIES.entries()) {
    const [row] = await db
      .insert(vacancies)
      .values({ ...v, status: "abierta", createdAt: daysAgo(20 - i) })
      .$returningId();
    vacancyId[v.title] = row.id;
  }

  for (const [i, p] of PEOPLE.entries()) {
    const appliedAt = daysAgo(p.applied, 9 + (i % 6));
    const [c] = await db
      .insert(candidates)
      .values({
        folio: `C-${String(i + 1).padStart(3, "0")}`,
        name: p.name,
        email: `${slug(p.name)}@correo.mx`,
        phone: p.phone,
        vacancyId: vacancyId[p.vacancy],
        stage: p.stage,
        source: p.source,
        notes: p.stage === "descartado" ? "Perfil interesante para futuras vacantes." : null,
        // Los recién recibidos quedan sin reclutador para poder "tomarlos" en el demo.
        assignedTo: p.stage === "recibido" ? null : (pick(i)?.id ?? null),
        appliedAt,
        updatedAt: appliedAt,
      })
      .$returningId();

    // Historial de etapas coherente con la etapa actual
    const path: Stage[] =
      p.stage === "descartado" ? ["recibido", "revision", "entrevista", "descartado"] : ORDER.slice(0, ORDER.indexOf(p.stage) + 1);
    const step = Math.max(1, Math.floor(p.applied / path.length));
    let last = appliedAt;
    for (const [k, stage] of path.entries()) {
      last = k === 0 ? appliedAt : new Date(appliedAt.getTime() + k * step * DAY);
      await db.insert(stageEvents).values({
        candidateId: c.id,
        fromStage: k === 0 ? null : path[k - 1],
        toStage: stage,
        at: last,
        note: k === 0 ? "Registro inicial" : null,
      });
    }
    await db.update(candidates).set({ updatedAt: last }).where(eq(candidates.id, c.id));

    if (p.stage === "entrevista") {
      const slots = [
        [1, 10, 0],
        [1, 11, 30],
        [2, 14, 0],
      ] as const;
      const [d, h, m] = slots[["Valeria Cruz", "Diego Castro", "Lucía Gómez"].indexOf(p.name)] ?? [3, 12, 0];
      await db.insert(interviews).values({
        candidateId: c.id,
        scheduledAt: daysFromNow(d, h, m),
        interviewer: pick(i)?.name ?? "Reclutador",
        interviewerId: pick(i)?.id ?? null,
        mode: i % 3 === 0 ? "videollamada" : "presencial",
        location: i % 3 === 0 ? "Google Meet" : "Sala de juntas 2",
        status: "programada",
      });
    }
    if (p.stage === "seleccionado" || p.stage === "descartado") {
      await db.insert(interviews).values({
        candidateId: c.id,
        scheduledAt: daysAgo(Math.max(1, p.applied - 6), 11),
        interviewer: pick(i)?.name ?? "Reclutador",
        interviewerId: pick(i)?.id ?? null,
        mode: "presencial",
        location: "Sala de juntas 2",
        status: "realizada",
        result:
          p.stage === "seleccionado"
            ? "Cumple con el perfil y muestra buena actitud. Se recomienda continuar."
            : "Experiencia por debajo de lo requerido para este puesto.",
      });
    }
  }

  console.log(`✓ Seed listo: ${VACANCIES.length} vacantes, ${PEOPLE.length} candidatos.`);
}

main()
  .then(() => pool.end())
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
