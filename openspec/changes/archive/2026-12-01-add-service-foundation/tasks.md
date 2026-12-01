# Tasks

## 1. Proyecto base

- [x] 1.1 Crear `package.json` con NestJS (sobre Express), TypeScript, Jest con ts-jest y los scripts `build`, `start`, `start:dev`, `lint`, `format` y `test`, fijando Node 24 en `engines` y en Volta. Verificar: `npm install` termina sin errores.
- [x] 1.2 Configurar `tsconfig.json` y `tsconfig.build.json` con `strict: true`, más `src/main.ts` y `src/app.module.ts` mínimos y la carpeta `src/modules/` vacía (con `.gitkeep`). Verificar: `npm run build` genera `dist/main.js` sin errores.
- [x] 1.3 Configurar ESLint 10 (flat config) con typescript-eslint y Prettier. Verificar: `npm run lint` termina sin errores sobre el código existente.
- [x] 1.4 Crear `README.md` en español con el propósito del template, el stack y los scripts npm disponibles. Verificar: cada script mencionado existe en `package.json`.

## 2. Reglas de capas

- [x] 2.1 Configurar eslint-plugin-boundaries con los elementos `domain`, `application`, `infrastructure`, `shared`, `platform` y `app`, con las capturas de `context` y las reglas internas de design.md D6. Verificar: `npm run lint` sigue pasando sobre el código existente.
- [x] 2.2 Configurar la lista de permitidos vacía para paquetes externos en `domain`, `application` y `shared`. Verificar: `npm run lint` sigue pasando.
- [x] 2.3 Crear el árbol de fixtures `test/architecture/fixtures/modules/{sample,other}/...`, excluido del lint normal, con un archivo válido y uno inválido por cada regla de design.md D6. Verificar: `npm run lint` no reporta los fixtures.
- [x] 2.4 Escribir `test/architecture/layer-rules.spec.ts`, que ejecuta ESLint con su API Node sobre los fixtures y comprueba que: (a) `domain` importando `@nestjs/common` da error, (b) `application` importando `typeorm` da error, (c) `modules/sample` importando de `modules/other` da error, (d) `platform` importando de `modules` da error y (e) los fixtures válidos no dan errores. Verificar: `npm test -- architecture` pasa, y falla si se comenta la regla correspondiente.
- [x] 2.5 Actualizar `openspec/config.yaml` para documentar `src/platform/` en la estructura (infraestructura transversal: puede usar NestJS y TypeORM, no importa `modules`) y la agrupación de las specs transversales en `specs/platform/`. Verificar: `openspec validate add-service-foundation` sigue pasando.
- [x] 2.6 Contrastar `docs/diagrams/architecture-overview.puml` con las reglas configuradas y ajustarlo si difiere. Verificar: el diagrama renderiza sin errores en PlantUML y cada flecha corresponde a una dependencia permitida en la configuración de lint.

## 3. Configuración

- [x] 3.1 Definir el esquema zod de `NODE_ENV`, `PORT` y `DATABASE_URL` en `src/platform/config/`, con los defaults y validaciones de design.md D2, y una función de formateo de errores que liste el nombre y el motivo sin los valores. Verificar: tests unitarios en `src/platform/config/*.spec.ts` cubren: variable requerida ausente, puerto no numérico, puerto fuera de rango, URL mal formada, varios errores reportados juntos, mensaje sin el valor de `DATABASE_URL` y `PORT` por defecto 3000.
- [x] 3.2 Registrar `EnvironmentModule`, que valida en un provider factory, y exponer el acceso tipado a la configuración con `EnvironmentService`. Verificar: `npm run build` pasa y un `grep` de `process.env` en `src/` solo encuentra coincidencias en `src/platform/config/` (`data-source.ts` usa `loadEnvironment`).
- [x] 3.3 Hacer que `main.ts` atrape el error de configuración, lo escriba en stderr sin traza y termine con `process.exit(1)`. Verificar: un test que ejecuta `node dist/main.js` sin `DATABASE_URL` comprueba que el código de salida es distinto de 0 y que stderr nombra `DATABASE_URL`.
- [x] 3.4 Crear `.env.example` con todas las variables, indicando cuáles son requeridas y el default de cada opcional. Verificar: un test unitario comprueba que cada clave del esquema aparece en `.env.example`.

