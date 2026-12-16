# Arquitectura del backend: explicación técnica

Este documento explica **cómo está construido el backend** (`src/`) y **por qué**. Para la visión general (frontend, tabla de endpoints, flujos de usuario) ver [ARQUITECTURA_GENERAL.md](./ARQUITECTURA_GENERAL.md).

El backend es una API REST en ASP.NET Core con PostgreSQL. Aplica Clean Architecture: la lógica de negocio no conoce ni el framework web ni la base de datos.

---

## 1. Los cuatro proyectos y la regla de dependencia

| Proyecto | Rol | Contiene |
|----------|-----|----------|
| `EssenceMvp.Domain` | El núcleo | Entidades y el enum `HealthStatus` |
| `EssenceMvp.Application` | Casos de uso | Servicios, interfaces de repositorio, DTOs, validadores, `NotFoundException` |
| `EssenceMvp.Infrastructure` | Detalles técnicos | `EssenceDbContext`, configuraciones EF, repositorios |
| `EssenceMvp.Mvc` | Borde HTTP (API REST) | Controllers, autenticación, filtro de validación, manejo de errores, `Program.cs` |

El nombre `Mvc` es histórico: hoy es una API REST pura (`AddControllers`, sin vistas).

**Regla: las dependencias apuntan hacia adentro.** Las capas internas no saben que las externas existen. Prueba, directo de los `.csproj`:

```xml
<!-- src/EssenceMvp.Application/EssenceMvp.Application.csproj -->
<ProjectReference Include="..\EssenceMvp.Domain\EssenceMvp.Domain.csproj" />

<!-- src/EssenceMvp.Infrastructure/EssenceMvp.Infrastructure.csproj -->
<ProjectReference Include="..\EssenceMvp.Domain\EssenceMvp.Domain.csproj" />
<ProjectReference Include="..\EssenceMvp.Application\EssenceMvp.Application.csproj" />

<!-- src/EssenceMvp.Mvc/EssenceMvp.Mvc.csproj -->
<ProjectReference Include="..\EssenceMvp.Application\EssenceMvp.Application.csproj" />
<ProjectReference Include="..\EssenceMvp.Infrastructure\EssenceMvp.Infrastructure.csproj" />
```

Domain no referencia nada. Application solo ve a Domain: por eso define **interfaces** (`IProjectRepository`) y Infrastructure las **implementa**. Es la inversión de dependencias: Application dice "necesito guardar proyectos"; Infrastructure decide cómo (EF Core + Npgsql).

`Mvc` referencia a Infrastructure únicamente porque `Program.cs` es la *raíz de composición*: ahí se llama a `AddApplication` y `AddInfrastructure` para cablear todo. Los controllers dependen de interfaces de Application.

**Por qué separar:** se puede probar la lógica sin base de datos ni HTTP, cambiar PostgreSQL no toca las reglas de negocio, y quien llega al proyecto sabe dónde mirar según qué quiere cambiar.

---

## 2. Una petición de punta a punta: `POST /projects/{projectId}/snapshots`

Crea un snapshot (foto del estado de salud del proyecto). Cada paso, con código real.

**a) Autenticación.** Antes del controller, `SessionTokenAuthenticationHandler` valida el `Authorization: Bearer` y arma el `ClaimsPrincipal` (ver sección 7).

**b) Controller** — solo recibe, delega y responde:

```csharp
// src/EssenceMvp.Mvc/Controllers/ProjectSnapshotController.cs
[Authorize]
[Route("projects/{projectId}/snapshots")]
[ApiController]
public class ProjectSnapshotController : ControllerBase
{
    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpPost("")]
    public async Task<IActionResult> Create(int projectId) =>
        Ok(await _snapshotService.CreateSnapshotAsync(projectId, UserId));
}
```

El `UserId` sale del claim que puso el handler de autenticación, nunca del body. Este endpoint no recibe body, así que el filtro de validación no tiene nada que validar; en `POST /projects` (con `CreateProjectRequest`) sí actúa (sección 3).

