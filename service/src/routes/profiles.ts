import { eq } from "drizzle-orm";
import { Router, type Request } from "express";
import multer from "multer";
import { db } from "../db/index.js";
import { departments, jobProfiles } from "../db/schema.js";
import { badRequest, forbidden, idParam, notFound } from "../lib/http.js";
import type { SessionUser } from "../middleware/auth.js";
import { getProfileFolders } from "../queries.js";

/** Perfiles de puesto en PDF: una carpeta por departamento. */
export const profilesRouter = Router();

const MAX_BYTES = 4 * 1024 * 1024;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES, files: 10 } });

/** El jefe de área administra todas las carpetas; cada director, solo la de su departamento. */
const canManage = (u: SessionUser, departmentId: number) =>
  u.role === "jefe_area" || (u.role === "director" && u.departmentId === departmentId);

/** Reclutadores y jefe de área consultan todas; el director, solo la suya. */
const canRead = (u: SessionUser, departmentId: number) => u.role !== "director" || u.departmentId === departmentId;

profilesRouter.get("/", async (req, res) => {
  const folders = await getProfileFolders();
  const user = req.user!;
  // El director ve su carpeta con archivos y las demás solo como nombre.
  res.json(folders.map((f) => (canRead(user, f.id) ? f : { ...f, files: [] })));
});

profilesRouter.post("/departments/:id/files", upload.array("files", 10), async (req: Request, res) => {
  const departmentId = idParam(req);
  const user = req.user!;
  if (!canManage(user, departmentId)) throw forbidden("Solo puedes subir perfiles a la carpeta de tu departamento.");
  const dept = await db.query.departments.findFirst({ where: eq(departments.id, departmentId), columns: { id: true } });
  if (!dept) throw notFound("La carpeta ya no existe.");

  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (files.length === 0) throw badRequest("Elige al menos un archivo PDF.");
  if (files.reduce((n, f) => n + f.size, 0) > MAX_BYTES) throw badRequest("Máximo 4 MB por envío.");

  const rows = files.map((f) => {
    // Se valida el contenido real, no solo la extensión.
    if (f.buffer.subarray(0, 5).toString("latin1") !== "%PDF-") throw badRequest(`«${f.originalname}» no es un PDF válido.`);
    // multer entrega el nombre en latin1: se recupera el UTF-8 original (acentos).
    const name = Buffer.from(f.originalname, "latin1").toString("utf8");
    const fileName = name.replace(/[\\/\r\n"]/g, "_").slice(0, 150) || "perfil.pdf";
    return { departmentId, fileName, size: f.size, data: f.buffer, uploadedBy: user.userId };
  });
  await db.insert(jobProfiles).values(rows);
  res.status(201).json({ message: files.length === 1 ? "Perfil cargado." : `${files.length} perfiles cargados.` });
});

profilesRouter.get("/files/:id", async (req, res) => {
  const file = await db.query.jobProfiles.findFirst({
    where: eq(jobProfiles.id, idParam(req)),
    columns: { fileName: true, data: true, departmentId: true },
  });
  if (!file) throw notFound("Archivo no encontrado.");
  if (!canRead(req.user!, file.departmentId)) throw forbidden("Ese archivo pertenece a otro departamento.");

  const mode = "descargar" in req.query ? "attachment" : "inline";
  const ascii = file.fileName.replace(/[^\x20-\x7e]/g, "_");
  res.set({
    "Content-Type": "application/pdf",
    "Content-Disposition": `${mode}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
    "Cache-Control": "private, no-store",
  });
  res.send(file.data);
});

profilesRouter.delete("/files/:id", async (req, res) => {
  const file = await db.query.jobProfiles.findFirst({ where: eq(jobProfiles.id, idParam(req)), columns: { id: true, departmentId: true } });
  if (!file) return void res.json({ message: "El archivo ya no existe." });
  if (!canManage(req.user!, file.departmentId)) throw forbidden("Solo puedes eliminar perfiles de tu departamento.");
  await db.delete(jobProfiles).where(eq(jobProfiles.id, file.id));
  res.json({ message: "Archivo eliminado." });
});
