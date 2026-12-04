# frontend-design-refresh

Objective: replace the saturated scaffold look with a soft indigo MUI theme, a sidebar app layout and split auth screens, before the projects UI (projects-crud T3-T5) is built on top.
Branch: `feat/projects-api` · Delivery: ask-on-risk · Runners: `pnpm -C frontend test`, `pnpm -C frontend build`, `pnpm -C frontend lint`

## Specs

- S1: "la paleta de colores es horrible, necesitamos cambiar los tonos mas suaves" — soft indigo palette chosen by the user: primary `#5B6BBF` (light `#8F9BD6`, dark `#3E4A8C`), secondary `#7FA8A3`, background `#F6F7FB`, paper `#FFFFFF`, text `#2A2D3E` / `#6E7287`, subtle neutral shadows (no blue tint).
- S2: "a nivel de diseno hay que mejorar varias cosas" — logged-in layout: fixed left sidebar with section navigation + thin top header with the user's name and logout (user chose "Sidebar lateral"). On mobile the sidebar collapses into a drawer.
- S3: Login and register screens: split layout — left panel in soft indigo with the Essence name and a short tagline, right panel with the form; on mobile only the form shows (user chose "Split: panel + form").
- S5: "el fondo tambien se mira muy fuerte, incluso podemos poner algo animado o bueno siguiendo las buenas practicas aqui para que se vea mas moderno" — auth background: soft, slowly animated (CSS transform only), decorative (aria-hidden), disabled under prefers-reduced-motion.
- S6: "tambien nos hace falta un icono de mostrar contrasena" — password fields (login and register) get a show/hide toggle.
- S7: "hay manera por cierto de colocar un modo oscuro" — dark mode. Agreed behavior: follows the OS preference by default, sun/moon toggle in the app header and on the auth screens, the explicit choice is remembered (user: "si seria bueno").
- S4: Each phase ships automated frontend tests for its behavior (projects-crud S9 applies here too).

Assumptions (to confirm at each phase):
- A1: The sidebar lists only sections that exist; "Proyectos" appears when projects-crud T3 lands. No dead links.
- A2: UI copy stays in the existing neutral Spanish ("¿No tienes cuenta?").
- A3: Login redirect is out of scope here; it moves to projects-crud T3 (see that doc).

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| D1 | S1, S4 | inline | done (RED 2/2 on old theme → GREEN) | see L6 |
| D2 | S2, S4 + projects-crud S10 | inline | done (RED 4 → GREEN; logout test pins existing behavior) | see L6 |
| D3 | S3, S5, S6, S4 | inline | done (RED → GREEN; suite 14/14, build OK, lint exit 0) | see L6 |
| D4 | S7, S4 | inline | done (RED 4+import → GREEN; suite 21/21, build OK, lint exit 0) | see L7 |

Route evidence: each phase is small and sequential (D2/D3 consume the D1 theme); no writer trigger. Stop after each phase for the user to try it in the running app.

## Log

- L1 (2026-12-04, user, verbatim): "si pero es raro que loggin me lleve direcatamente ahi, deberiamos de corregir estas partes y la paleta de colores es horrible, necesitamos cambiar los tonos mas suaves a nivel de diseno hay que mejorar varias cosas"
- L2 (2026-12-04): Interview answers: palette "Índigo suave", layout "Sidebar lateral", auth "Split: panel + form".
- L3: Evidence of the current state: theme primary `#1E4DE0` + secondary `#00BFA6` + blue-tinted button shadows (`frontend/src/app/theme/theme.ts`); login navigates to `paths.healthDemo` (`useLogin.ts`) and `/` redirects there (`router.tsx`).
- L4: Order agreed: D1 → D2 → D3, then projects-crud T3.
- L5 (2026-12-04, user, verbatim): "hazla directamente necesitamos corregir esto cuanto antes" → D1-D3 done in one go. Redirect fix pulled forward from projects-crud T3: `/` and post-login/register now land on `/projects` (ProjectsPage shell with placeholder; the list is still T3). Health demo stays reachable by URL only.
- L6: Commits: one per phase (D1 theme, D2 layout + redirect, D3 auth + password toggle). Dev note: adding new MUI icon imports made Vite re-optimize deps mid-session (two React copies in the open tab, `useRef` of null); fixed by restarting with `pnpm dev --force` + browser reload. Not a code bug.
- L7: D4. Verified in MUI 9.2 source: ThemeProvider `defaultMode` defaults to 'system' and persists to localStorage key 'mui-mode'. Theme moved to `cssVariables: { colorSchemeSelector: 'class' }` + light/dark `colorSchemes`; component overrides use `theme.vars` / `theme.applyStyles('dark')`. Dark palette: primary #8F9BD6, secondary #9CC2BD, bg #14161F, paper #1C1F2B, text #E6E8F2/#A3A7BD, divider #2C3040. `ColorModeToggle` in header + auth screens; inline script in index.html applies `.dark` before first paint (no light flash). Tests stub `matchMedia` (light OS).