**c) Servicio** — comprueba propiedad, calcula y persiste:

```csharp
// src/EssenceMvp.Application/Services/SnapshotService.cs
var project = await _projects.GetByIdForUserAsync(projectId, userId);

if (project == null)
    throw new NotFoundException("Project not found");

var healthScore = await _healthCalcService.CalculateProjectHealthAsync(projectId);
```

**d) Repositorio** — la consulta incluye al usuario, así que un proyecto ajeno "no existe":

```csharp
// src/EssenceMvp.Infrastructure/Repositories/ProjectRepository.cs
public Task<Project?> GetByIdForUserAsync(int projectId, int userId) =>
    _db.Projects.FirstOrDefaultAsync(p => p.Id == projectId && p.UserId == userId);
```

**e) Persistencia** — `HealthReportRepository.AddAsync` hace `_db.HealthReports.Add(report)` y `await _db.SaveChangesAsync()` sobre el `EssenceDbContext` (`src/EssenceMvp.Infrastructure/Repositories/HealthReportRepository.cs`).

**f) Respuesta.** El servicio devuelve un `SnapshotSummaryDto`; el controller lo envuelve en `Ok(...)` (JSON, 200). Si algo lanzó `NotFoundException`, el `ApiExceptionHandler` la convierte en un 404 `ProblemDetails` (sección 8).

Resumen del recorrido: **Controller → (filtro) → Servicio → Repositorio (interfaz en Application) → implementación en Infrastructure → `EssenceDbContext` → PostgreSQL**.

---

## 3. Capa Application

### Servicios e interfaces

Cada servicio tiene su interfaz en el mismo directorio `Services/`: `IProjectService`/`ProjectService`, `IAuthService`/`AuthService`, `ISnapshotService`/`SnapshotService`, `IAlphaEvaluationService`/`AlphaEvaluationService`, `IHealthCalculationService`/`HealthCalculationService`, `IProjectDetailComposerService`/`ProjectDetailComposerService`, entre otros. Los controllers y otros servicios dependen de la interfaz, y la implementación se registra en DI (sección 5).

`ProjectDetailComposerService` es el ejemplo de composición: arma el detalle de un proyecto (`GET /projects/{id}`) combinando `IProjectService`, `IAlphaService`, `IHealthService`, `IHealthCalculationService` y `ISnapshotService`.

### DTOs

Viven en `Application/Dtos/`. Son `record`s para los contratos HTTP (`CreateProjectRequest`, `ProjectResponse`, `LoginRequest`, `AuthResponse`) y clases para resultados internos (`SnapshotSummaryDto`, `ProjectHealthScore`). El mapeo es **manual**, con métodos estáticos `From` en el propio DTO:

```csharp
// src/EssenceMvp.Application/Dtos/ProjectDtos.cs
public record ProjectResponse(int Id, string Name, string? Description, string? Phase, DateTimeOffset CreatedAt)
{
    public static ProjectResponse From(Project project) =>
        new(project.Id, project.Name, project.Description, project.Phase, project.CreatedAt);
}
```

Así el contrato público queda separado de la entidad: agregar una columna a la tabla no cambia la respuesta de la API por accidente.

### Validación (FluentValidation + filtro)

Los validadores heredan de `AbstractValidator<T>` y se descubren solos:

```csharp
// src/EssenceMvp.Application/Validators/CreateProjectRequestValidator.cs
public class CreateProjectRequestValidator : AbstractValidator<CreateProjectRequest>
{
    public CreateProjectRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Phase).MaximumLength(100).When(x => x.Phase is not null);
    }
}
```

Quien los ejecuta es `FluentValidationActionFilter`, registrado una sola vez como filtro global en `Program.cs` (`options.Filters.Add<FluentValidationActionFilter>()`). Por cada argumento de la acción busca un `IValidator<T>` en DI; si existe lo corre y vuelca los errores al `ModelState`. Si el modelo es inválido, corta con 400 y un `ValidationProblemDetails`:

