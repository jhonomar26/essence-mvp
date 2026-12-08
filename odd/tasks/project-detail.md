# project-detail

Objective: restore the per-project Essence view (7 alphas, current state, checklist evaluation) lost when Razor views were removed in `d3bb7ae`, as API + React UI.
Branch: `feat/project-detail` · Delivery: ask-on-risk · Runners: `dotnet test tests/EssenceMvp.Tests.Integration`, `pnpm -C frontend test`, `pnpm -C frontend build`
Reference: old views `Views/Projects/Detail.cshtml` and `_AlphaEvaluationModal.cshtml` at `d3bb7ae^`.

## Specs

- S1: `GET /projects/{projectId}` returns the project (name, description, phase), its overall health (status, score, classification) and its 7 alphas, each with current state, max state, progress and the checklist of every state (criteria with `isAchieved`). Reuses `ProjectDetailComposerService`.
- S2: Without a session the detail is 401; a foreign or missing project is 404 (same rule as the rest of `/projects`).
- S3: From the projects list the user opens a project at `/projects/:id` and sees the 7 alphas with their state and progress, and the project's health.
- S4: From an alpha the user opens a dialog with its checklist grouped by state, marks criteria and saves through the existing `POST /evaluation/alpha`; the page then shows the recalculated state.
- S5: Each UI phase ships automated frontend tests (carried from projects-crud S9).
- Out of scope (later feature): snapshots history UI.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S1, S2 | inline | done (RED 5/5 fail → GREEN; suite 35/35 with ESSENCE_TEST_PG) | 562e53b |
| T2 | S3, S5 | inline | done (RED 4 fail → GREEN; vitest 35/35, build OK, lint exit 0) | fcb9642 |
| T3 | S4, S5 | inline | done (RED 5 fail → GREEN; vitest 40/40, build OK, lint exit 0; live check via Vite proxy) | this commit |

Route evidence: sequential units (T2 needs T1, T3 needs T2), each < ~300 lines; no writer trigger.

## Log

- L1 (2026-12-07, user, verbatim): "no hace falta la parte de las 8 que tiene cada proyecto no hemos olvidado de migrar esto, creo que en el repo original estaba este proceso me puedes ayudar con esto y que podemos hacer"
- L2 (2026-12-07, user, verbatim): "si hagamos el feature para esto" (accepting steps 1-3; snapshots later).
- L3: Finding: Essence has 7 alphas (seeded IDs 1-7), not 8. `d3bb7ae` removed `Detail.cshtml` + `_AlphaEvaluationModal.cshtml` and the MVC action that used `ProjectDetailComposerService`; the service is still registered but no endpoint exposes it.
- L4: Decision: detail response is a hand-mapped DTO (ADR-0003); overall health sent as lowercase string (`green|yellow|red`) mapped per response, not via a global enum converter, so other endpoints keep their shape.
- L5: T1 done. `GET /projects/{id}`. The in-memory test DB has no seeded alphas, so the alpha/checklist cases live in `PostgresProjectDetailTests` (`[PostgresFact]`, needs `ESSENCE_TEST_PG` → disposable DB `essence_mvp_test` built from `db/essence_mvp_schema.sql`). 401/404 cases stay in memory. Next: T2.
- L6: T2 done. Route `/projects/:projectId` (`ProjectDetailPage`), project name in the list links to it. Health labels reuse the old Razor helper (Saludable / En alerta / Crítico); progress bar colors reuse its 33/67 thresholds. MUI 9 `LinearProgress` does not round `aria-valuenow`. Next: T3 (evaluation dialog).
- L7: T3 done. `EvaluateAlphaDialog` in `features/evaluation` (service + hook + dialog); the detail page opens it per alpha, sends every criterion of the alpha (backend recalculates from all of them) and invalidates the detail query on success. Live check: marking all state-1 criteria of Stakeholders → `1/6 Recognized`, progress 16.7. TanStack v5 passes a 2nd arg to `mutationFn`, so the hook wraps the service. Observation (not changed): health score stays 0 with low progress; that is the existing formula, out of scope. Feature complete; next feature: snapshots UI.
