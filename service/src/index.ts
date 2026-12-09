import path from "node:path";
import { count } from "drizzle-orm";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { db, ensureDatabase } from "./db/index.js";
import { users } from "./db/schema.js";
import { hashPassword } from "./lib/password.js";

/** Reintenta mientras el contenedor de MySQL termina de arrancar. */
async function waitForDatabase(attempts = 30) {
  for (let i = 1; ; i++) {
    try {
      await ensureDatabase();
      return;
    } catch (err) {
      if (i >= attempts) throw err;
      console.log(`Esperando a MySQL (${i}/${attempts})…`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

/** Si no hay usuarios, crea la cuenta SuperAdmin (jefe de área) con las variables ADMIN_*. */
async function bootstrapAdmin() {
  const [{ n }] = await db.select({ n: count() }).from(users);
  if (n > 0) return;
  if (!config.ADMIN_PASSWORD) {
    console.warn("La base no tiene usuarios. Define ADMIN_PASSWORD para crear el SuperAdmin.");
    return;
  }
  await db.insert(users).values({
    name: config.ADMIN_NAME,
    email: config.ADMIN_EMAIL.toLowerCase(),
    role: "jefe_area",
    passwordHash: await hashPassword(config.ADMIN_PASSWORD),
  });
  console.log(`SuperAdmin creado: ${config.ADMIN_EMAIL}`);
}

async function main() {
  await waitForDatabase();
  await migrate(db, { migrationsFolder: path.resolve("drizzle") });
  await bootstrapAdmin();
  createApp().listen(config.PORT, () => {
    console.log(`API de ReclutaFácil escuchando en el puerto ${config.PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
