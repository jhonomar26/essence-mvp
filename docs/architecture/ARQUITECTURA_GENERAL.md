# Arquitectura General de EssenceMvp

Este documento es el mapa de la app completa: qué hace, cómo se reparte el código entre backend y frontend, y cómo viaja una petición de punta a punta. Para levantar el proyecto ver el [README](../../README.md) y la [guía del entorno](../guides/entorno-devcontainer.md).

## 1. Qué hace la app

EssenceMvp evalúa la salud de un proyecto de software con el kernel OMG Essence:

- Cada proyecto tiene las **7 alphas** fijas (datos semilla de `db/essence_mvp_schema.sql`). Cada alpha tiene **estados** ordenados y cada estado tiene un **checklist**.
- El usuario marca los ítems de un checklist. El sistema calcula el **estado actual** de la alpha de forma acumulativa: se avanza mientras todos los ítems del estado estén cumplidos y se frena en el primero incompleto.
- Con el avance de las 7 alphas se calcula un **puntaje de salud** y su clasificación (`SALUDABLE`, `ACEPTABLE`, `EN RIESGO`, `CRÍTICO`).
- Un **snapshot** congela ese puntaje y el detalle por alpha en un momento dado, para ver la evolución.
- La pantalla de detalle muestra un **radar** del avance por alpha, en 2D, o en 3D como pila de capas (una por snapshot).

```
┌────────────────────────────┐   HTTP + JSON    ┌──────────────────────────────┐
│ Navegador                  │  Authorization:  │ API ASP.NET Core (.NET 10)   │
│ React SPA  :5173           ├─ Bearer <token> ─►  :5070   controllers REST    │
│ (Vite proxy: /api -> :5070)│                  │  Application -> Domain       │
└────────────────────────────┘                  │  Infrastructure (EF Core)    │
                                                └──────────────┬───────────────┘
                                                               │ Npgsql
                                                        ┌──────▼──────┐
                                                        │ PostgreSQL  │
                                                        └─────────────┘
```

## 2. Backend

### 2.1 Proyectos y regla de dependencias

```
        EssenceMvp.Mvc  (API REST, composición)
         │            │
         ▼            ▼
 Infrastructure ──► Application ──► Domain
```

La regla de Clean Architecture: **las dependencias apuntan hacia adentro**. `Domain` no referencia nada; `Application` solo conoce a `Domain` y define las interfaces de repositorio (`Abstractions/`); `Infrastructure` las implementa; `Mvc` es el punto de entrada y conecta todo en `Program.cs` mediante `AddApplication` y `AddInfrastructure`. Lo verificable en los `.csproj`: `Application` -> `Domain`; `Infrastructure` -> `Domain` y `Application`; `Mvc` -> `Application` e `Infrastructure`.

| Proyecto | Qué vive ahí |
|---|---|
| `src/EssenceMvp.Domain` | Entidades `Alpha`, `AlphaState`, `StateChecklist`, `Project`, `ProjectAlphaStatus`, `ChecklistResponse`, `HealthReport`, `AppUser`, `UserSession`; enum `HealthStatus` (`green`, `yellow`, `red`). Sin lógica de infraestructura. |
| `src/EssenceMvp.Application` | Servicios (`AuthService`, `ProjectService`, `AlphaEvaluationService`, `HealthCalculationService`, `ProjectDetailComposerService`, `SnapshotService`, `SessionTokenService`...), DTOs, validadores FluentValidation (`LoginRequestValidator`, `RegisterRequestValidator`, `CreateProjectRequestValidator`), `NotFoundException` e interfaces `I*Repository`. |
| `src/EssenceMvp.Infrastructure` | `EssenceDbContext`, configuraciones EF por entidad (`Persistence/Configurations/`) y repositorios (`ProjectRepository`, `AlphaRepository`, `HealthReportRepository`, `UserSessionRepository`...). |
| `src/EssenceMvp.Mvc` | Controllers, `Auth/SessionTokenAuthenticationHandler`, `Errors/ApiExceptionHandler`, `Filters/FluentValidationActionFilter`, `Models/` (request/response de evaluación y salud), `Validators/EvaluateChecklistViewModelValidator`, `Program.cs`. |

Aunque el proyecto se llama `Mvc`, **no hay vistas**: solo controllers que devuelven JSON.

### 2.2 Lógica de negocio central

