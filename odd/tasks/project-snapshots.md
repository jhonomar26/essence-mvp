# project-snapshots

Objective: finish migrating the project detail UI from the removed Razor views: health metrics, snapshot history, and drop the scaffold `/health-demo` page.
Branch: `feat/project-snapshots` (stacked on `feat/project-detail`) · Delivery: ask-on-risk · Runners: `pnpm -C frontend test`, `pnpm -C frontend build`, `pnpm -C frontend lint`
Reference: `Views/Projects/Detail.cshtml` and `_SnapshotHistoryPanel.cshtml` at `d3bb7ae^`.

## Specs

- S1: The project detail shows the health metrics the old view had: average progress, dispersion and penalty (dispersion × 0.2, same as `HealthCalculationService`).
- S2: From the project detail the user saves a snapshot (`POST /projects/{id}/snapshots`) and sees the history (`GET`, newest first, last 10): date, health status, score and classification.
- S3: The user deletes a snapshot after confirming (`DELETE /projects/{id}/snapshots/{snapshotId}`).
- S4: The scaffold page `/health-demo` and its unused `features/health` code are removed.
- S5: Each UI change ships automated frontend tests.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S1, S5 | inline | done (RED 1 fail → GREEN; vitest 41/41, build OK) | 8b35a7f |
| T2 | S2, S3, S5 | inline | done (RED 7 fail → GREEN; vitest 48/48, build OK, lint clean; live create/delete/list via Vite proxy) | dd1ad1b |
| T3 | S4 | inline | done (structural: no references left; vitest 48/48, build OK) | this commit |

Route evidence: small sequential frontend units on the same page; no writer trigger.

## Log

- L1 (2026-12-07, user, verbatim): "si arranquemos con todo lo restante" — answering: snapshots, detail health metrics, and removing `/health-demo`.
- L2: Finding: snapshot `globalStatus` is serialized as a number (`HealthStatus` enum order: 0 green, 1 yellow, 2 red; no global string enum converter). Frontend maps it; the API contract is left unchanged.
- L3: T2 done. `features/snapshots` (service, hooks, `SnapshotHistory`) rendered at the bottom of the project detail. Health labels/colors moved to `shared/lib/healthStatus.ts` (used by projects and snapshots).
- L4: T3 done. Removed `/health-demo`, its route/path and `features/health` (only that page used it). Playwright e2e not run: Chromium headless shell missing locally (`pnpm exec playwright install chromium` needed). Feature complete.
