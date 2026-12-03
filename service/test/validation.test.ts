import { describe, expect, it } from "vitest";
import { fromLocalInput } from "../src/lib/dates.js";
import { candidateSchema } from "../src/routes/candidates.js";
import { interviewSchema } from "../src/routes/interviews.js";
import { memberSchema } from "../src/routes/team.js";
import { vacancySchema } from "../src/routes/vacancies.js";

const candidate = {
  name: "Ana Torres",
  email: "ANA@Correo.mx ",
  phone: "55 1234 5678",
  vacancyId: "3",
  source: "",
  notes: "",
  appliedAt: "2026-11-20",
};

describe("candidatos", () => {
  it("normaliza el correo y convierte vacíos en null", () => {
    const data = candidateSchema.parse(candidate);
    expect(data.email).toBe("ana@correo.mx");
    expect(data.vacancyId).toBe(3);
    expect(data.source).toBeNull();
  });

  it("rechaza correo, teléfono y fecha inválidos", () => {
    const r = candidateSchema.safeParse({ ...candidate, email: "x", phone: "abc", appliedAt: "ayer" });
    expect(r.success).toBe(false);
    const fields = r.error!.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["email", "phone", "appliedAt"]));
  });
});

describe("vacantes", () => {
  it("limita las plazas y el estado", () => {
    expect(vacancySchema.safeParse({ title: "Contador", area: "Finanzas", openings: 0, status: "abierta" }).success).toBe(false);
    expect(vacancySchema.safeParse({ title: "Contador", area: "Finanzas", openings: 2, status: "borrada" }).success).toBe(false);
    expect(vacancySchema.safeParse({ title: "Contador", area: "Finanzas", openings: 2, status: "abierta" }).success).toBe(true);
  });
});

describe("entrevistas", () => {
  it("exige fecha y hora", () => {
    expect(interviewSchema.safeParse({ candidateId: 1, scheduledAt: "2026-12-01", mode: "presencial" }).success).toBe(false);
    expect(interviewSchema.safeParse({ candidateId: 1, scheduledAt: "2026-12-01T10:00", mode: "presencial" }).success).toBe(true);
  });
});

describe("equipo", () => {
  it("no permite crear jefes de área desde la API", () => {
    expect(memberSchema.safeParse({ role: "jefe_area", name: "Alguien", email: "a@b.mx", password: "12345678" }).success).toBe(false);
  });

  it("la contraseña puede ir vacía (al editar) o con al menos 8 caracteres", () => {
    const base = { role: "reclutador", name: "Laura", email: "l@b.mx" };
    expect(memberSchema.safeParse({ ...base, password: "" }).success).toBe(true);
    expect(memberSchema.safeParse({ ...base, password: "corta" }).success).toBe(false);
  });
});

describe("fechas", () => {
  it("interpreta la hora local de CDMX y la guarda en UTC", () => {
    expect(fromLocalInput("2026-12-01T10:00").toISOString()).toBe("2026-12-01T16:00:00.000Z");
    expect(fromLocalInput("2026-12-01").toISOString()).toBe("2026-12-01T18:00:00.000Z");
  });
});
