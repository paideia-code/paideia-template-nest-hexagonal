# paideia-template-nest-hexagonal

Template base para nuevos servicios backend de Paideia y proyecto de referencia de arquitectura hexagonal con DDD táctico sobre NestJS.

## Stack

- Node 24 LTS (fijado con [Volta](https://volta.sh) en `package.json`) y npm
- NestJS 12 sobre Express
- TypeScript 6 en modo `strict`
- PostgreSQL con TypeORM
- Jest con ts-jest
- ESLint con typescript-eslint, y Prettier

Los paquetes de NestJS 12 son solo ESM. Este proyecto es CommonJS y los carga con `require(esm)`, que dentro de Jest requiere Node 24.9 o superior.

## Arquitectura

```
src/
  main.ts           arranque de la aplicación
  app.module.ts     raíz de composición
  platform/         infraestructura transversal (configuración, base de datos, health, errores HTTP)
  shared/           kernel compartido entre bounded contexts
  modules/<context>/
    domain/         modelo de dominio, sin dependencias de frameworks
    application/    casos de uso, sin dependencias de NestJS ni TypeORM
    infrastructure/ adaptadores: controladores, persistencia, wiring de NestJS
```

Las decisiones y reglas de arquitectura están en `openspec/config.yaml` y en los cambios de `openspec/changes/`. Los diagramas están en `docs/diagrams/`.

## Scripts

| Script               | Qué hace                                          |
| -------------------- | ------------------------------------------------- |
| `npm run build`      | Compila a `dist/`                                 |
| `npm run start`      | Inicia el servicio                                |
| `npm run start:dev`  | Inicia el servicio en modo watch                  |
| `npm run start:prod` | Inicia el servicio compilado (`node dist/main`)   |
| `npm run lint`       | Ejecuta ESLint sobre todo el repositorio          |
| `npm run format`     | Formatea el código con Prettier                   |
| `npm test`           | Ejecuta los tests unitarios (ver [Tests](#tests)) |

## Entorno local

Requisitos: [Volta](https://volta.sh) (instala la versión de Node y npm fijada en `package.json`) y Docker.

```bash
npm install
cp .env.example .env          # configuración local; .env no se versiona
docker compose up -d --wait   # PostgreSQL 18 en localhost:5432
npm run migration:run         # aplica las migraciones pendientes
npm run start:dev             # http://localhost:3000
```

La configuración se lee de variables de entorno, con `.env` como respaldo: una variable ya definida en el proceso tiene prioridad sobre el archivo. `.env.example` documenta cada variable. El servicio no arranca si falta una variable requerida o si alguna es inválida, y el mensaje nombra cada variable y el motivo, sin mostrar su valor.

## Migraciones

El esquema de la base de datos solo cambia mediante migraciones de TypeORM: el servicio nunca sincroniza el esquema ni ejecuta migraciones al arrancar.

Cada bounded context es dueño de sus entidades de persistencia y de sus migraciones:

| Qué                        | Dónde                                                          |
| -------------------------- | -------------------------------------------------------------- |
| Entidades de persistencia  | `src/modules/<context>/infrastructure/**/*.orm-entity.ts`      |
| Migraciones de un contexto | `src/modules/<context>/infrastructure/persistence/migrations/` |
| Migraciones transversales  | `src/platform/database/migrations/`                            |

| Script                                          | Qué hace                                                           |
| ----------------------------------------------- | ------------------------------------------------------------------ |
| `npm run migration:generate -- <ruta>/<Nombre>` | Genera una migración comparando las entidades con la base de datos |
| `npm run migration:create -- <ruta>/<Nombre>`   | Crea una migración vacía para escribirla a mano                    |
| `npm run migration:run`                         | Aplica las migraciones pendientes                                  |
| `npm run migration:revert`                      | Revierte la última migración aplicada                              |

Ejemplo: `npm run migration:generate -- src/modules/courses/infrastructure/persistence/migrations/CreateCourses`.

Los scripts usan la misma configuración que el servicio (incluido `.env`), definida en `src/platform/database/data-source.ts`.

## Tests

| Nivel              | Archivos                                   | Base de datos | Script                     |
| ------------------ | ------------------------------------------ | ------------- | -------------------------- |
| Unitario           | `src/**/*.spec.ts`, junto al código        | no            | `npm test`                 |
| Arquitectura       | `test/architecture/**/*.spec.ts`           | no            | `npm test`                 |
| Proceso (arranque) | `test/process/**/*.spec.ts`                | no            | `npm test`                 |
| Integración        | `src/**/*.int-spec.ts`, junto al adaptador | sí            | `npm run test:integration` |
| E2E (API REST)     | `test/e2e/**/*.e2e-spec.ts`                | sí            | `npm run test:e2e`         |

`npm run test:all` ejecuta todos los niveles.

- `domain` y `application` se prueban con tests unitarios, sin base de datos, usando implementaciones en memoria de los puertos.
- Los tests de integración y e2e necesitan Docker encendido, pero no la base de `compose.yaml`. Cada corrida levanta su propio PostgreSQL con [Testcontainers](https://testcontainers.com), crea el esquema con las migraciones reales (`npm run migration:run`) y lo detiene al terminar. Por eso esos tests corren en serie (`--runInBand`).
- Para empezar cada test con la base vacía, `truncateAllTables` de `test/support/database.ts` vacía todas las tablas salvo la de migraciones.
- Los tests de arquitectura verifican que el lint aplique las reglas de capas: ejecutan ESLint sobre `test/architecture/fixtures/`, que imita `src/` con archivos que respetan cada regla y otros que la rompen a propósito.
