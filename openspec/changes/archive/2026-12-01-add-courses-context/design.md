# Design

## Context

Ver proposal.md (Why) y las specs de `courses/*` y `platform/http-errors`. Restricciones que dan forma al diseño (`openspec/config.yaml` y `eslint.config.mjs`):

- `domain`, `application` y `src/shared` no importan paquetes npm ni módulos de Node, ni siquiera `node:crypto`.
- `src/shared` no puede importar `@nestjs/*`. Lo que depende de NestJS va en `src/platform`.
- Solo `infrastructure` importa `src/platform`, y `src/platform` no importa `src/modules`.

## Goals / Non-Goals

**Goals:**
- Que el agregado `Course` se pueda testear sin NestJS ni base de datos.
- Que cada regla de negocio exista en un solo lugar del dominio.

**Non-Goals:**
- Un modelo de lectura separado (CQRS). Las consultas usan el mismo repositorio.
- Control de concurrencia (ver Risks).

## Estructura

```
src/shared/
  domain-error.ts            DomainError (abstracta, con code)
  not-found-error.ts         NotFoundError (abstracta)
src/platform/http/
  domain-error.filter.ts     filtro global: DomainError -> 422, NotFoundError -> 404
  zod-validation.pipe.ts     schema.safeParse -> 400
  http.module.ts             registra el filtro (APP_FILTER)
src/modules/courses/
  domain/                    Course (raíz), Section, Lesson, VOs, CourseStatus, errores
  application/
    ports/                   CourseRepository, IdGenerator
    course-output.ts         CourseOutput (lo que devuelven los casos de uso) y toCourseOutput
    use-cases/               un caso de uso por comando o consulta
  infrastructure/
    persistence/             entidades ORM, mapper, TypeOrmCourseRepository
    http/                    CoursesController, schemas zod de entrada
    uuid-id-generator.ts
    courses.module.ts
src/platform/database/migrations/<timestamp>-CreateCourses.ts
```

## Decisions

### 1. El agregado `Course` contiene el temario
`Course` es la raíz; `Section` y `Lesson` son entidades internas, con identidad local, a las que solo se llega por métodos de `Course`: `addSection`, `addLesson`, `removeLesson`, `rename`, `describe`, `changePrice`, `publish` y `archive`. Cada método primero verifica que el estado permita editar y luego el invariante. El invariante "PUBLISHED implica al menos una lección" se revisa en `publish()` y en `removeLesson()`. `Section` es inmutable: `withLesson` y `withoutLesson` devuelven una sección nueva que `Course` reemplaza en su temario, así que nadie puede cambiar el temario sin pasar por la raíz.
- Descartado: un curso sin temario. La regla de publicación quedaría sin datos que proteger.
- Descartado: el temario en otro contexto. Exigiría consistencia eventual desde el primer cambio.

### 2. Errores de dominio como excepciones tipadas
`DomainError` y `NotFoundError` en `src/shared`, con un `code` estable. El dominio lanza subclases con nombres del lenguaje ubicuo:
- `CourseWithoutContentError`, `InvalidCourseTransitionError`, `ArchivedCourseError`, `InvalidCourseTitleError`, `InvalidPriceError` e `InvalidLessonDurationError`, que extienden `DomainError`;
- `CourseNotFoundError`, `SectionNotFoundError` y `LessonNotFoundError`, que extienden `NotFoundError`.

Un filtro global en `platform/http` traduce `DomainError` a `UnprocessableEntityException` y `NotFoundError` a `NotFoundException`. Cualquier otro error pasa al `BaseExceptionFilter` de NestJS, que responde 500 con un mensaje genérico.
- Descartado: `Result<T, E>`. Agrega propagación manual en cada capa, y quien llama casi nunca reacciona distinto según el error.
- Descartado: Problem Details (RFC 9457). Se mantiene el formato por defecto de NestJS por simplicidad.

### 3. Validación de forma con zod en el borde
Cada endpoint declara un schema zod en `infrastructure/http` que solo valida tipos y presencia, por ejemplo `title: z.string()` sin largo mínimo. `ZodValidationPipe(schema)` vive en `platform/http` y responde `BadRequestException` con un mensaje `campo: motivo` por cada problema. Las reglas (largo del título, precio ≥ 0) viven solo en los VOs.
- Descartado: class-validator. Son dos dependencias más y una segunda forma de validar; zod ya valida la configuración.

### 4. Value objects sin clases base
`CourseTitle` (también se usa para el título de las secciones y lecciones), `Money` y `LessonDuration` son clases inmutables con constructor privado y `static create()`, que valida y lanza su error de dominio, más `equals()`. `Money` guarda el monto en centavos (entero) y la moneda. `create(amount, currency)` rechaza montos negativos o con más de dos decimales. Los ids son strings (UUID) envueltos en tipos `CourseId`, `SectionId` y `LessonId`.
- Descartado: bases `Entity` o `ValueObject` en `src/shared`. Con tres VOs todavía no se justifica la abstracción, y el `equals()` genérico por comparación profunda es frágil. `AggregateRoot` llegará con los eventos.