```csharp
// src/EssenceMvp.Mvc/Filters/FluentValidationActionFilter.cs
var validatorType = typeof(IValidator<>).MakeGenericType(arg.GetType());
if (context.HttpContext.RequestServices.GetService(validatorType) is not IValidator validator)
    continue;

var result = await validator.ValidateAsync(new ValidationContext<object>(arg));
foreach (var error in result.Errors)
    context.ModelState.AddModelError(error.PropertyName, error.ErrorMessage);
```

Si un tipo no tiene validador, simplemente se ignora. Los validadores de Application se registran con `AddValidatorsFromAssemblyContaining<LoginRequestValidator>()`; el único de la capa web (`EvaluateChecklistViewModelValidator`) con una llamada equivalente en `Program.cs`.

### Abstracciones de repositorio

En `Application/Abstractions/` hay un repositorio **específico por agregado** (`IProjectRepository`, `IAlphaRepository`, `IChecklistResponseRepository`, `IProjectAlphaStatusRepository`, `IHealthReportRepository`, `IAppUserRepository`, `IUserSessionRepository`), no un `IRepository<T>` genérico. Cada interfaz expone solo las consultas que el negocio necesita:

```csharp
// src/EssenceMvp.Application/Abstractions/IProjectRepository.cs
Task<Project?> GetByIdForUserAsync(int projectId, int userId);
Task<Project?> GetDetailByIdForUserAsync(int projectId, int userId);
```

Un genérico obligaría a exponer `IQueryable` o a repetir filtros en los servicios; con interfaces específicas, la consulta (con sus `Include`) vive en un solo lugar y el servicio se prueba con un fake de 3 métodos.

---

## 4. Capa Domain

Las entidades son clases simples (POCO) en `Domain/Entities/`: `Project`, `Alpha`, `AlphaState`, `StateChecklist`, `ProjectAlphaStatus`, `ChecklistResponse`, `HealthReport`, `AppUser`, `UserSession`. Guardan **datos y relaciones**, sin atributos de EF ni lógica:

```csharp
// src/EssenceMvp.Domain/Entities/HealthReport.cs
public class HealthReport
{
    public int Id { get; set; }
    public int ProjectId { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public HealthStatus GlobalStatus { get; set; }
    public string? AlphaDetails { get; set; }

    public Project Project { get; set; } = null!;
}
```

Cómo se mapean a tablas se declara aparte, en Infrastructure. Así Domain no referencia EF Core y no se rompe si cambia el esquema.

`HealthStatus` (`Domain/Enums/HealthStatus.cs`) tiene tres valores en minúscula: `green`, `yellow`, `red`. Van en minúscula porque coinciden con los valores del enum de PostgreSQL (`db/essence_mvp_schema.sql` renombra `Green/Yellow/Red` a minúsculas).

Relaciones clave: un `Project` tiene muchos `ProjectAlphaStatus` (estado actual por Alpha), `ChecklistResponse` y `HealthReport` (snapshots). Un `Alpha` tiene muchos `AlphaState`, y cada estado muchos `StateChecklist` (criterios).

---

## 5. Capa Infrastructure

### DbContext y configuración por entidad

`EssenceDbContext` expone un `DbSet` por entidad y delega el mapeo en clases `IEntityTypeConfiguration<T>` descubiertas por reflexión:

```csharp
// src/EssenceMvp.Infrastructure/Persistence/EssenceDbContext.cs
protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    modelBuilder.HasPostgresEnum<HealthStatus>("health_status");
    modelBuilder.ApplyConfigurationsFromAssembly(Assembly.GetExecutingAssembly());
}
```

Hay una configuración por entidad en `Persistence/Configurations/`. Hacen el mapeo a las tablas y columnas en `snake_case` (`ToTable("health_report")`, `HasColumnName("project_id")`) y declaran las relaciones.

