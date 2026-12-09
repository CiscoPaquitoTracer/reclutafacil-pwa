# =========================
# Etapa 1: dependencias
# =========================
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# =========================
# Etapa 2: pruebas (Jenkins: docker build --target test)
# =========================
FROM deps AS test
COPY . .
RUN npx tsc --noEmit && npm test

# =========================
# Etapa 3: compilación
# =========================
FROM deps AS build
COPY . .
RUN npm run build && npm prune --omit=dev

# =========================
# Etapa 4: imagen final
# =========================
FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./
# Migraciones: la API las aplica al arrancar
COPY drizzle ./drizzle
USER node
# Puerto interno: no se publica en el host, solo lo alcanza nginx por la red de Docker
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1
CMD ["node", "dist/index.js"]
