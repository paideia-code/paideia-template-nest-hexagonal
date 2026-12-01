# Tasks

## 1. Building blocks y errores HTTP

- [x] 1.1 Crear `src/shared/domain-error.ts` y `src/shared/not-found-error.ts` (D2). Verificar con `npm run build` y `npm run lint`.
- [x] 1.2 Crear `src/platform/http/domain-error.filter.ts` y `http.module.ts` (filtro global, D2), e importar `HttpModule` en `AppModule`. Verificar con un test unitario del filtro: `DomainError` da 422, `NotFoundError` da 404 y un `Error` cualquiera da 500 sin su mensaje.
- [x] 1.3 Crear `src/platform/http/zod-validation.pipe.ts` (D3). Verificar con un test unitario: una entrada válida pasa y una inválida lanza `BadRequestException` nombrando cada campo.

## 2. Dominio de courses

- [x] 2.1 Crear los value objects `CourseTitle`, `Money` y `LessonDuration`, los tipos de id y sus errores (D4). Verificar con tests unitarios de cada regla de specs/courses/authoring (título vacío o de 121 caracteres, monto negativo o con tres decimales, moneda inválida, duración 0).
- [x] 2.2 Crear `Section`, `Lesson` y el agregado `Course` con `create`, `rename`, `describe`, `changePrice`, `addSection`, `addLesson` y `removeLesson` (D1). Verificar con tests unitarios: el temario conserva el orden, y una sección o lección inexistente lanza su `NotFoundError`.
- [x] 2.3 Agregar a `Course` la máquina de estados (`publish`, `archive`) y las reglas de edición por estado (D1). Verificar con tests unitarios de cada escenario de specs/courses/lifecycle: publicar sin lecciones, transiciones ilegales, quitar la última lección estando publicado y editar un curso archivado.

## 3. Aplicación de courses

- [x] 3.1 Crear los puertos `CourseRepository` e `IdGenerator` y sus dobles en memoria para tests (D5, D6). Verificar con `npm run build`.
- [x] 3.2 Crear los casos de uso de D7, que devuelven `CourseOutput` (D8). Verificar con tests unitarios con los dobles en memoria: crear, un comando por cada método del agregado, `CourseNotFoundError` para un id desconocido, y `ListCourses` filtrando por estado.

## 4. Infraestructura de courses

- [x] 4.1 Crear las entidades ORM (`*.orm-entity.ts`), el mapper y `TypeOrmCourseRepository` (D6). Generar la migración con `npm run migration:generate` y revisarla. Verificar con `npm run migration:run` y `npm run migration:revert` contra la base de `compose.yaml`.
- [x] 4.2 Crear `UuidIdGenerator`, los schemas zod de entrada, `CoursesController` con las rutas de las specs, y `CoursesModule` registrado en `AppModule` (D7). Verificar con `npm run build` y `npm run lint`, sin violaciones de capas.
- [x] 4.3 E2E de specs/courses/authoring en `test/e2e/courses-authoring.e2e-spec.ts`. Verificar con `npm run test:e2e`.
- [x] 4.4 E2E de specs/courses/lifecycle en `test/e2e/courses-lifecycle.e2e-spec.ts`. Verificar con `npm run test:e2e`.
- [x] 4.5 E2E de specs/courses/catalog en `test/e2e/courses-catalog.e2e-spec.ts`: el orden del temario, el id inexistente o con formato inválido y el filtro por estado. Verificar con `npm run test:e2e`.
- [x] 4.6 E2E de specs/platform/http-errors en `test/e2e/http-errors.e2e-spec.ts`: 400 nombrando campos, 422, 404 y 500 sin detalle con la base detenida, como en el e2e de health. Verificar con `npm run test:e2e`.

## 5. Documentación del dominio

- [x] 5.1 Actualizar `docs/domain.md`:
  - Cursos como subdominio core, con el porqué;
  - el lenguaje ubicuo de `courses` (curso, borrador, publicado, archivado, temario, sección, lección, precio y publicar);
  - una nota sobre la posible separación futura entre autoría y catálogo.

  Verificar que cada término coincida con los nombres del código y que no queden _por decidir_ de `courses`.
- [x] 5.2 Actualizar el `README.md` con la estructura de `src/modules/courses` y un ejemplo de uso de la API. Verificar que los comandos del ejemplo funcionen contra `npm run start:dev`.

## 6. Verificación final

- [x] 6.1 Verificar que pasan `npm run build`, `npm run lint`, `npx prettier --check .`, `npm test` y `npm run test:e2e`.

## Workflow follow-up

- Verificar el change (`/openspec-verify-change`), archivarlo y hacer el commit (lo hace el usuario).
