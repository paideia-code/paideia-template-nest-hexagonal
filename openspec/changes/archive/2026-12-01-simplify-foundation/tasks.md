# Tasks

## 1. Configuración

- [x] 1.1 Reemplazar `src/platform/config/*` por `config.ts` y `config.module.ts` según D1. Antes, confirmar que `process.loadEnvFile` no sobrescribe variables ya definidas. Verificar con `npm run build`.
- [x] 1.2 Actualizar `main.ts`, `database/data-source.ts` y `database.module.ts` para usar la nueva configuración. Verificar que `npm run start` sin `DATABASE_URL` y con `PORT=abc` termina con código 1 y nombra las variables sin mostrar valores.
- [x] 1.3 Un `config.spec.ts` con los escenarios de specs/platform/configuration (requerida ausente, formato inválido, valor por defecto de `PORT`, sin exponer valores). Borrar los specs anteriores. Verificar con `npm test`.
- [x] 1.4 Revisar que `.env.example` siga listando todas las variables. Verificar comparándolo con el schema.

## 2. Base de datos

- [x] 2.1 Unir `database-options.ts` y `database.module.ts` en un archivo, con una sola carpeta de migraciones (`src/platform/database/migrations`) y entidades `src/**/*.orm-entity.ts`. Borrar los `*.int-spec.ts`. Verificar con `npm run build` y `npm run migration:run` contra la base de `compose.yaml`.

## 3. Health

- [x] 3.1 Reescribir `src/platform/health` según D2 y quitar `health-data-source.ts`. Verificar con `npm run build`.

## 4. Errores HTTP

- [x] 4.1 Borrar `src/platform/http/` y su import en `app.module.ts` según D3. Verificar con `npm run build`.

## 5. Tests e2e

- [x] 5.1 Crear `test/jest-e2e.config.ts`, `test/e2e/setup.ts` y `test/e2e/teardown.ts` según D5, y dejar `jest.config.ts` solo con unitarios. Borrar `test/support`, `test/process` y `test/e2e/http-errors.e2e-spec.ts`. Verificar que `npm test` corre solo unitarios.
- [x] 5.2 Reescribir `test/e2e/health.e2e-spec.ts` con los escenarios 200 y 503 de specs/platform/health, y comprobar que el cuerpo no contiene `DATABASE_URL`. Verificar con `npm run test:e2e`.

## 6. Reglas de arquitectura

- [x] 6.1 Simplificar `eslint.config.mjs` según D4 y borrar `test/architecture`. Verificar que `npm run lint` pasa, y que un import temporal de `@nestjs/common` en un archivo de `src/shared` falla (luego borrarlo).

## 7. Dependencias y scripts

- [x] 7.1 Desinstalar `@nestjs/terminus`, `class-validator` y `class-transformer`, ajustar los scripts de `package.json` (`test`, `test:e2e`, quitar `test:integration` y `test:all`) y `tsconfig.build.json`. Verificar con `npm run build`, `npm run lint`, `npm test` y `npm run test:e2e`.

## 8. Proceso y documentación

- [x] 8.1 Reducir `openspec/config.yaml`: quitar la sección y la regla de diagramas, la mención a `test/architecture` y el nivel de integración, y condensar el resto. Verificar con `openspec validate simplify-foundation`.
- [x] 8.2 Borrar `docs/diagrams/`. Verificar que nada lo referencia (`grep -r diagrams`).
- [x] 8.3 Reescribir `README.md` en una página: stack, estructura, puesta en marcha, scripts y tests. Verificar que los comandos documentados existen en `package.json`.
- [x] 8.4 Agregar DDD estratégico a `openspec/config.yaml` (sección propia, aclaración de `src/shared`, reglas de proposal y tasks) y crear `docs/domain.md` con subdominios, lenguaje ubicuo y context map por completar. Verificar con `openspec validate simplify-foundation --strict` y `prettier --check`.

## Workflow follow-up

- Al archivar, eliminar `openspec/specs/platform/http-errors/` si queda sin requisitos (ver design.md, Migration Plan).
- Actualizar la memoria de decisiones pendientes de `add-courses-context`: se suman el formato de errores y la librería de validación de DTOs.
