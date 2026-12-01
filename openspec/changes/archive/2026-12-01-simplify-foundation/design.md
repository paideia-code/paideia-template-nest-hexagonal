# Design

## Context

Ver proposal.md (Why). `src/modules` sigue vacío, así que el cambio solo toca `src/platform`, la raíz de composición, el tooling y la documentación. No se agregan puertos ni adaptadores, y no cambian las relaciones entre capas, así que no hace falta diagrama.

## Goals / Non-Goals

**Goals:**
- Que cada pieza de `src/platform` quepa en uno o dos archivos cortos.
- Conservar las reglas entre capas tal como hoy las verifica `npm run lint`.

**Non-Goals:**
- Cubrir con tests cada caso borde de librerías de terceros (zod, pg, NestJS).

## Decisions

### D1. Configuración: un archivo con zod y `process.loadEnvFile`

`src/platform/config/config.ts` define el schema, carga `.env` si existe con `process.loadEnvFile` (las variables ya definidas en el proceso tienen prioridad) y valida. Ante un error lanza una excepción con el mensaje de `z.prettifyError`, que nombra cada variable y el motivo sin incluir el valor. `PORT` usa `z.coerce.number().int().min(1).max(65535)`. Un `ConfigModule` global expone el objeto tipado con un token propio; `main.ts` llama a la misma función antes de crear la app para imprimir el error sin traza y terminar con código 1.

- `@nestjs/config`: otra dependencia y otra API para lo que zod ya resuelve.
- Mantener el parser y los mensajes escritos a mano: son el origen de la complejidad que se quiere quitar.

Supuesto aceptado: una variable definida como cadena vacía ya no equivale a "no definida". Para `PORT` y `DATABASE_URL` eso produce un error de formato, que la spec sigue cubriendo.

### D2. Health: controlador propio con `SELECT 1`

`HealthController` (en `src/platform/health`) ejecuta `SELECT 1` sobre el `DataSource` de la aplicación. Responde 200 con `{ "status": "ok", "database": "up" }` o 503 con `{ "status": "error", "database": "down" }`. Nunca incluye el mensaje del error.

- Mantener `@nestjs/terminus`: un indicador de una línea no justifica la dependencia ni el mapeo de su formato de respuesta.
- Mantener el pool dedicado de una conexión: solo servía al requisito de tiempo acotado, que se elimina (ver specs/platform/health).

El cuerpo cambia de forma (antes `details.database.status`). No hay consumidores, así que no se mantiene compatibilidad.

### D3. Errores HTTP: el comportamiento por defecto de NestJS

Se eliminan `ProblemDetailsFilter`, `request-validation.ts`, `HttpPlatformModule` y la `ValidationPipe` global.

- Conservar el filtro hasta courses: fija un formato antes de saber qué necesitan los errores de dominio, que es la decisión pendiente de ese change.

### D4. Reglas de arquitectura: solo `boundaries/dependencies`

`eslint.config.mjs` conserva los elementos (`domain`, `application`, `infrastructure`, `shared`, `platform`) y las mismas políticas, con una sola raíz (`src`). Se eliminan `no-unknown-dependencies`, `no-unknown-files`, los fixtures y `test/architecture`.

- Conservar los fixtures: protegen contra una regresión del plugin, a cambio de 27 archivos. Una regresión así se nota al revisar el lint del primer bounded context.

Consecuencia: un archivo fuera de las capas (p. ej. `src/utils/x.ts`) ya no se reporta. Se acepta; la estructura está documentada en `openspec/config.yaml` y el README.

### D5. Tests: convención de NestJS, con un container por corrida e2e

- `jest.config.ts` solo para unitarios: `src/**/*.spec.ts`.
- `test/jest-e2e.config.ts` para `test/e2e/**/*.e2e-spec.ts`, con `globalSetup` y `globalTeardown` en `test/e2e/setup.ts` y `test/e2e/teardown.ts`. El setup levanta PostgreSQL, ejecuta las migraciones con un `DataSource` creado desde las mismas opciones del servicio (sin `execSync` de npm) y deja `DATABASE_URL` en el entorno.
- El escenario de base de datos caída usa su propio container, que el test detiene antes de llamar a `GET /health`.

- `projects` de Jest con tres niveles: el nivel de integración no tiene adaptadores que probar todavía.
- Usar la base de `compose.yaml`: descartado por el usuario; acopla los tests al entorno local.

## Risks / Trade-offs

- [Una base que acepta la conexión pero no responde deja `GET /health` esperando] → El límite lo pone la sonda del orquestador (ver la Migration del requisito eliminado).
- [Sin tests de las reglas de capas, un cambio del plugin podría desactivarlas sin aviso] → Revisar `npm run lint` al actualizar `eslint-plugin-boundaries`.
- [Errores con formato por defecto de NestJS hasta courses] → Ningún endpoint de negocio existe todavía.

## Migration Plan

Al archivar, `openspec/specs/platform/http-errors/spec.md` queda sin requisitos y se elimina.