### Enum de PostgreSQL y JSONB

`HealthReport` muestra las dos particularidades de Postgres:

```csharp
// src/EssenceMvp.Infrastructure/Persistence/Configurations/HealthReportConfiguration.cs
e.ToTable("health_report");
e.Property(r => r.AlphaDetails).HasColumnName("alpha_details").HasColumnType("jsonb");
```

- **`alpha_details` es `JSONB`**: la entidad lo ve como `string?`, y `SnapshotService` serializa/deserializa el contenido.
- **`HealthStatus` es un `ENUM` nativo** (`health_status`). Npgsql necesita saberlo en dos lugares: el `DbContext` (`HasPostgresEnum`, arriba) y la conexión, donde se registra con `MapEnum`:

```csharp
// src/EssenceMvp.Infrastructure/DependencyInjection.cs
var dataSourceBuilder = new NpgsqlDataSourceBuilder(connectionString);
dataSourceBuilder.MapEnum<HealthStatus>("health_status");
var dataSource = dataSourceBuilder.Build();

services.AddDbContext<EssenceDbContext>(options => options.UseNpgsql(dataSource, npgsql => npgsql.MapEnum<HealthStatus>("health_status")));
```

### Repositorios y registro en DI

Cada repositorio implementa su interfaz de Application, recibe el `EssenceDbContext` por constructor y llama a `SaveChangesAsync` en sus operaciones de escritura (ver `ProjectRepository` y `HealthReportRepository`).

Hay un método `AddX` por capa, llamado desde `Program.cs`:

- `AddApplication(configuration)` (`Application/DependencyInjection.cs`): registra los servicios como `Scoped` y los validadores.
- `AddInfrastructure(connectionString)` (`Infrastructure/DependencyInjection.cs`): configura el `DbContext` y registra cada repositorio, por ejemplo `services.AddScoped<IProjectRepository, ProjectRepository>();`.

`Scoped` = una instancia por request HTTP, que es el ciclo de vida natural de un `DbContext`.

---

## 6. Reglas de negocio

### Estado de un Alpha (`AlphaEvaluationService`)

Un Alpha está en el estado N solo si **todos** los checklists de los estados 1..N están cumplidos. Se recorren los estados en orden y se corta en el primero incompleto:

```csharp
// src/EssenceMvp.Application/Services/AlphaEvaluationService.cs
foreach (var state in states)
{
    var checklistIds = state.Checklists.Select(c => c.Id).ToList();
    var responses = await _checklistResponses.GetByProjectAndChecklistIdsAsync(projectId, checklistIds);

    bool completed = state.Checklists.All(c =>
        responses.Any(r => r.StateChecklistId == c.Id && r.IsAchieved));

    if (!completed)
        break;

    current = state.StateNumber;
    name = state.StateName;
}
```

Si ningún estado está completo, el resultado es estado 0 / "Not Started". Si el Alpha no existe, `CalculateAsync` devuelve estado 0 / "Not Found" (no lanza excepción).

`POST /evaluation/alpha` encadena: verificar propiedad del proyecto, guardar respuestas (upsert), recalcular con este servicio y persistir el resultado en `ProjectAlphaStatus.CurrentStateNumber`.

### Salud del proyecto (`HealthCalculationService`)

Fórmula tal como está codificada, sobre el progreso de cada Alpha:

1. `progreso = estadoActual / totalEstados * 100` (0 si el Alpha no tiene estados).
2. `promedio` = media de los progresos de todos los Alphas.
3. `dispersión = máximo - mínimo` de los progresos.
4. `penalización = dispersión * 0.2`.
5. `healthScore = promedio - penalización`, limitado al rango 0 a 100 y redondeado a 2 decimales.

Clasificación por umbrales:

| healthScore | Classification |
|-------------|----------------|
| >= 80 | `SALUDABLE` |
| >= 60 | `ACEPTABLE` |
| >= 40 | `EN RIESGO` |
| < 40 | `CRÍTICO` |