## 4. Base de datos y entorno local

- [x] 4.1 Crear `compose.yaml` con el servicio `postgres` (`postgres:18-alpine`), un volumen nombrado y un healthcheck `pg_isready`, coherente con la `DATABASE_URL` de `.env.example`. Verificar: `docker compose up -d` deja el servicio en estado `healthy`.
- [x] 4.2 Crear en `src/platform/database/` la función de opciones compartida y registrar `TypeOrmModule.forRootAsync` con `synchronize: false`, `migrationsRun: false` y los globs de entidades y migraciones de design.md D3. Verificar: con Docker Compose levantado y `.env` copiado de `.env.example`, `npm run start:dev` arranca sin errores.
- [x] 4.3 Crear `src/platform/database/data-source.ts` para el CLI y los scripts `migration:generate`, `migration:create`, `migration:run` y `migration:revert`. Verificar: `npm run migration:run` contra la base de Docker Compose termina sin errores y crea la tabla de migraciones de TypeORM.
- [x] 4.4 Llamar a `enableShutdownHooks` en `main.ts` para cerrar la conexión al terminar. Verificar: detener `npm run start:dev` con Ctrl+C termina el proceso sin errores de conexión abierta.
- [x] 4.5 Agregar al README una sección sobre el entorno local (Docker Compose, `.env`) y las migraciones (cómo generarlas, dónde viven por contexto y cómo ejecutarlas). Verificar: siguiendo la sección desde cero se llega a `npm run start:dev` funcionando.

## 5. Infraestructura de tests de integración y e2e

- [x] 5.1 Configurar los proyectos de Jest (unit, integration y e2e) con sus patrones de archivos y los scripts `test`, `test:integration`, `test:e2e` y `test:all`, de modo que integration y e2e corran con `--runInBand`. Verificar: `npm test` corre solo las suites unitarias y de arquitectura, y funciona con Docker detenido.
- [x] 5.2 Implementar el `globalSetup` y el `globalTeardown` en `test/support/`: levantar `postgres:18-alpine` con Testcontainers, ejecutar `migration:run` como proceso hijo y publicar `DATABASE_URL`. Verificar: un test de integración de prueba se conecta y encuentra la tabla de migraciones.
- [x] 5.3 Implementar en `test/support/` la utilidad que trunca todas las tablas excepto la de migraciones. Verificar: un test de integración inserta una fila en una tabla temporal, llama a la utilidad y comprueba que la tabla quedó vacía.
- [x] 5.4 Agregar al README la sección de tests: niveles, convenciones de nombres (`*.spec.ts`, `*.int-spec.ts`, `*.e2e-spec.ts`), scripts y el requisito de Docker. Verificar: cada script mencionado existe y corre.

## 6. Health

- [x] 6.1 Implementar `HealthController` en `src/platform/health/` con `@nestjs/terminus`, un `pingCheck` de 1500 ms y la respuesta saneada de design.md D4. Verificar: `npm run build` pasa.
- [x] 6.2 Escribir `test/e2e/health.e2e-spec.ts` con los escenarios de `specs/platform/health`: 200 con base disponible; 503 con base caída (contenedor detenido o un puerto sin servidor); 503 en menos de 2000 ms con base que no responde (contenedor pausado con `docker pause`, que mantiene la conexión TCP abierta pero no contesta, y reanudado al terminar el test); y cuerpo sin la `DATABASE_URL` ni trazas. Verificar: `npm run test:e2e -- health` pasa.

## 7. Errores HTTP

