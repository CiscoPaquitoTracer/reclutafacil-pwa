import type { ErrorRequestHandler, Request } from "express";
import multer from "multer";
import { z } from "zod";

/** Error con código HTTP y, opcionalmente, errores por campo para el formulario. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: Record<string, string[] | undefined>,
  ) {
    super(message);
  }
}

export const badRequest = (message: string, errors?: Record<string, string[] | undefined>) => new HttpError(400, message, errors);
export const forbidden = (message = "No tienes permiso para esta acción.") => new HttpError(403, message);
export const notFound = (message = "No encontrado.") => new HttpError(404, message);
export const conflict = (message: string, errors?: Record<string, string[] | undefined>) => new HttpError(409, message, errors);

/** Valida el cuerpo de la petición; si falla, responde 400 con los errores por campo. */
export function parseBody<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) throw badRequest("Revisa los campos marcados.", z.flattenError(parsed.error).fieldErrors as Record<string, string[]>);
  return parsed.data;
}

/** Id numérico de la ruta (/recurso/:id). */
export function idParam(req: Request, name = "id") {
  const id = Number(req.params[name]);
  if (!Number.isInteger(id) || id <= 0) throw badRequest("Identificador inválido.");
  return id;
}

/** Texto opcional: vacío se guarda como null. */
export const optionalText = (max = 2000) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message, errors: err.errors });
    return;
  }
  if (err instanceof multer.MulterError) {
    res.status(400).json({ message: err.code === "LIMIT_FILE_SIZE" ? "Máximo 4 MB por archivo." : "No se pudo recibir el archivo." });
    return;
  }
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ message: "JSON inválido." });
    return;
  }
  console.error(err);
  res.status(500).json({ message: "Error interno del servidor." });
};
