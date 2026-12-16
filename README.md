# EssenceMvp

Herramienta para evaluar la salud de un proyecto de software con el estándar OMG Essence (kernel v1.2). Cada proyecto tiene las 7 alphas fijas; el usuario responde checklists por estado y el sistema calcula el estado de cada alpha, un puntaje de salud, un semáforo (verde, amarillo, rojo), snapshots históricos y un radar de avance.

## Stack

| Capa | Tecnología |
|---|---|
| API | ASP.NET Core (.NET 10), controllers REST, FluentValidation |
| Datos | PostgreSQL 17, EF Core 10, Npgsql |
| Autenticación | Token de sesión opaco (`Authorization: Bearer`), guardado como hash en `user_session`, 8 h |
| Frontend | React 19, Vite, TypeScript, MUI, TanStack Query, Zustand, React Router |
| Pruebas | xUnit (integración), Vitest, Playwright |

## Estructura

```
src/
  EssenceMvp.Domain/          # entidades (sin dependencias)
  EssenceMvp.Application/     # servicios, DTOs, validadores, interfaces de repositorio
  EssenceMvp.Infrastructure/  # EF Core, DbContext, repositorios
  EssenceMvp.Mvc/             # API: controllers, auth, filtros, manejo de errores, Program.cs
frontend/src/
  app/                        # router, layouts, tema, providers
  features/                   # auth, evaluation, projects, snapshots (componentes, hooks, servicios)
  shared/  stores/            # cliente HTTP, utilidades, estado global
tests/
  EssenceMvp.Tests.Integration/   # API real en memoria o contra Postgres
  EssenceMvp.Tests.E2E/           # proyecto .NET heredado, ver nota en Pruebas
db/essence_mvp_schema.sql     # schema + datos semilla (fuente de verdad)
docs/                         # arquitectura y guías; índice en docs/README.md
odd/tasks/                    # specs, tareas y bitácora por feature
```

Detalle de las capas: [docs/architecture/ARQUITECTURA_GENERAL.md](docs/architecture/ARQUITECTURA_GENERAL.md).

## API

Todas las rutas, salvo `register` y `login`, exigen sesión. Un proyecto ajeno responde 404. `register` y `login` admiten 10 intentos por minuto por IP (429 al pasarse; `RateLimiting:AuthPermitPerMinute` lo cambia).

| Método y ruta | Qué hace |
|---|---|
| `POST /auth/register`, `POST /auth/login` | Crear cuenta e iniciar sesión (devuelven el token) |
| `POST /auth/logout`, `GET /auth/me` | Cerrar la sesión en el servidor; usuario actual |
| `GET /projects`, `POST /projects` | Listar y crear proyectos propios |
| `GET /projects/{id}`, `DELETE /projects/{id}` | Detalle (alphas, estados, salud) y borrado |
| `POST /evaluation/alpha` | Guardar respuestas de checklist de una alpha y recalcular su estado |
| `GET /evaluation/health/{projectId}` | Salud del proyecto |
| `GET/POST /projects/{id}/snapshots`, `DELETE .../{snapshotId}` | Historial de snapshots de salud |

## Base de datos

- Las tablas y los datos semilla (7 alphas, sus estados y checklists) salen de `db/essence_mvp_schema.sql`.
- Tablas: `alpha`, `alpha_state`, `state_checklist`, `app_user`, `user_session`, `project`, `project_alpha_status`, `checklist_response`, `health_report` (los snapshots, con `alpha_details` en JSONB).
- El enum de PostgreSQL `health_status` solo acepta `green`, `yellow`, `red`; se mapea en EF con `MapEnum` y `HasPostgresEnum`.
- El schema solo se carga cuando el volumen de Postgres está vacío. Para recargarlo: `podman-compose down -v`.

## Levantar el proyecto

La opción recomendada es el entorno aislado con Podman (.NET, Node y Postgres ya configurados): [docs/guides/entorno-devcontainer.md](docs/guides/entorno-devcontainer.md).

Resumen, dentro del contenedor:

```bash
dotnet run --project src/EssenceMvp.Mvc          # API en http://localhost:5070
cd frontend && pnpm install && pnpm dev --host   # web en http://localhost:5173
```

Sin contenedor hacen falta .NET 10, Node 22, pnpm y un Postgres 17 con `db/essence_mvp_schema.sql` cargado; la cadena de conexión se cambia con la variable `ConnectionStrings__DefaultConnection`. Vite reenvía `/api/*` a la API (`API_PROXY_TARGET`, por defecto `http://localhost:5070`).

## Pruebas

```bash
dotnet test tests/EssenceMvp.Tests.Integration   # API con base en memoria
cd frontend && pnpm test                         # Vitest
cd frontend && pnpm test:e2e                     # Playwright, levanta Vite
```

- Las pruebas marcadas `[PostgresFact]` se omiten solas. Para correrlas, define `ESSENCE_TEST_PG` con la cadena de una base **descartable** cuyo nombre contenga `test`, creada con `db/essence_mvp_schema.sql`: escriben usuarios, proyectos y snapshots.
- La base en memoria no hace cumplir claves foráneas, UNIQUE ni el enum `health_status`; esas reglas solo se comprueban con las pruebas de Postgres.
- `tests/EssenceMvp.Tests.E2E` es un proyecto de la época de las vistas Razor y ya no corresponde a la app; los E2E vigentes están en `frontend/e2e`.

## Flujo de trabajo

- Ramas: `main` más ramas cortas `feat/*`, `fix/*`, `docs/*`, `chore/*`.
- Commits en [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`, `build:`.
- Cada feature con alcance propio tiene su `odd/tasks/<feature>.md`: specs numeradas, tareas con su evidencia de pruebas y una bitácora.
