# Proposal

## Why

`add-service-foundation` dejó unas 2.800 líneas para un servicio que solo expone `GET /health`. Gran parte cubre casos borde que hoy nadie necesita y hace que el template cueste leerlo y extenderlo. Conviene simplificarlo antes de construir el primer bounded context (courses) sobre esta base.

## What Changes

- Configuración en un solo archivo: schema de zod y carga de `.env` con la API nativa de Node. Los mensajes de error de zod reemplazan a los escritos a mano.
- `GET /health` pasa a ser un controlador propio que consulta la base de datos. Se eliminan `@nestjs/terminus`, el pool dedicado y el límite de tiempo propio.
- **BREAKING**: se elimina el formato Problem Details y la validación global de DTOs (`class-validator`, `class-transformer`). La API vuelve al formato de error por defecto de NestJS hasta que courses defina el suyo.
- Se mantiene `eslint-plugin-boundaries` con las mismas políticas entre capas. Se eliminan las reglas `no-unknown-*`, los fixtures y `test/architecture`.
- Tests en dos niveles: unitarios (`npm test`) y e2e con un Testcontainers simplificado (`npm run test:e2e`). Se eliminan el nivel de integración, el test de arranque del proceso y `truncateAllTables`.
- Proceso y documentación: `openspec/config.yaml` más corto y sin la regla de diagramas obligatorios, sin `docs/diagrams/`, y un README de una página.
- El proyecto pasa a cubrir también DDD estratégico: `openspec/config.yaml` agrega subdominios, lenguaje ubicuo, context map y patrones de relación, y aclara que `src/shared` no es un Shared Kernel. Se crea `docs/domain.md` como documento vivo del dominio.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `platform/configuration`: el requisito de formato inválido se reemplaza por uno que ya no rechaza un puerto en notación no decimal.
- `platform/health`: se elimina el requisito de respuesta acotada en el tiempo.
- `platform/http-errors`: se eliminan todos sus requisitos.

## Impact

- Bounded contexts: ninguno (`src/modules` sigue vacío). Capas: solo `src/platform` y la raíz de composición (`main.ts`, `app.module.ts`).
- Dependencias que salen: `@nestjs/terminus`, `class-validator`, `class-transformer`.
- Tooling: `eslint.config.mjs`, `jest.config.ts`, scripts de `package.json`, `test/`.
- Documentación: `README.md`, `openspec/config.yaml`, `docs/diagrams/`.

## Fuera de alcance

- Formato de errores de la API y traducción de errores de dominio a HTTP: se deciden en `add-courses-context`.
- Elegir la librería de validación de DTOs: también en `add-courses-context`.
- Separar las sondas de liveness y readiness, y Flyway (siguen diferidos).
- Modificar el change archivado `add-service-foundation`.
