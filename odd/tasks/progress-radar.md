# progress-radar

Objective: show each project's progress as a radar (one axis per alpha), first flat (2D) and then as a 3D stack of the snapshot history.
Branch: `feat/progress-radar` (stacked on `feat/project-snapshots`) · Delivery: ask-on-risk · Runners: `pnpm -C frontend test`, `pnpm -C frontend build`, `pnpm -C frontend lint`

## Specs

- S1: "hay forma de representar el avance de los proyectos en estilo pentagono en tercera dimension es mas que todo para representar esto" — the project detail shows a radar of the 7 alphas' progress (heptagon, 0-100% per axis) with a tooltip per vertex.
- S2: "quedo muy bien podemos hacerlo en 3d" — a 3D view stacks one radar layer per snapshot (oldest at the back) plus the current state in front; the user rotates it by dragging or with the arrow keys and switches between 2D and 3D.
- S3: No new dependency: SVG + CSS 3D transforms.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S1, S3 | inline | done (RED 3 fail → GREEN; vitest 51/51, build OK, lint clean; user checked it visually) | 34e626d |
| T2 | S2, S3 | inline | done (RED 5 fail → GREEN; vitest 56/56, build OK, lint clean; visual check done by the user, see L6) | a05d661, 88451aa, b25360a |

## Log

- L1 (2026-12-07, user, verbatim): "hay forma de representar el avance de los proyectos en estilo pentagono en tercera dimension es mas que todo para representar esto"
- L2: 7 alphas → heptagon, not pentagon. Recommended 2D first; 3D only where the third axis means something (time = snapshots). User: "si".
- L3 (2026-12-07, user, verbatim): "quedo muy bien podemos hacerlo en 3d"
- L4: Decision: CSS 3D transforms on stacked SVG layers instead of three.js (no dependency, ~600 KB saved). Older layers fade (one hue, opacity by age).
- L5: T2 done. `ProgressRadar3D`: stacked SVG layers with CSS `perspective` + `preserve-3d`, `translateZ` per snapshot; drag (pointer capture) or arrow keys rotate (X clamped ±80°). Snapshot alphas matched to axes by `alphaId`. 2D/3D toggle on the detail; the 3D view shares the `useSnapshots` cache, so saving a snapshot updates it. `ProgressRadar` split into `RadarGrid` + `RadarShape` for reuse.
- L6: Visual check of the 3D view done by the user in the running app; follow-up fixes `88451aa` (stacked layers with outlines, wider spacing) and `b25360a` (radar colors follow dark mode). Feature closed.
