# paideia-template-nest-hexagonal

Template base para servicios backend de Paideia: NestJS con arquitectura hexagonal y DDD estratégico y táctico.

**Stack:** Node 24 (fijado con [Volta](https://volta.sh)), TypeScript strict, NestJS 12, PostgreSQL con TypeORM, Jest, ESLint y Prettier.

## Estructura

```
src/
  main.ts, app.module.ts   arranque y raíz de composición
  platform/                configuración, base de datos y health
  shared/                  kernel compartido entre bounded contexts
  modules/<context>/
    domain/                modelo de dominio, sin dependencias externas
    application/           casos de uso, sin NestJS ni TypeORM
    infrastructure/        controladores, persistencia y wiring de NestJS
```

`npm run lint` verifica las reglas entre capas. Las convenciones del proyecto están en `openspec/config.yaml`, y los subdominios, el lenguaje ubicuo y el context map, en [docs/domain.md](docs/domain.md).

## Puesta en marcha

Requisitos: Volta y Docker.

```bash
npm install
cp .env.example .env          # las variables del entorno tienen prioridad sobre .env
docker compose up -d --wait   # PostgreSQL en localhost:5432
npm run migration:run
npm run start:dev             # http://localhost:3000/health
```

El servicio no arranca si la configuración es inválida; el error nombra cada variable sin mostrar su valor.

## Scripts

| Script                                          | Qué hace                                               |
| ----------------------------------------------- | ------------------------------------------------------ |
| `npm run start:dev`                             | Inicia el servicio en modo watch                       |
| `npm run build` / `npm run start:prod`          | Compila a `dist/` / inicia el servicio compilado       |
| `npm run lint` / `npm run format`               | ESLint (incluye reglas de capas) / Prettier            |
| `npm test`                                      | Tests unitarios (`src/**/*.spec.ts`)                   |
| `npm run test:e2e`                              | Tests e2e (`test/e2e/`), requiere Docker               |
| `npm run migration:generate -- <ruta>/<Nombre>` | Genera una migración a partir de las entidades         |
| `npm run migration:create -- <ruta>/<Nombre>`   | Crea una migración vacía                               |
| `npm run migration:run` / `migration:revert`    | Aplica las migraciones pendientes / revierte la última |

Las migraciones viven en `src/platform/database/migrations/` y las entidades de persistencia se detectan por el sufijo `*.orm-entity.ts`. El esquema nunca se sincroniza ni se migra al arrancar.

Los tests e2e levantan su propio PostgreSQL con [Testcontainers](https://testcontainers.com) y aplican las migraciones reales; no usan la base de `compose.yaml`.