- **Estado de una alpha** (`AlphaEvaluationService.CalculateAsync`): recorre los estados por `StateNumber`; el estado actual es el último cuyo checklist está 100% cumplido, sin saltarse ninguno.
- **Salud** (`HealthCalculationService.CalculateProjectHealthAsync`):
  1. progreso por alpha = `estadoActual / totalEstados * 100`;
  2. promedio de las 7 alphas;
  3. dispersión = `max - min` de los progresos, y penalización = `dispersión * 0.2`;
  4. `HealthScore = promedio - penalización`, acotado a 0-100;
  5. clasificación: `>= 80` SALUDABLE, `>= 60` ACEPTABLE, `>= 40` EN RIESGO, resto CRÍTICO.
- **Semáforo del snapshot** (`SnapshotService.CreateSnapshotAsync`): `>= 80` green, `>= 60` yellow, resto red.
- **Crear proyecto** (`ProjectService.CreateProjectAsync`): guarda el proyecto y crea un `ProjectAlphaStatus` en estado 0 por cada alpha.

## 3. Frontend

`frontend/` es una SPA con React 19, TypeScript, Vite, MUI, TanStack Query, Zustand, React Hook Form + Zod y React Router.

```
frontend/src/
  main.tsx, App.tsx
  app/
    router/      router.tsx, paths.ts, ProtectedRoute.tsx
    layout/      AuthLayout, MainLayout, BrandMark
    providers/   AppProviders (ThemeProvider + QueryClientProvider)
    theme/       theme.ts (MUI con variables CSS)
  features/                      # una carpeta por dominio, cada una con index.ts
    auth/        LoginForm, RegisterForm, useLogin, useRegister, authApi
    projects/    ProjectsPage, ProjectDetailPage, ProgressRadar(3D), diálogos de crear/borrar
    evaluation/  EvaluateAlphaDialog, useEvaluateAlpha, evaluationApi
    snapshots/   SnapshotHistory, useSnapshots, snapshotsApi
  shared/
    api/client.ts                # instancia axios única
    lib/         queryClient.ts, healthStatus.ts
    components/ui/, types/
  stores/useAuthStore.ts         # Zustand con persist (clave "auth")
```

Cada feature sigue el mismo patrón: `services/*Api.ts` (llamadas HTTP tipadas) -> `hooks/*` (TanStack Query) -> `components/*`. Los componentes nunca llaman a axios directamente.

### 3.1 Flujo de datos

- **Estado del servidor**: TanStack Query (`useQuery` para leer, `useMutation` para escribir). Las mutaciones invalidan la clave afectada (por ejemplo `['snapshots', projectId]` o la del detalle del proyecto) y la pantalla se refresca sola.
- **Estado de sesión**: Zustand en `stores/useAuthStore.ts` (`token`, `user`, `isAuthenticated`), persistido en `localStorage`.
- **Cliente HTTP** (`shared/api/client.ts`): `baseURL` sale de `VITE_API_BASE_URL` (`/api` en `.env.development`, atravesando el proxy de Vite que quita el prefijo y reenvía a `API_PROXY_TARGET`, por defecto `http://localhost:5070`). Un interceptor de request agrega `Authorization: Bearer <token>`; uno de response, ante un **401**, ejecuta `clear()` del store y redirige a `/login`.

### 3.2 Rutas

`router.tsx` define `/` (redirige a `/projects`), `/login`, `/register`, `/projects` y `/projects/:projectId`. Las dos últimas van envueltas en `ProtectedRoute`, que lee `isAuthenticated` del store y, si es falso, hace `Navigate` a `/login`. Los paths viven en `paths.ts`.

### 3.3 Tema y modo oscuro

`app/theme/theme.ts` usa `cssVariables: { colorSchemeSelector: 'class' }` y define las paletas `light` y `dark`. MUI expone todo como variables CSS y aplica la clase `.dark` en `<html>`, así que el modo cambia en caliente sin recrear el tema. El modo por defecto es el del sistema y la elección se guarda en `localStorage` (`mui-mode`). `shared/components/ui/ColorModeToggle` es el interruptor.

## 4. Autenticación

Es un **token de sesión opaco**, no un JWT.

