import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

/**
 * BASE_PATH: ruta donde nginx sirve el front (p. ej. /front-1/).
 * VITE_API_URL: ruta de la API en el mismo dominio (p. ej. /api-1).
 * Ambas llegan como build args en el Dockerfile.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const base = env.BASE_PATH || "/";
  const apiUrl = (env.VITE_API_URL || "/api").replace(/\/$/, "");

  return {
    base,
    resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
    server: {
      // En desarrollo, /api apunta a la API local (npm run dev en service/).
      proxy: { "/api": { target: "http://localhost:3000", rewrite: (p) => p.replace(/^\/api/, "") } },
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: "autoUpdate",
        includeAssets: ["logo.svg", "favicon.ico", "apple-touch-icon-180x180.png"],
        manifest: {
          name: "ReclutaFácil",
          short_name: "ReclutaFácil",
          description: "Seguimiento de candidatos para Capital Humano.",
          lang: "es-MX",
          start_url: base,
          scope: base,
          display: "standalone",
          orientation: "any",
          background_color: "#f7f8fb",
          theme_color: "#2b3a8c",
          icons: [
            { src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
            { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
            { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
            { src: "maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
        },
        workbox: {
          globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
          navigateFallback: `${base}index.html`,
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              // Lecturas de la API: red primero y, sin conexión, lo último que se consultó.
              // No se guardan el login ni los PDF.
              urlPattern: new RegExp(`${escapeRegex(apiUrl)}/(?!auth/login|profiles/files/)`),
              method: "GET",
              handler: "NetworkFirst",
              options: {
                cacheName: "api-lecturas",
                networkTimeoutSeconds: 6,
                expiration: { maxEntries: 150, maxAgeSeconds: 7 * 24 * 60 * 60 },
                cacheableResponse: { statuses: [200] },
              },
            },
          ],
        },
      }),
    ],
  };
});
