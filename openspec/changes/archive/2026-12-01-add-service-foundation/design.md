# Design

## Context

Repositorio sin código (ver `proposal.md`). El comportamiento está en `specs/platform/{configuration,health,http-errors}`. Decisiones previas de la exploración: `application` sin NestJS, specs transversales en `specs/platform/`, errores RFC 9457 con `code` y `errors`, Docker Compose para desarrollo, Testcontainers para tests y eslint-plugin-boundaries para las reglas de capas.

## Goals / Non-Goals

**Goals:**
- Reglas de dependencia verificadas por herramientas desde el primer commit, antes de que exista un bounded context.
- Agregar `src/modules/<context>` sin tocar la configuración de lint, TypeORM ni Jest.
- `npm test` sin Docker; integración y e2e con Docker, sin preparación manual.

**Non-Goals:** traducir errores de dominio a HTTP (lo hace `add-courses-context`), separar liveness y readiness, configuración de producción (pool, SSL, réplicas).

## Decisions

### D1. Infraestructura transversal en `src/platform/`

```
src/main.ts, src/app.module.ts   raíz de composición
src/platform/{config,database,health,http}
src/modules/                     un directorio por bounded context (vacío en este cambio)
test/{architecture,process,e2e,support}
```

`platform` usa NestJS y TypeORM y no importa `modules`. Solo la capa `infrastructure` de un contexto puede importar `platform`.

Descartadas:
- `src/shared/infrastructure/`: mezcla el kernel puro con código que depende de Nest.
- `src/infrastructure/`: se confunde con la capa `infrastructure` de cada contexto.
- `src/core/`: nombre ambiguo, tiende a acumular utilidades.

### D2. Configuración con un esquema zod propio, sin `@nestjs/config`

Variables: `NODE_ENV` (opcional, `development`), `PORT` (opcional, 3000) y `DATABASE_URL` (requerida, `postgres://` o `postgresql://`).

- `validateEnvironment` acumula todos los problemas y falla con `InvalidEnvironmentError`. Cada motivo es un texto fijo, nunca el valor recibido.
- `main.ts` llama a `loadEnvironment` antes de crear la app: carga `.env` sin pisar variables del proceso y valida. Si falla, escribe en stderr sin traza y sale con código 1. La app se crea con `abortOnError: false`.
- `EnvironmentModule` (global) vuelve a validar en un provider factory y expone `EnvironmentService` tipado, para los tests que montan `AppModule` directamente.

Descartadas:
- `@nestjs/config`: `forRoot` lee `process.env` al importarse, antes de cargar `.env`, y Nest registra el error con la traza completa.
- Joi: no infiere tipos.
- class-validator: más verboso, y sus mensajes pueden incluir el valor.

### D3. TypeORM sin `synchronize` y migraciones explícitas

- Opciones compartidas entre la app y el CLI (`data-source.ts`), con `synchronize: false` y `migrationsRun: false`.
- Por convención: entidades en `src/modules/*/infrastructure/**/*.orm-entity.ts`; migraciones en `src/modules/*/infrastructure/persistence/migrations/` y `src/platform/database/migrations/`. Cada contexto es dueño de las suyas.
- Scripts `migration:{generate,create,run,revert}` con `typeorm-ts-node-commonjs`.
- El pool de la aplicación limita a 5000 ms la espera de una conexión (`connectionTimeoutMillis`): si la base no responde, las solicitudes fallan en vez de quedar colgadas. No hay timeout global de consulta, para no cortar consultas largas ni migraciones.

Descartadas:
- `migrationsRun: true`: las réplicas compiten, y migrar no debe ser un efecto secundario del arranque.
- Carpeta global de migraciones: acopla los contextos.

### D4. Health con `@nestjs/terminus` y salida saneada

`HealthController` usa `pingCheck('database').withTimeout(1500)` sobre un data source propio (`health`), con pool de 1 y timeouts de conexión y de consulta de 1000 ms. Así un sondeo que vence no deja ocupada una conexión del pool de la aplicación; con la base colgada, sondeos repetidos lo agotarían. el margen hasta los 2000 ms de la spec cubre el armado de la respuesta y la red. El controlador atrapa la excepción de terminus y responde 200 o 503 solo con `{ status, details: { <dep>: { status } } }`, descartando los mensajes del driver. No usa Problem Details: es un reporte de estado.

Descartadas:
- `SELECT 1` propio: se pierden los demás indicadores de terminus.
- Respuesta original de terminus: expone hosts.
- Ping sobre el pool de la aplicación con `query_timeout` global: cortaría también las consultas normales.

### D5. Un único filtro global de Problem Details

`HttpPlatformModule` registra `ProblemDetailsFilter` (`APP_FILTER`) y el `ValidationPipe` (`APP_PIPE`, con `whitelist` y `transform`), cuya `exceptionFactory` produce `errors: [{ field, message }]` (campos anidados con puntos).

| Origen | Status | `code` |
|---|---|---|
| Validación de DTO | 400 | `VALIDATION_FAILED` (con `errors`) |
| Error del parser de cuerpo (`entity.parse.failed`, directo o como `cause`) | 400 | `MALFORMED_REQUEST` |
| `NotFoundException` | 404 | `NOT_FOUND` |
| Otra `HttpException` 4xx | su status | según el status (`PAYLOAD_TOO_LARGE`) |
| Error no previsto | 500 | `INTERNAL_ERROR`; `detail` genérico; se registra con su traza |
| `HttpException` 5xx | su status | según el status (`SERVICE_UNAVAILABLE`); `detail` genérico; se registra con su traza |

