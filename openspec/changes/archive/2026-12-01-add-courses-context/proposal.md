# Proposal

## Why

El template todavía no tiene ningún bounded context: solo plataforma (configuración, base de datos, health). Hace falta un primer contexto real que muestre cómo se escribe un agregado con DDD táctico dentro de la arquitectura hexagonal, y que sirva de base para `enrollments` en el siguiente cambio. Se usa el dominio de la plataforma de cursos online sin cupos de las POCs de Paideia.

## What Changes

- Nuevo bounded context `courses` (`src/modules/courses`, con domain, application e infrastructure): un instructor crea un curso en borrador, edita sus datos y su precio, arma el temario (secciones con lecciones), lo publica y lo archiva.
- El curso es un agregado: `Course` es la raíz y contiene `Section` y `Lesson`. Protege sus invariantes:
  - para publicar, el curso necesita al menos una lección;
  - esa regla se sigue cumpliendo mientras está publicado;
  - un curso archivado es de solo lectura.
- Máquina de estados DRAFT → PUBLISHED → ARCHIVED, solo hacia adelante. Las transiciones ilegales son errores de dominio.
- API REST con comandos del lenguaje del negocio (`/publish`, `/archive`) y consultas de un curso y del listado por estado.
- Building blocks mínimos en `src/shared`: bases `DomainError` y `NotFoundError`.
- En `src/platform/http`:
  - un filtro que traduce `DomainError` a 422 y `NotFoundError` a 404, con el formato de error por defecto de NestJS;
  - un pipe de validación de forma con zod, que responde 400.
- Migración con las tablas del curso, sus secciones y sus lecciones.
- `docs/domain.md`: Cursos clasificado como subdominio core, el lenguaje ubicuo de `courses` y una nota sobre la posible separación entre autoría y catálogo.

## Patrones de DDD que ilustra

- **Agregado e invariantes.** El temario tiene que ser consistente con la regla de publicación en el mismo momento; por eso `Section` y `Lesson` viven dentro de `Course` y solo se modifican a través de él.
- **Invariante vigente, no solo validado en la transición.** Quitar la última lección de un curso publicado rompería la regla, así que también se rechaza.
- **Value objects** (`CourseTitle`, `Money`, `LessonDuration` e identificadores). Las reglas de formato del negocio viven una sola vez, al crear el valor.
- **Máquina de estados en el agregado**, con errores que usan los nombres del lenguaje ubicuo (`CourseWithoutContent`, `InvalidCourseTransition`).
- **Repositorio por agregado**: un puerto en application que guarda y carga el agregado completo. Separa el modelo de dominio del modelo de persistencia.
- **Subdominio core** (estratégico): `courses` diferencia al negocio, así que se modela con el mejor diseño.

## Fuera de alcance

- `enrollments`, los eventos de dominio y de integración y el outbox; quedan para el siguiente cambio.
- Despublicar un curso (PUBLISHED → DRAFT) y reactivar uno archivado.
- Reordenar o quitar secciones y reordenar lecciones.
- Unicidad del título, autores e instructores (identidad), archivos de las lecciones (contexto `content`).
- Formato de errores Problem Details y clases base `Entity`, `ValueObject` y `AggregateRoot`.

## Capabilities

### New Capabilities

- `courses/authoring`: crear un curso, editar su título, descripción y precio, y armar su temario agregando secciones y lecciones o quitando lecciones.
- `courses/lifecycle`: publicar y archivar un curso, y las reglas de edición de cada estado.
- `courses/catalog`: consultar un curso con su temario y listar cursos por estado.
- `platform/http-errors`: traducción de errores a respuestas HTTP: 400 para la forma inválida, 404 para recursos inexistentes, 422 para reglas de negocio violadas y 500 sin detalles internos.

### Modified Capabilities

Ninguna.

## Impact

- **Bounded contexts y capas:** `courses` (domain, application, infrastructure), `src/shared` y `src/platform/http`. Se registra `CoursesModule` en `AppModule`.
- **API:** rutas nuevas bajo `/courses`.
- **Base de datos:** migración nueva (cursos, secciones y lecciones).
- **Dependencias:** ninguna nueva; zod ya está instalado.
