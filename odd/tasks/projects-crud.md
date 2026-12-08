# projects-crud

Objective: list, create and delete the user's projects end to end (API + React UI), in small reviewable phases.
Branch: `feat/projects-api` · Delivery: ask-on-risk · Runners: `dotnet test tests/EssenceMvp.Tests.Integration`, `pnpm -C frontend build`
Business docs (source of truth): vault `DOCUMENTACION-ESSENCE/gestion-proyectos/` (REQUERIMIENTO, PLAN, PRUEBAS).

## Specs

- S1: An authenticated user lists only their own projects, newest first.
- S2: An authenticated user creates a project with name (required), description (optional), phase (optional, free text). The project starts with its 7 Essence alphas at state 0.
- S3: An authenticated user deletes one of their own projects.
- S4: Without a session, list/create/delete are rejected (401).
- S5: A foreign project and a missing one both answer 404.
- S6: Invalid data (missing name, name > 200, phase > 100) is rejected with 400 naming the field.
- S7: All of the above is usable from the frontend.
- S9: "ten en cuenta que tambien debemos de probar el frontend" — each UI phase ships automated frontend tests. Frontend has no test runner today; T2 adds one (dependency change: Risk item 5).
- S10: "es raro que loggin me lleve direcatamente ahi, deberiamos de corregir estas partes" — after login and on `/`, the user lands on the projects list; the health demo page leaves the main flow. Redirect delivered early in frontend-design-refresh D2; the list itself stays in T3.
- S8: "si son tareas extensas las dividimos en feature mas pequenos esto con el fin de que podamos ir aprendiendo y probando en cambios mas pequenos"

Test cases P1-P12: vault `gestion-proyectos/PRUEBAS.md`.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S1-S6 | inline | done (RED 12/13 fail → GREEN 13/13; suite 29 pass, 1 pre-existing skip) | this commit |
| T2 | S9 (frontend test setup) | inline | done (LoginForm 2/2 green; mutation check turned 1 red) | 44fa7bb |
| T3 | S1, S7, S9, S10 (list UI + post-login redirect) | inline | done (RED 2/3 fail → GREEN; suite 24/24, build OK, lint exit 0; redirect already delivered in D2) | this commit |
| T4 | S2, S6, S7, S9 (create UI) | inline | done (RED 4 fail → GREEN) | this commit |
| T5 | S3, S7, S9 (delete UI) | inline | done (RED 3 fail → GREEN; suite 31/31, build OK, lint exit 0) | this commit |

Route evidence: each unit < ~250 lines and sequential (each UI phase depends on T1/T2); no writer trigger.

## Log

- L1 (2026-11-26, user, verbatim): "1.  Endpoints HTTP de proyectos., esto que es importante al ser un cambio grande lo mejor es que creemos un feature con sus respectivo plan esplicacion etc, teniendo en cuenta la guia y gentle ia que esta funcionando vamos a armar esto por ahora para que funcione de manera correcta, desde el frontend hasta el backend lo importante aqui es que si son tareas extensas las dividimos en feature mas pequenos esto con el fin de que podamos ir aprendiendo y probando en cambios mas pequenos y no tener codigo tan extenso para poder revisar y hacer pruebas"
- L2: Decision: route `/projects` (matches existing `/projects/{projectId}/snapshots`); response is a DTO mapped by hand (ADR-0003), never the entity; delete answers 204, missing/foreign throws NotFoundException (uniform 404, ADR-0001).
- L3: Plan: stop after each phase so the user can test before the next.
- L4 (2026-11-26, user, verbatim): "ten en cuenta que tambien debemos de probar el frontend" → added S9 and T2 (frontend test setup).
- L5: T1 done. Endpoints GET/POST /projects, DELETE /projects/{id}. Next: T2.
- L6 (2026-12-04, user, verbatim): "si puedes instalarlo, esto es un contenedor y podemos ir probando mas cosas, haz las tareas para ir probando, sino estoy mal en frontend estabamos usando material"
- L7: Verified: UI uses MUI (@mui/material in 7 files), not Tailwind; docs/frontend/FRONTEND_MIGRATION_PLAN.md is outdated on styling.
- L8: T2 done. Vitest 5 + RTL 16 + jsdom + user-event + jest-dom (devDependencies). `pnpm test` / `pnpm test:watch`; `src/test/render.tsx` renders with app providers. Evidence: tests 2/2, mutation check 1 failed, build OK, lint exit 0. Risk: item 5 (new devDependencies, lockfile). Next: T3 interview.
- L9 (2026-12-04): Vite dev proxy committed in 5986f2b (`/api` → backend, `API_PROXY_TARGET`). User reported login landing on the health demo → S10 added to T3. Design work moved to odd/tasks/frontend-design-refresh.md (D1-D3), done before T3.