- **Emisión** (`AuthService.CreateSessionAsync`): genera 32 bytes aleatorios en Base64 (`SessionTokenService.GenerateToken`), guarda su **hash SHA-256** en `user_session.refresh_token_hash` con `ExpiresAt = ahora + 8 h`, y devuelve el token en claro una sola vez (`AuthResponse(token, user)`). El servidor nunca guarda el token en claro.
- **Contraseñas**: `PasswordHasher<AppUser>` de ASP.NET Core Identity (hash con sal e iteraciones); se guarda en `app_user.password_hash`. El email se normaliza a minúsculas.
- **Validación por petición** (`SessionTokenAuthenticationHandler`, esquema `"SessionToken"`, registrado como esquema por defecto en `Program.cs`):
  1. lee `Authorization: Bearer <token>`; si falta o está vacío, `NoResult` (la petición queda anónima y los endpoints protegidos responden 401);
  2. calcula el hash y busca la sesión con `IUserSessionRepository.GetByTokenHashAsync`;
  3. si no existe, `RevokedAt != null` o `ExpiresAt <= UtcNow`, falla con "Invalid or expired session token." (401);
  4. si es válida, arma un `ClaimsPrincipal` con un único claim `NameIdentifier` = `AppUserId`.
- **Logout** (`POST /auth/logout`): hace hash del token del header y marca la sesión como revocada.
- **Frontend**: guarda el token en el store, lo manda en cada request y, ante cualquier 401, limpia la sesión y vuelve a `/login`.
- **Propiedad de los datos**: todos los controllers de proyecto leen el `UserId` del claim. `ProjectService.EnsureOwnedAsync` y `IProjectRepository.GetByIdForUserAsync` filtran por usuario; si el proyecto no existe **o es de otro usuario**, lanzan `NotFoundException` y la respuesta es **404**, para no revelar que el recurso existe.

## 5. Flujos de punta a punta

### 5.1 Registro e inicio de sesión

1. `RegisterForm`/`LoginForm` (React Hook Form + Zod) llaman a `useRegister`/`useLogin` -> `authApi.register`/`login` -> `POST /auth/register` o `/auth/login`.
2. `FluentValidationActionFilter` valida el body con `RegisterRequestValidator`/`LoginRequestValidator`; si falla, 400 con `ValidationProblemDetails`.
3. `AccountController` llama a `AuthService`: registrar (409 si el email ya existe) o autenticar (401 si las credenciales no coinciden), y luego `CreateSessionAsync`.
4. Responde `AuthResponse { token, user }` (201 en registro, 200 en login).
5. `onSuccess` del hook: `useAuthStore.setSession(token, user)` y navegación a `/projects`.

### 5.2 Crear un proyecto

1. `CreateProjectDialog` -> `useCreateProject` -> `POST /projects` con `name`, `description`, `phase`.
2. `ProjectsController.Create` (validado por `CreateProjectRequestValidator`) llama a `ProjectService.CreateProjectAsync`.
3. Se inserta el `Project` y se crean los 7 `ProjectAlphaStatus` en estado 0.
4. 201 con `ProjectResponse`; el hook invalida la lista y `ProjectsPage` se actualiza.

### 5.3 Abrir el detalle de un proyecto

1. `ProjectDetailPage` -> `useProjectDetail` -> `GET /projects/{projectId}`.
2. `ProjectsController.Detail` llama a `ProjectDetailComposerService.GetProjectDetailAsync`. Si devuelve `null` (inexistente o ajeno), lanza `NotFoundException` -> 404.
3. El compositor reúne: el proyecto, el progreso por alpha, la salud (`HealthCalculationService`), los checklists de cada alpha y los snapshots recientes (`SnapshotService.GetHistoryAsync`).
4. La página dibuja la salud, las alphas, el radar (`ProgressRadar` 2D o `ProgressRadar3D`, alternables con un `ToggleButtonGroup`) y `SnapshotHistory`.

### 5.4 Evaluar una alpha

```
EvaluateAlphaDialog ──► useEvaluateAlpha ──► POST /evaluation/alpha
        │                                          │
        │                          AlphaEvaluationController.Evaluate
        │                          1. ProjectService.EnsureOwnedAsync   (404 si ajeno)
        │                          2. SaveChecklistResponsesAsync       (upsert por StateChecklistId)
        │                          3. AlphaEvaluationService.CalculateAsync
        │                          4. IProjectAlphaStatusRepository.UpdateCurrentStateAsync
        ◄───────────── AlphaStateResult (estado actual, nombre, máximo)
onSuccess -> onSaved() -> invalida la query del detalle -> la UI se recalcula
```

El body es `{ projectId, alphaId, answers: [{ stateChecklistId, isAchieved, notes }] }`, validado por `EvaluateChecklistViewModelValidator` (ids > 0, `answers` no vacío, `notes` hasta 1000 caracteres).

### 5.5 Guardar un snapshot

