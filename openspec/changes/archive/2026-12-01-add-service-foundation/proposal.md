# Proposal

## Why

El template de servicios backend de Paideia no tiene código. Cada servicio nuevo necesita partir de una base que ya cumpla las reglas del proyecto: configuración validada al arrancar, esquema gestionado solo con migraciones, un formato de error HTTP uniforme y reglas de capas que se verifiquen solas. Esta base tiene que existir antes que el primer bounded context de ejemplo (`courses`), que se construirá sobre ella.

## What Changes

- Proyecto NestJS 12 sobre Node 24 LTS, con TypeScript 6 en modo strict, Jest, ESLint 10 (flat config) y Prettier, gestionado con npm.
- Configuración por variables de entorno, validada al arrancar: el servicio no inicia si falta una variable requerida o si tiene un formato inválido. Se incluye un `.env.example`.
- Conexión a PostgreSQL con TypeORM, sin `synchronize`. Se agregan el data source para el CLI de migraciones y scripts npm para generar, ejecutar y revertir migraciones.
- Endpoint `GET /health`, que informa si el servicio puede atender solicitudes, incluido el acceso a la base de datos.
- Formato uniforme de error HTTP según RFC 9457 (`application/problem+json`), con las extensiones `code` y `errors`, para los errores 400 (validación), 404 (ruta inexistente) y 500 (error inesperado). Un 500 nunca expone detalles internos.
- Verificación automática de las reglas de dependencia entre capas y entre bounded contexts dentro de `npm run lint`.
- Infraestructura de pruebas en tres niveles: unitarias sin base de datos, y de integración y e2e contra un PostgreSQL efímero, cuyo esquema se crea con las migraciones reales.
- PostgreSQL local para desarrollo, con Docker Compose (`compose.yaml`, el nombre de archivo estándar de la Compose Specification).
- Documentar en `openspec/config.yaml` que las capacidades transversales se agrupan en `specs/platform/`.

## Capabilities

### New Capabilities
- `platform/configuration`: validación de la configuración del servicio al arrancar y comportamiento ante una configuración ausente o inválida.
- `platform/health`: endpoint que informa si el servicio está en condiciones de atender solicitudes, incluido el estado de la base de datos.
- `platform/http-errors`: contrato de las respuestas de error del adaptador REST (formato RFC 9457, códigos HTTP, extensiones `code` y `errors`, sin filtrar detalles internos).

### Modified Capabilities
Ninguna. Es el primer cambio del proyecto y no hay specs existentes.

## Bounded contexts y capas

- **Bounded contexts:** ninguno. El cambio no crea `courses` ni `enrollments`.
- **Capas:** solo infraestructura transversal: arranque de la aplicación, configuración, persistencia, health y manejo de errores del adaptador REST. Se crea la estructura `src/modules/` vacía, que las reglas de capas ya cubren. No hay código de `domain` ni de `application`.
- **`src/shared`:** no se crea en este cambio.

## Fuera de alcance

- El kernel compartido (`src/shared`): nace en `add-courses-context`, a partir de lo que `courses` necesite.
- Cualquier bounded context, entidad de dominio, caso de uso o evento.
- La traducción de errores de dominio a HTTP (llega con el primer bounded context).
- Autenticación y autorización.
- Pipeline de CI.
- Logging estructurado y observabilidad (métricas, trazas).
- Imagen Docker de producción y despliegue.

## Impact

- **Código nuevo:** proyecto NestJS completo en la raíz del repositorio (`package.json`, `tsconfig*.json`, `src/`, `test/`).
- **API:** se agrega `GET /health`. Todas las respuestas de error pasan a `application/problem+json`.
- **Dependencias de ejecución:** NestJS (`@nestjs/core`, `@nestjs/platform-express`, `@nestjs/typeorm`, `@nestjs/terminus`), TypeORM, `pg`, zod, class-validator y class-transformer (para el `ValidationPipe`).
- **Dependencias de desarrollo:** TypeScript, ts-node (CLI de migraciones), Jest con ts-jest, supertest, Testcontainers (`@testcontainers/postgresql`), ESLint 10 con typescript-eslint, eslint-plugin-boundaries y Prettier.
- **Entorno de desarrollo:** para desarrollar y para correr los tests de integración y e2e se necesita Docker.
- **OpenSpec:** se inaugura `openspec/specs/platform/` y se agrega una línea a `openspec/config.yaml`.
