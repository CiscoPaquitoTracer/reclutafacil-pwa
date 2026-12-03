import express from "express";
import helmet from "helmet";
import { config } from "./config.js";
import { errorHandler } from "./lib/http.js";
import { authRouter } from "./routes/auth.js";

/**
 * La API vive detrás del proxy inverso (nginx) del EC2, por ejemplo en /api-1/.
 * nginx recorta ese prefijo, así que aquí las rutas empiezan en la raíz.
 */
export function createApp() {
  const app = express();
  app.set("trust proxy", 1); // IP real del cliente (para el límite de intentos de login)
  app.disable("x-powered-by");
  app.use(helmet({ crossOriginResourcePolicy: { policy: "same-site" } }));
  app.use(express.json({ limit: "100kb" }));

  if (config.CORS_ORIGIN) {
    app.use((req, res, next) => {
      res.setHeader("Access-Control-Allow-Origin", config.CORS_ORIGIN!);
      res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE");
      if (req.method === "OPTIONS") return void res.sendStatus(204);
      next();
    });
  }

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/auth", authRouter);

  app.use((_req, res) => {
    res.status(404).json({ message: "Ruta no encontrada." });
  });
  app.use(errorHandler);
  return app;
}