1. Botón "Guardar snapshot" de `SnapshotHistory` -> `useCreateSnapshot` -> `POST /projects/{projectId}/snapshots`.
2. `ProjectSnapshotController.Create` -> `SnapshotService.CreateSnapshotAsync`: verifica propiedad (404 si ajeno), recalcula la salud, calcula el semáforo y persiste un `HealthReport` con `AlphaDetails` serializado a JSON.
3. Responde `SnapshotSummaryDto`; el hook invalida `['snapshots', projectId]`. Como `ProjectDetailPage` comparte esa query, el radar 3D suma la nueva capa.
4. `GET` del historial devuelve los **10 más recientes**; `DELETE .../{snapshotId}` borra uno (404 si el snapshot no pertenece al proyecto).

## 6. Aspectos transversales

- **Errores** (`Errors/ApiExceptionHandler`, `IExceptionHandler` + `AddProblemDetails`): único punto donde una excepción se vuelve HTTP. `NotFoundException` -> 404 con su mensaje como `title`; cualquier otra -> 500 con título genérico (sin filtrar detalles) y se registra con `LogError`. El formato es `ProblemDetails`.
- **Validación** (`Filters/FluentValidationActionFilter`, registrado global en `AddControllers`): para cada argumento de la acción busca un `IValidator<T>`, vuelca los errores al `ModelState` y responde 400 con `ValidationProblemDetails`. Los validadores se registran por ensamblado en Application y en Mvc.
- **CORS**: política `FrontendDev`, origen `http://localhost:5173`, cualquier header y método. Sin credenciales, porque no hay cookies.
- **Pipeline** (`Program.cs`): `UseExceptionHandler` -> `UseHttpsRedirection` -> `UseRouting` -> `UseCors` -> `UseAuthentication` -> `UseAuthorization` -> `MapControllers`.
- **Configuración**: la cadena `ConnectionStrings:DefaultConnection` está en `appsettings.json` y `appsettings.Development.json`. Se sobreescribe con la variable de entorno `ConnectionStrings__DefaultConnection` (así lo hace el compose del devcontainer). `AddInfrastructure` mapea el enum `health_status` con `NpgsqlDataSourceBuilder.MapEnum`.
- **Enums en JSON**: no hay `JsonStringEnumConverter`, así que `HealthStatus` viaja como índice numérico en los endpoints sin conversor; el frontend lo traduce con `healthStatusFromIndex` (`shared/lib/healthStatus.ts`).

## 7. Endpoints

Esquema `SessionToken` en todos los protegidos. Un recurso de otro usuario responde 404.

| Método | Ruta | Auth | Controller |
|---|---|---|---|
| POST | `/auth/register` | No | `AccountController` |
| POST | `/auth/login` | No | `AccountController` |
| POST | `/auth/logout` | Sí | `AccountController` |
| GET | `/auth/me` | Sí | `AccountController` |
| GET | `/projects` | Sí | `ProjectsController` |
| POST | `/projects` | Sí | `ProjectsController` |
| GET | `/projects/{projectId}` | Sí | `ProjectsController` |
| DELETE | `/projects/{projectId}` | Sí | `ProjectsController` |
| GET | `/projects/{projectId}/snapshots` | Sí | `ProjectSnapshotController` |
| POST | `/projects/{projectId}/snapshots` | Sí | `ProjectSnapshotController` |
| DELETE | `/projects/{projectId}/snapshots/{snapshotId}` | Sí | `ProjectSnapshotController` |
| POST | `/evaluation/alpha` | Sí | `AlphaEvaluationController` (en `ProjectEvaluationController.cs`) |
| GET | `/evaluation/health/{projectId}` | Sí | `ProjectHealthController` |

`GET /evaluation/health/{projectId}` existe en la API pero el frontend actual no lo usa: la salud ya viene dentro del detalle del proyecto.

## 8. Datos

La fuente de verdad es `db/essence_mvp_schema.sql` (schema + semillas); `EssenceDbContext` y las configuraciones EF lo reflejan.

```
app_user 1──* user_session            (ON DELETE CASCADE)
app_user 1──* project                 (ON DELETE CASCADE)
project  1──* project_alpha_status    (UNIQUE project_id+alpha_id, CASCADE)
project  1──* checklist_response      (UNIQUE project_id+state_checklist_id, CASCADE)
project  1──* health_report           (CASCADE)
alpha 1──* alpha_state 1──* state_checklist     (catálogo semilla)
```

