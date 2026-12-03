# ReclutaFácil

> Organiza, conecta y contrata mejor.

Sistema de seguimiento de candidatos (ATS) para el área de Capital Humano: registro por folio único, tablero por etapas con arrastrar y soltar, agenda de entrevistas, bitácora de cada movimiento, perfiles de puesto en PDF por departamento e indicadores. El frontend es una **PWA**: se instala en el teléfono o la computadora y avisa cuando está fuera de línea.

| Carpeta | Qué es | Tecnología |
|---|---|---|
| `client/` | Frontend PWA | React 19, Vite, Tailwind 4, TanStack Query, vite-plugin-pwa (Workbox) |
| `service/` | API REST | Node 22, Express 5, Drizzle ORM, Zod, JWT (jose) |
| `infra/` | Proxy inverso, certificados y MySQL **compartidos** por los 3 proyectos del EC2 | nginx, certbot, MySQL 8 |
| `docker-compose.yml` | Despliegue de este proyecto (API + PWA) | Docker Compose |
| `Jenkinsfile` | Pipeline de pruebas y despliegue | Jenkins |

## Roles

| Rol | Qué hace |
|---|---|
| **Jefe de área (SuperAdmin)** | Administra los catálogos: cuentas del equipo (reclutadores y directores), departamentos y vacantes. Ve indicadores y reportes. Consulta candidatos y entrevistas sin modificarlos. |
| **Reclutador** | Registra candidatos, los toma, los mueve de etapa, programa entrevistas y registra resultados. También administra vacantes. |
| **Director de departamento** | Sube y elimina los perfiles de puesto (PDF) de su departamento. |

El SuperAdmin inicial se crea automáticamente la primera vez que arranca la API (variables `ADMIN_*`).

## Seguridad

- Inicio de sesión con contraseña cifrada (scrypt + sal) y **token JWT** firmado (HS256) con expiración.
- Cada petición valida el token **y** vuelve a leer la cuenta en la base: si se elimina o cambia de rol, se aplica de inmediato.
- Permisos por rol en cada ruta de la API (`requireRole`) y en el menú y las páginas del cliente.
- Validación de todas las entradas con **Zod** (tipos, longitudes, formatos, catálogos) y errores por campo.
- Límite de 10 intentos de login cada 15 minutos por IP, cabeceras de seguridad con helmet.
- PDFs validados por contenido (`%PDF-`), máximo 4 MB, y cada director solo accede a su departamento.
- Variables de entorno y credenciales fuera del repositorio (Jenkins credentials).

## PWA y modo offline

- Se puede **instalar** (manifest, íconos y service worker generados con vite-plugin-pwa).
- El service worker guarda la aplicación y las **últimas consultas** a la API (estrategia *network first*).
- **Sin conexión**: aparece una barra «Sin conexión» y la pastilla «Fuera de línea»; se muestran los últimos datos consultados y se desactivan los botones que modifican información. Al volver el internet, se avisa y los datos se refrescan.

## Arquitectura en el EC2

```
Internet ──► DuckDNS (tu-equipo.duckdns.org) ──► EC2
                                                 │ 22 SSH · 8080 Jenkins · 80/443 · 3306 MySQL
                                                 ▼
                                   nginx (proxy inverso + certbot, HTTPS)
             ┌───────────────┬────────────────┬────────────────┬──────────────┐
         /front-1/        /api-1/          /front-2/ …      /api-3/
       rf-prod-front    rf-prod-api       (proyecto 2)    (proyecto 3)
                              │
                          MySQL 8 (compartido, una base por proyecto)
```

- Los contenedores del proyecto **no publican puertos en el host**; nginx los alcanza por la red de Docker `proxy-net`.
- Ambientes: `rf-prod-*` en `/front-1/` y `/api-1/`, y `rf-test-*` en `/front-1-test/` y `/api-1-test/`.

## Flujo de ramas y despliegue

```
main (subida inicial, ya no se toca) ──► develop ──PR──► test ──PR──► prod
```

