import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { config } from "../config.js";
import * as schema from "./schema.js";

/**
 * Pool hacia el MySQL compartido del EC2 (contenedor en la red de Docker, sin puerto
 * publicado para la API). Cada conexión trabaja en UTC.
 */
export const pool = mysql.createPool({
  host: config.DB_HOST,
  port: config.DB_PORT,
  user: config.DB_USER,
  password: config.DB_PASSWORD,
  database: config.DB_NAME,
  connectionLimit: 10,
  timezone: "Z",
  // MySQL 8 (caching_sha2_password) sin TLS dentro de la red privada de Docker
  allowPublicKeyRetrieval: true,
});

pool.on("connection", (conn) => {
  conn.query("SET time_zone = '+00:00'");
});

export const db = drizzle(pool, { schema, mode: "default" });
export { schema };

/** Crea la base si no existe (la instancia de MySQL la comparten los 3 proyectos). */
export async function ensureDatabase() {
  const conn = await mysql.createConnection({
    host: config.DB_HOST,
    port: config.DB_PORT,
    user: config.DB_USER,
    password: config.DB_PASSWORD,
    allowPublicKeyRetrieval: true,
  });
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${config.DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`);
  await conn.end();
}