Si el proyecto no tiene Alphas, devuelve score 0 y `CRÍTICO`. La idea de la penalización: un proyecto con un Alpha muy adelantado y otro sin empezar no está realmente sano; la dispersión lo castiga.

### Qué guarda un snapshot

`SnapshotService.CreateSnapshotAsync` guarda una fila `HealthReport`:

- `GlobalStatus` (enum Postgres): `green` si `healthScore >= 80`, `yellow` si `>= 60`, `red` en otro caso.
- `AlphaDetails` (JSONB): un `SnapshotJsonPayload` serializado con `JsonSerializer.Serialize`, con `HealthScore`, `Classification`, `AverageProgress`, `ProgressDispersion` y la lista de Alphas (id, nombre, estado actual, estados máximos, progreso).
- `CreatedAt` en UTC.

> **Inconsistencia conocida.** El semáforo del detalle del proyecto lo calcula `HealthService` (amarillo desde 40, rojo solo por debajo) y el del snapshot lo calcula `SnapshotService` (rojo por debajo de 60). Con un puntaje de 50, el detalle muestra amarillo y el snapshot guardado dice rojo. Falta decidir una sola regla y calcularla en un único lugar.

Es una foto: si después cambian las respuestas, el snapshot no se recalcula. `GetHistoryAsync` devuelve los 10 más recientes y, si el JSON está corrupto, devuelve esa fila sin detalle en lugar de fallar.

---

## 7. Autenticación en el backend

Es un token de sesión opaco (no JWT) guardado hasheado en la tabla `user_session`.

1. **Login/registro** (`AccountController` → `AuthService`). La contraseña se verifica/hashea con `PasswordHasher<AppUser>` de ASP.NET Identity. `CreateSessionAsync` genera un token aleatorio y guarda **solo su hash**:

```csharp
// src/EssenceMvp.Application/Services/AuthService.cs
var rawToken = _tokenService.GenerateToken();
var hash = _tokenService.Hash(rawToken);

await _sessions.CreateAsync(new UserSession
{
    AppUserId = user.Id,
    RefreshTokenHash = hash,
    ExpiresAt = DateTime.UtcNow.AddHours(8),
    CreatedAt = DateTime.UtcNow
});
```

2. **El hash** es SHA-256 en Base64 (`SessionTokenService.Hash`); el token son 32 bytes aleatorios en Base64. Si se filtra la base de datos, los tokens no se pueden usar.

3. **Cada request**: `SessionTokenAuthenticationHandler` lee `Authorization: Bearer ...`, hashea el token y busca la sesión. Falla si no existe, está revocada (`RevokedAt`) o venció (`ExpiresAt`):

```csharp
// src/EssenceMvp.Mvc/Auth/SessionTokenAuthenticationHandler.cs
var hash = _tokenService.Hash(rawToken);
var session = await _sessions.GetByTokenHashAsync(hash);

if (session == null || session.RevokedAt != null || session.ExpiresAt <= DateTime.UtcNow)
    return AuthenticateResult.Fail("Invalid or expired session token.");

var claims = new[] { new Claim(ClaimTypes.NameIdentifier, session.AppUserId.ToString()) };
```

4. **Logout** marca `RevokedAt` (`IUserSessionRepository.RevokeAsync`).

**Patrón de propiedad (404 a ajenos).** Los controllers protegidos usan `[Authorize]` y leen `UserId` del claim. Cada consulta o servicio que toca un proyecto recibe también `userId`: `GetByIdForUserAsync`, `EnsureOwnedAsync`. Si el proyecto no existe **o es de otro usuario**, se lanza `NotFoundException` y la respuesta es idéntica (404). Así la API no revela qué ids existen.

```csharp
// src/EssenceMvp.Application/Services/ProjectService.cs
public async Task EnsureOwnedAsync(int projectId, int userId)
{
    if (await _projects.GetByIdForUserAsync(projectId, userId) == null)
        throw new NotFoundException("Project not found");
}
```