`type` es `about:blank`, `title` la frase estándar del status e `instance` el path, sin query.

- Una `NotFoundException` lanzada por el código conserva su mensaje; solo el 404 del router (sin ruta resuelta, `request.route` indefinido) usa el texto genérico, para no repetir la ruta.
- Si las cabeceras ya se enviaron (un stream que falla a mitad de camino), el filtro registra el error y cierra la respuesta.
- Solo maneja contextos HTTP; en RPC o WebSocket vuelve a lanzar la excepción.

Descartadas:
- Formato de Nest: `message` cambia de tipo y no hay código estable.
- Un filtro por excepción: dispersa el formato.
- Interceptor: no ve rutas inexistentes ni cuerpos mal formados.

### D6. Reglas de capas con eslint-plugin-boundaries

Elementos con rutas completas desde `src/` y desde `test/architecture/fixtures/src/`: `domain`, `application` e `infrastructure` (con captura `context`), `shared` y `platform`. `main.ts` y `app.module.ts` son la raíz de composición: no son elementos y quedan sin restricción. `boundaries/no-unknown-files` exige que todo otro archivo de `src/` pertenezca a una capa, porque `boundaries/dependencies` no revisa archivos sin clasificar (por ejemplo, `src/modules/<ctx>/x.module.ts`).

| Desde | Puede importar |
|---|---|
| `domain` | `domain` del mismo contexto, `shared` |
| `application` | `domain` y `application` del mismo contexto, `shared` |
| `infrastructure` | sus tres capas, `shared`, `platform`, paquetes npm |
| `shared` | `shared` |
| `platform` | `platform`, `shared`, paquetes npm |

- `domain`, `application` y `shared` no pueden importar ningún paquete npm ni módulo de Node. Una excepción exige editar el lint.
- `boundaries/no-unknown-dependencies` prohíbe importar archivos que no pertenecen a ninguna capa; los tests están exentos para poder usar `test/support/`.
- `test/architecture/layer-rules.spec.ts` ejecuta ESLint como proceso hijo sobre los fixtures (un archivo válido o inválido por regla) y falla si una regla deja de aplicarse.

Descartadas:
- `no-restricted-imports`: no puede expresar "mismo contexto" de forma genérica.
- dependency-cruiser: no avisa en el editor.
- Lista de prohibidos: una librería nueva quedaría permitida por omisión.

### D7. Proyectos de Jest por nivel

`unit` (`src/**/*.spec.ts`, `test/architecture`, `test/process`), `integration` (`src/**/*.int-spec.ts`) y `e2e` (`test/e2e`). Integración y e2e comparten un `globalSetup` que levanta `postgres:18-alpine` con Testcontainers, ejecuta `npm run migration:run` y publica `DATABASE_URL`. Corren con `--runInBand`, y `truncateAllTables` limpia la base entre tests.

Descartadas:
- Rollback por test: intrusivo y no sirve en e2e.
- Migraciones en proceso desde el `globalSetup`: TypeORM carga los `.ts` fuera de la transformación de Jest y falla.
- Una base por worker: complejidad innecesaria por ahora.

### D8. Stack

NestJS 12 sobre Express, Node 24 LTS (Volta), TypeScript 6 `strict`, ESLint 10, Prettier, Jest con ts-jest y PostgreSQL 18 en `compose.yaml`. NestJS 12 es solo ESM; el proyecto sigue en CommonJS, como el starter oficial, y Jest solo soporta `require(esm)` desde Node 24.9, de ahí Node 24. TypeScript se queda en 6.0 porque typescript-eslint y ts-jest aún no soportan la 7.

Descartadas:
- Fastify: no hay un requisito de rendimiento que justifique salirse del adaptador por defecto.
- Postgres local sin Docker: la versión no queda fijada.

### Puertos, adaptadores y diagrama

Sin puertos nuevos. Adaptadores de entrada REST: `HealthController` y `ProblemDetailsFilter`. Adaptador de salida: la conexión TypeORM (`src/platform/database/`). `docs/diagrams/architecture-overview.puml` refleja las dependencias de D1 y D6.

## Risks / Trade-offs

- La lista vacía de paquetes en `domain`, `application` y `shared` agrega fricción a propósito: cada dependencia nueva pasa por revisión.
- Integración y e2e requieren Docker; `npm test` no.
- La sintaxis de boundaries cambia entre versiones mayores → los tests de arquitectura lo detectan.
- `glob` y `minimatch` tienen overrides en `package.json` para usar versiones corregidas. Quitarlos cuando Jest y Testcontainers actualicen sus dependencias.
- Riesgos resueltos al implementar: el error del parser de Express sí llega al filtro (cubierto por e2e), y `DATABASE_URL` llega a los tests gracias a `--runInBand`.

## Migration Plan

No aplica: es el primer código del repositorio.

## Open Questions

- **Flyway** como estándar de migraciones de Paideia, en un cambio propio. A favor: SQL revisable por un DBA, la misma herramienta en cualquier lenguaje, ejecución como job de despliegue. En contra: se pierde `migration:generate`, las versiones globales exigen timestamps por contexto, los tests necesitarían un contenedor `flyway/flyway`, y hay que verificar si acepta comodines en `locations`.
- **ArchUnitTS** en `add-courses-context`, como complemento de boundaries: ciclos, convenciones de nombres y reglas sobre el código real.
- **Liveness y readiness** por separado, cuando haya un orquestador concreto.
