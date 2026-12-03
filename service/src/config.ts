import { z } from "zod";

/**
 * Variables de entorno de la API. En el EC2 llegan desde el archivo .env que Jenkins
 * guarda como credential (nunca viven en el repositorio).
 */
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(3000),

  DB_HOST: z.string().default("localhost"),
  DB_PORT: z.coerce.number().int().default(3306),
  DB_NAME: z.string().default("reclutafacil"),
  DB_USER: z.string().default("root"),
  DB_PASSWORD: z.string().default(""),

  JWT_SECRET: z.string().min(16, "JWT_SECRET debe tener al menos 16 caracteres").default("dev-only-secret-no-usar-en-produccion"),
  JWT_TTL_HOURS: z.coerce.number().int().positive().default(12),

  /** Cuenta SuperAdmin (jefe de área) que se crea si la tabla de usuarios está vacía. */
  ADMIN_EMAIL: z.email().default("jefe@reclutafacil.mx"),
  ADMIN_PASSWORD: z.string().min(8).optional(),
  ADMIN_NAME: z.string().default("Jefe de Área"),

  /** Solo para desarrollo, si el front corre en otro origen. En el EC2 todo va por el mismo dominio. */
  CORS_ORIGIN: z.string().optional(),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Variables de entorno inválidas:", z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const config = parsed.data;

if (config.NODE_ENV === "production" && config.JWT_SECRET.startsWith("dev-only")) {
  console.error("Falta JWT_SECRET en producción");
  process.exit(1);
}