---

## 8. Errores: `ApiExceptionHandler` y `ProblemDetails`

Los servicios y controllers **lanzan excepciones**; un único `IExceptionHandler` las traduce a HTTP. Se registra en `Program.cs` (`AddProblemDetails`, `AddExceptionHandler<ApiExceptionHandler>`, `app.UseExceptionHandler()`).

```csharp
// src/EssenceMvp.Mvc/Errors/ApiExceptionHandler.cs
var status = exception is NotFoundException
    ? StatusCodes.Status404NotFound
    : StatusCodes.Status500InternalServerError;
```

- `NotFoundException` → **404** con `ProblemDetails` cuyo `Title` es el mensaje de la excepción.
- Cualquier otra excepción → **500** con título genérico "An unexpected error occurred." (no se filtra el detalle interno) y se registra con `LogError`.
- Errores de validación → **400** con `ValidationProblemDetails`, generados por el filtro (sección 3).

Todos los errores comparten el formato `application/problem+json`.

---

## 9. Decisiones de diseño

**Repositorios específicos, no genéricos.**
Cada agregado tiene su interfaz con las consultas que el negocio usa. Porque las consultas con `Include` y filtros por usuario son el corazón del acceso a datos y quedan en un solo lugar.

**Mapeo manual en vez de AutoMapper.**
DTOs con `From(...)` y asignaciones explícitas. Porque los mapeos son pocos y pequeños, el compilador detecta campos renombrados y no hay "magia" que depurar.

**Manejador global de excepciones.**
Los servicios lanzan `NotFoundException`; `ApiExceptionHandler` decide el código HTTP. Porque la capa Application no sabe de HTTP y el formato de error es el mismo en toda la API.

**Filtro global de FluentValidation.**
Un solo filtro valida cualquier argumento que tenga validador. Porque el controller no repite `if (!ModelState.IsValid)` y agregar una regla es crear una clase validadora.

---

## 10. Cómo agregar un endpoint

Ejemplo guía: `POST /projects/{projectId}/snapshots` (`ProjectSnapshotController`).

1. **Contrato**: define el DTO de request/response en `Application/Dtos/` (como `ProjectDtos.cs`). Usa `record` y un `From(...)` estático si mapea desde una entidad.
2. **Validación**: si hay body, crea `XxxRequestValidator : AbstractValidator<XxxRequest>` en `Application/Validators/` (ver `CreateProjectRequestValidator`). El filtro global lo aplica solo.
3. **Repositorio**: si necesitas una consulta nueva, agrégala a la interfaz en `Application/Abstractions/` (ej. `IHealthReportRepository`) y su implementación en `Infrastructure/Repositories/`. Si es una tabla nueva, entidad en Domain, `IEntityTypeConfiguration` en `Persistence/Configurations/` y `DbSet` en `EssenceDbContext`.
4. **Servicio**: agrega el método a la interfaz (`ISnapshotService`) y su implementación. Recibe `userId`, verifica propiedad con `GetByIdForUserAsync` o `EnsureOwnedAsync` y lanza `NotFoundException` si no corresponde.
5. **Registro en DI**: si creaste un servicio o repositorio nuevo, agrégalo en `Application/DependencyInjection.cs` o `Infrastructure/DependencyInjection.cs` (`AddScoped`).
6. **Controller**: en `Mvc/Controllers/`, con `[Authorize]`, `[ApiController]` y `[Route(...)]`. Obtén `UserId` del claim, llama al servicio y devuelve `Ok(...)`, `StatusCode(201, ...)` o `NoContent()`. No captures excepciones: las maneja `ApiExceptionHandler`.
7. **Pruebas**: agrega un test en `tests/EssenceMvp.Tests.Integration/` (ver `SnapshotAccessTests.cs` para el caso de proyecto ajeno → 404).