- [x] 7.1 Implementar `ProblemDetailsFilter` en `src/platform/http/` con la tabla de correspondencia de design.md D5 y registrarlo con `APP_FILTER`. Verificar: tests unitarios del filtro cubren los casos 400, 404, otra `HttpException` y 500, incluido que el 500 no copie el mensaje original y que lo registre en el log.
- [x] 7.2 Configurar el `ValidationPipe` global con una `exceptionFactory` que produzca la lista `{ field, message }`, con rutas anidadas separadas por puntos. Verificar: un test unitario de la fábrica con un DTO anidado produce `field` igual a `address.street`.
- [x] 7.3 Escribir `test/e2e/http-errors.e2e-spec.ts`, con un controlador de prueba registrado solo en el módulo de test (un endpoint que valida `title` y `capacity` y otro que lanza un error inesperado), que cubra cada escenario de `specs/platform/http-errors`: formato y `Content-Type`, `VALIDATION_FAILED`, `MALFORMED_REQUEST`, `NOT_FOUND` e `INTERNAL_ERROR` sin filtrar datos. Verificar: `npm run test:e2e -- http-errors` pasa. Si `MALFORMED_REQUEST` falla porque el error del parser no llega al filtro, aplicar la mitigación de design.md (Risks) y repetir.

## 8. Verificación integral

- [x] 8.1 Ejecutar `npm run lint`, `npm run build` y `npm run test:all` desde un clon limpio, con `npm ci` y Docker encendido. Verificar: todo pasa sin pasos manuales adicionales.
- [x] 8.2 Ejecutar `openspec validate add-service-foundation --strict`. Verificar: no hay errores ni advertencias.

## 9. Correcciones del code review

Cada corrección empieza con un test que reproduce el hallazgo (rojo).

- [x] 9.1 Exigir que todo archivo de `src/` pertenezca a una capa salvo la raíz de composición (`main.ts`, `app.module.ts`), con `boundaries/no-unknown-files` (según D6). Verificar: fixtures nuevos en `test/architecture` (un archivo suelto en `modules/sample/` y uno sin clasificar que importa un contexto) dan error, y `app.module.ts` de fixtures no.
- [x] 9.2 Exigir host en `DATABASE_URL`. Verificar: `environment.spec.ts` rechaza `postgres:`, `postgres://` y `postgresql:foo`.
- [x] 9.3 Aceptar en `PORT` solo enteros decimales. Verificar: `environment.spec.ts` rechaza `1e3`, `0x50`, `+80`, `80.0` y ` 80 `.
- [x] 9.4 Que un valor vacío en el proceso no oculte el de `.env`. Verificar: caso nuevo en `load-environment.spec.ts`.
- [x] 9.5 Ping de health sobre un data source propio con timeouts cortos y espera acotada en el pool de la aplicación (según D3 y D4). Verificar: e2e con la base pausada; tras 12 sondeos, el pool de la aplicación no tiene conexiones ocupadas.
- [x] 9.6 El filtro registra el error y cierra la respuesta si las cabeceras ya se enviaron. Verificar: test unitario del filtro con `headersSent: true`.
- [x] 9.7 Mantener el mensaje de las `NotFoundException` lanzadas por el código y usar el texto genérico solo para rutas inexistentes. Verificar: tests unitario y e2e.
- [x] 9.8 El filtro solo maneja contextos HTTP y deja pasar los demás. Verificar: test unitario con `getType()` igual a `rpc`.
- [x] 9.9 Detener el contenedor si fallan las migraciones del `globalSetup` e incluir la salida del error. Verificar: con una migración rota, el contenedor no queda corriendo (`docker ps`).
- [x] 9.10 Repetir lint, build, `test:all`, `prettier --check` y `openspec validate --strict`. Verificar: todo pasa.

## Workflow follow-up

- Revisión humana del código y de los artefactos.
- `/openspec-verify-change` para contrastar la implementación con las specs.
- `/openspec-archive-change` para fusionar las specs en `openspec/specs/platform/` y archivar el cambio.
- Commit y PR a cargo de una persona, con el mensaje propuesto por el agente.