| Tabla | Para qué |
|---|---|
| `alpha`, `alpha_state`, `state_checklist` | Catálogo Essence: 7 alphas, sus estados (`UNIQUE alpha_id, state_number`) y los ítems de checklist. |
| `app_user` | Usuarios: `email` único, `password_hash`, `display_name`. |
| `user_session` | Sesiones: `refresh_token_hash` único (hash del token), `expires_at`, `revoked_at`. |
| `project` | Proyectos de un usuario. |
| `project_alpha_status` | Estado actual de cada alpha en cada proyecto. |
| `checklist_response` | Respuestas (`is_achieved`, notas) por proyecto e ítem. |
| `health_report` | Snapshots: `global_status` (enum `health_status`) y `alpha_details` en **JSONB**. |

- El enum `health_status` solo acepta `green`, `yellow`, `red` (el schema crea `'Green'`, `'Yellow'`, `'Red'` y renombra el primero a minúscula; ver el final del `.sql`). Se mapea en EF con `HasPostgresEnum` y en Npgsql con `MapEnum`.
- `alpha_details` guarda un `SnapshotJsonPayload`: `HealthScore`, `Classification`, `AverageProgress`, `ProgressDispersion` y `Alphas` (progreso por alpha). Al leer el historial, un JSON corrupto se ignora en vez de romper la lista.
- Borrar un proyecto arrastra por cascada respuestas, estados y snapshots.

## 9. Pruebas

| Nivel | Dónde | Cómo |
|---|---|---|
| Integración (.NET) | `tests/EssenceMvp.Tests.Integration` | `WebApplicationFactory` (`EssenceWebFactory`) con base **en memoria**: rápida, no verifica FK, `UNIQUE` ni el enum. |
| Integración contra Postgres | mismo proyecto, tests con `[PostgresFact]` | Se omiten solos. Corren con `ESSENCE_TEST_PG` apuntando a una base **descartable** (nombre con `test`) creada con el schema; cubren lo que la memoria no puede, como el enum `health_status` y el JSONB. |
| Unitarias/componentes (frontend) | `frontend/src/**/*.test.tsx` | Vitest + Testing Library + jsdom (`pnpm test`). |
| E2E | `frontend/e2e` | Playwright (`pnpm test:e2e`); requiere API y base corriendo, levanta Vite si hace falta. |
| E2E heredado | `tests/EssenceMvp.Tests.E2E` | Proyecto .NET de la etapa Razor; ya no corresponde a la app y no está en `EssenceMvp.sln`. |

## 10. Dónde mirar

| Pregunta | Archivo |
|---|---|
| ¿Cómo se registra todo el backend? | `src/EssenceMvp.Mvc/Program.cs` |
| ¿Cómo se valida el token de cada request? | `src/EssenceMvp.Mvc/Auth/SessionTokenAuthenticationHandler.cs` |
| ¿Cuánto dura una sesión y cómo se emite? | `src/EssenceMvp.Application/Services/AuthService.cs` |
| ¿Cómo se calcula la salud? | `src/EssenceMvp.Application/Services/HealthCalculationService.cs` |
| ¿Cómo se decide el estado de una alpha? | `src/EssenceMvp.Application/Services/AlphaEvaluationService.cs` |
| ¿Cómo se guarda un snapshot? | `src/EssenceMvp.Application/Services/SnapshotService.cs` |
| ¿Cómo se traducen las excepciones a HTTP? | `src/EssenceMvp.Mvc/Errors/ApiExceptionHandler.cs` |
| ¿Dónde se validan los requests? | `src/EssenceMvp.Mvc/Filters/FluentValidationActionFilter.cs` |
| ¿Cómo se mapean tablas y enum? | `src/EssenceMvp.Infrastructure/Persistence/EssenceDbContext.cs` |
| ¿Cómo es el schema y las semillas? | `db/essence_mvp_schema.sql` |
| ¿Cómo se agrega el token y se maneja el 401? | `frontend/src/shared/api/client.ts` |
| ¿Cómo se protegen las rutas? | `frontend/src/app/router/ProtectedRoute.tsx` |
| ¿Dónde está la sesión del usuario? | `frontend/src/stores/useAuthStore.ts` |
| ¿Cómo es el tema y el modo oscuro? | `frontend/src/app/theme/theme.ts` |
| ¿Cómo se dibuja el radar? | `frontend/src/features/projects/components/ProgressRadar.tsx` y `ProgressRadar3D.tsx` |
| ¿Cómo se levanta el entorno? | [docs/guides/entorno-devcontainer.md](../guides/entorno-devcontainer.md) |
