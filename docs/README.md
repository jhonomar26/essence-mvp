# Documentación de EssenceMvp

Documentación completa del proyecto. Navega por los temas que te interesen.

## 📑 Índice

### 🏗️ Arquitectura
Comprende cómo está estructurado el proyecto, sus capas y cómo se comunican.

- **[Arquitectura General](./architecture/ARQUITECTURA_GENERAL.md)** — Visión de alto nivel de toda la aplicación (Backend + Frontend)
  - Clean Architecture backend (4 capas)
  - React feature-based frontend
  - Flujos end-to-end
  - Stack tecnológico completo

- **[Arquitectura Backend Detallada](./architecture/ARQUITECTURA_EXPLICACION.md)** — Explicación profunda de las 4 capas del backend
  - Presentación, Aplicación, Dominio, Infraestructura
  - Ejemplos de código real
  - Patrones y decisiones de diseño

---

### 🎨 Frontend
Guías y documentación específica del lado React.

- **[Plan de Migración Frontend](./frontend/FRONTEND_MIGRATION_PLAN.md)** — Historia de la migración de MVC a React
  - Stack decidido (Vite, TanStack Query, Zustand, Axios, Tailwind)
  - Estructura de carpetas feature-based
  - Pasos de implementación

---

### 💻 Backend
Información sobre el API REST y configuración.

- Endpoints, base de datos y pruebas: ver el [README del proyecto](../README.md) (secciones API, Base de datos y Pruebas)
- Especificaciones y bitácora por feature: [`odd/tasks/`](../odd/tasks/)
- [Plan de FluentValidation](./plans/fluentvalidation-plan.md) — cómo se validan las peticiones
- [Plan de login](./architecture/PLAN_LOGIN.md) — diseño original del acceso

---

### 📚 Guías
Tutoriales y guías operativas.

- **[Entorno de desarrollo con Podman](./guides/entorno-devcontainer.md)** — Levantar API, web y Postgres en contenedores; incluye Windows (WSL2)
- **[Configuración de Git](./guides/GIT_CONFIGURATION.md)** — Foto histórica del estado de git, no son convenciones vigentes

---

### 🗄️ Base de Datos
Información sobre schema, migraciones y datos.

- Schema y datos semilla: [`db/essence_mvp_schema.sql`](../db/essence_mvp_schema.sql), explicado en el [README del proyecto](../README.md#base-de-datos)

---

## 🚀 Primeros Pasos

1. **Para levantar el proyecto**: [README](../README.md) y [Entorno con Podman](./guides/entorno-devcontainer.md)
2. **Para entender la arquitectura general** (desactualizada, ver aviso): [Arquitectura General](./architecture/ARQUITECTURA_GENERAL.md)
3. **Para detalles del backend**: [Arquitectura Backend Detallada](./architecture/ARQUITECTURA_EXPLICACION.md)
4. **Para trabajar con frontend**: [Plan de Migración Frontend](./frontend/FRONTEND_MIGRATION_PLAN.md)
5. **Para contribuir**: sección Flujo de trabajo del [README](../README.md#flujo-de-trabajo)

---

## 📖 Cómo leer esta documentación

- Cada archivo es **independiente** pero pueden tener **enlaces entre ellos**
- Los archivos están organizados por **categoría temática**, no cronológica
- Usa los enlaces internos para navegar entre documentos relacionados