### 5. Identidad generada por un puerto `IdGenerator`
`application/ports/id-generator.ts` define `nextId(): string`. `UuidIdGenerator` en infrastructure usa `randomUUID()`. Los casos de uso piden ids para el curso, las secciones y las lecciones y se los pasan al dominio, así que el agregado tiene identidad desde que nace y los tests usan ids predecibles.
- Descartado: `randomUUID()` en el caso de uso. `application` no puede importar `node:crypto`.
- Descartado: `CourseRepository.nextId()` (Vernon). Sirve para la raíz, pero las secciones y lecciones también necesitan ids.
- Descartado: ids generados por la base de datos. El agregado no tendría identidad antes de guardarse.

### 6. Repositorio del agregado completo con modelo de persistencia separado
Puerto `CourseRepository` con `findById(id)`, `findAll(status?)` y `save(course)`. Adaptador `TypeOrmCourseRepository` con tres entidades ORM (`courses`, `course_sections`, `course_lessons`, con una columna `position` para el orden) y un mapper hacia y desde el dominio. `save()` abre una transacción, hace upsert del curso, borra sus secciones y lecciones y las inserta de nuevo con sus ids. Así la persistencia queda independiente de qué cambió en el agregado. `findById` devuelve `null` si el id no es un UUID, porque PostgreSQL fallaría al compararlo con una columna `uuid`. `CoursesModule` registra sus entidades ORM con `TypeOrmModule.forFeature`, y el servicio usa `autoLoadEntities`. El glob `*.orm-entity.ts` queda solo para el CLI de migraciones: bajo Jest, cargar por glob importa una segunda copia de cada clase sin metadata. El glob se arma relativo al directorio de trabajo porque, en Windows, `tinyglobby` falla si la letra de unidad difiere en mayúscula o minúscula (`C:` vs `c:`).
- Descartado: usar las entidades ORM como modelo de dominio. Acopla las reglas a TypeORM y rompe la regla de capas.
- Descartado: cascadas de TypeORM con `orphanedRowAction`. Es menos explícito y depende de que las relaciones estén cargadas.
- Descartado: unit of work. Cada comando modifica un solo agregado, y la transacción interna del `save()` basta.

### 7. Un caso de uso por operación, en TypeScript puro
`CreateCourse`, `EditCourseDetails`, `ChangeCoursePrice`, `AddSection`, `AddLesson`, `RemoveLesson`, `PublishCourse`, `ArchiveCourse`, `GetCourse` y `ListCourses`. Cada uno es una clase con `execute(input)` que recibe los puertos por constructor. Los comandos siguen siempre el mismo patrón: cargar el curso o lanzar `CourseNotFoundError`, llamar al método del agregado, guardar y devolver un `CourseOutput` (D8). `CoursesModule` los registra con `useFactory` e inyecta los adaptadores por tokens.
- Descartado: un único `CoursesService`. Mezcla operaciones y no hace visible cada caso de uso.

### 8. Los casos de uso devuelven un `CourseOutput`, no el agregado
Todos los casos de uso devuelven el curso completo como `CourseOutput`: datos planos sin comportamiento, el par de los `*Input`. Lo arma `toCourseOutput(course)` en `application`, así que el agregado `Course` no sale de la capa de aplicación: un adaptador no puede llamar `publish()` o `removeLesson()` sin pasar por un caso de uso. Fuera de `application`, solo el repositorio conoce `Course`, porque lo persiste. Hoy `CourseOutput` coincide con la representación de la spec `courses/catalog`, así que el controlador lo responde tal cual. Si la API diverge (renombrar campos, versionar), se agrega un mapper en `infrastructure/http` que parte del `CourseOutput`, no del agregado. El precio se expone como `amount` decimal.
- Descartado: devolver el `Course`. El controlador tendría el agregado vivo y cada adaptador inbound repetiría la traducción desde el dominio.
- Descartado: responder 204 o solo el id (CQRS estricto). El cliente tendría que consultar de nuevo después de cada cambio.

## Risks / Trade-offs

- **[Sin control de concurrencia]** Dos ediciones simultáneas del mismo curso: la última pisa a la primera. → Se acepta en este cambio. Más adelante se agrega una columna `version` y bloqueo optimista en `save()`, que es una lección propia sobre agregados.
- **[Borrar y reinsertar los hijos en cada `save()`]** Escribe más de lo necesario. → Un temario tiene decenas de filas. Si crece, se cambia por un diff sin tocar el puerto.
- **[Cargar el agregado completo para listar]** `findAll` trae los temarios completos. → Es aceptable sin paginación en un template. Un modelo de lectura separado queda como evolución posible.
- **[`CourseTitle` compartido por curso, sección y lección]** Si las reglas de esos títulos divergen, hay que separar el VO. → Se separa cuando el lenguaje lo pida.

## Migration Plan

Migración nueva generada con `npm run migration:generate` y revisada a mano. Rollback con `npm run migration:revert`, que elimina las tres tablas. No hay datos previos que migrar.