| Rama | Pipeline |
|---|---|
| `develop` | Desarrollo. |
| `test` | Al hacer merge del PR: pruebas de la API, lint y build de la PWA, despliegue de `rf-test`. |
| `prod` | Al hacer merge del PR: pruebas y despliegue de `rf-prod`. |

### Configuración de Jenkins

1. **Credentials** (Manage Jenkins → Credentials):
   - `reclutafacil-env-test` y `reclutafacil-env-prod`: tipo *Secret file*, con el contenido de `.env.example` llenado para cada ambiente (`STACK=rf-test` / `FRONT_PATH=/front-1-test/` / `API_PATH=/api-1-test` / `DB_NAME=reclutafacil_test` para test).
   - Credencial de GitHub (usuario + token) para clonar el repositorio.
2. **Job**: *Multibranch Pipeline* apuntando al repositorio (o dos jobs *Pipeline from SCM*, uno por rama `test` y `prod`), con *Script Path* `Jenkinsfile`.
3. **Webhook** en GitHub: `http://<dominio>:8080/github-webhook/`, evento *push*.

### Primera vez en el EC2

```bash
sudo apt install -y git docker.io docker-compose-v2   # + Jenkins con acceso a docker
git clone <repo> reclutafacil && cd reclutafacil/infra
cp .env.example .env            # dominio, correo, token de DuckDNS y contraseña de MySQL
./duckdns.sh                    # y agrégalo a cron cada 5 minutos
./init-letsencrypt.sh           # certificado SSL inicial; certbot lo renueva solo
```

Después, cada merge a `test` o `prod` despliega con Jenkins.

Para cargar datos de demostración (borra candidatos, vacantes y entrevistas):

```bash
docker exec -e SEED_PASSWORD=demo1234 rf-test-api node dist/db/seed.js
```

## Desarrollo local

Requisitos: Node 22 y Docker.

```bash
# Base de datos
docker run -d --name rf-mysql -e MYSQL_ROOT_PASSWORD=devpass -p 3307:3306 mysql:8.0

# API (http://localhost:3000)
cd service
cp ../.env.example .env         # DB_HOST=127.0.0.1, DB_PORT=3307, DB_PASSWORD=devpass
npm install
npm run dev                     # crea la base, aplica migraciones y el SuperAdmin
npm run db:seed                 # datos de demo (contraseña demo1234)
npm test

# PWA (http://localhost:5173, /api se redirige a la API local)
cd ../client
npm install
npm run dev
```

Cuentas del demo: `jefe@reclutafacil.mx` (la de `ADMIN_PASSWORD`), `laura@reclutafacil.mx`, `marco@reclutafacil.mx` y `contabilidad@reclutafacil.mx` (director), con `demo1234`.

Después de cambiar `service/src/db/schema.ts`: `npm run db:generate` crea la migración en `service/drizzle/`.

## API

| Método | Ruta | Rol |
|---|---|---|
| POST | `/auth/login` | público |
| GET | `/auth/me` | con sesión |
| GET | `/dashboard`, `/options/vacancies` | jefe, reclutador |
| GET | `/candidates?q=&vacante=&etapa=`, `/candidates/:id` | jefe, reclutador |
| POST / PUT / DELETE | `/candidates`, `/candidates/:id` | reclutador |
| PATCH | `/candidates/:id/stage` | reclutador |
| POST | `/candidates/:id/take` | reclutador |
| GET / POST / PUT / DELETE | `/vacancies` | jefe, reclutador |
| GET | `/interviews` | jefe, reclutador |
| POST / PUT / DELETE | `/interviews` | reclutador |
| GET | `/reports` | jefe |
| GET / POST / PUT / DELETE | `/team`, `/departments` | jefe |
| GET | `/profiles`, `/profiles/files/:id` | con sesión (director: solo su departamento) |
| POST | `/profiles/departments/:id/files` | jefe, director de ese departamento |
| DELETE | `/profiles/files/:id` | jefe, director de ese departamento |
| GET | `/health` | público |
