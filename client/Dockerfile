# =========================
# Etapa 1: dependencias
# =========================
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# =========================
# Etapa 2: compilación de la PWA
# =========================
FROM deps AS build
# Ruta donde nginx publica el front y ruta de la API (mismo dominio)
ARG BASE_PATH=/front-1/
ARG VITE_API_URL=/api-1
ENV BASE_PATH=$BASE_PATH VITE_API_URL=$VITE_API_URL
COPY . .
RUN npm run lint && npm run build

# =========================
# Etapa 3: servidor estático
# =========================
FROM nginx:alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
# Puerto interno: el proxy inverso del EC2 es quien lo expone por HTTPS
EXPOSE 80
