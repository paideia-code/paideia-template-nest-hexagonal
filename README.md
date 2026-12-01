# paideia-template-nest-hexagonal

Template base para servicios backend de Paideia: **NestJS con arquitectura hexagonal y DDD estratégico y táctico**.

![Node](https://img.shields.io/badge/node-24-339933?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/typescript-strict-3178C6?logo=typescript&logoColor=white)
![NestJS](https://img.shields.io/badge/nestjs-12-E0234E?logo=nestjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/postgresql-typeorm-4169E1?logo=postgresql&logoColor=white)
![Jest](https://img.shields.io/badge/tests-jest%20%2B%20testcontainers-C21325?logo=jest&logoColor=white)

- [Inicio rápido](#inicio-rápido)
- [Arquitectura](#arquitectura)
- [Ejemplo: el contexto `courses`](#ejemplo-el-contexto-courses)
- [Scripts](#scripts)
- [Base de datos y migraciones](#base-de-datos-y-migraciones)
- [Tests](#tests)
- [Documentación](#documentación)

## Inicio rápido

Requisitos: [Volta](https://volta.sh) (fija Node 24) y Docker.

```bash
npm install
cp .env.example .env          # las variables del entorno tienen prioridad sobre .env
docker compose up -d --wait   # PostgreSQL en localhost:5432
npm run migration:run
npm run start:dev             # http://localhost:3000/health
```

> [!NOTE]
> El servicio no arranca si la configuración es inválida. El error nombra cada variable con problemas, sin mostrar su valor.

## Arquitectura

Cada bounded context es un hexágono de tres capas. Las dependencias apuntan siempre hacia el dominio:

```mermaid
flowchart LR
    client([Cliente HTTP]) --> inbound

    subgraph context ["modules/&lt;context&gt;"]
        direction LR
        subgraph infrastructure
            inbound[Controlador]
            outbound[Repositorio TypeORM]
        end
        subgraph application
            useCases[Casos de uso]
            ports{{Puertos}}
        end
        domain[(Dominio)]
    end

    inbound --> useCases
    useCases --> domain
    useCases --> ports
    outbound -. implementa .-> ports
    outbound --> db[(PostgreSQL)]
```

```
src/
├── main.ts, app.module.ts    arranque y raíz de composición
├── platform/                 configuración, base de datos, health y borde HTTP (errores, validación)
├── shared/                   building blocks técnicos (bases de errores), sin conceptos de negocio
└── modules/<context>/
    ├── domain/               modelo de dominio, sin dependencias externas
    ├── application/          casos de uso y puertos, sin NestJS ni TypeORM
    └── infrastructure/       controladores, persistencia y wiring de NestJS
```

| Capa             | Puede importar                                   | No puede importar                  |
| ---------------- | ------------------------------------------------ | ---------------------------------- |
| `domain`         | su propio dominio, `shared`                      | paquetes npm, módulos de Node      |
| `application`    | su dominio y su aplicación, `shared`             | paquetes npm, módulos de Node      |
| `infrastructure` | todo su contexto, `shared`, `platform`, paquetes | otros bounded contexts             |
| `shared`         | `shared`                                         | `@nestjs/*`, `platform`, `modules` |
| `platform`       | `platform`, `shared`, paquetes                   | `modules`                          |

`npm run lint` hace cumplir estas reglas con `eslint-plugin-boundaries`.

## Ejemplo: el contexto `courses`

Una plataforma de cursos online: un instructor arma un curso (secciones y lecciones), lo publica y, más adelante, lo archiva.

```
src/modules/courses/
├── domain/                   Course (raíz del agregado), Section, Lesson, value objects, estados y errores
├── application/
│   ├── ports/                CourseRepository, IdGenerator
│   ├── course-output.ts      CourseOutput: lo que devuelven los casos de uso, en vez del agregado
│   └── use-cases/            un caso de uso por operación (CreateCourse, PublishCourse, ...)
└── infrastructure/
    ├── http/                 CoursesController y schemas zod de entrada
    ├── persistence/          entidades ORM, mapper y TypeOrmCourseRepository
    └── courses.module.ts     registra los casos de uso con sus adaptadores
```

Ciclo de vida de un curso: `DRAFT` → `PUBLISHED` → `ARCHIVED`, solo hacia adelante. Publicar exige al menos una lección, y un curso archivado es de solo lectura.

### API

| Método   | Ruta                                                 | Caso de uso         |
| -------- | ---------------------------------------------------- | ------------------- |
| `POST`   | `/courses`                                           | `CreateCourse`      |
| `GET`    | `/courses?status=`                                   | `ListCourses`       |
| `GET`    | `/courses/:id`                                       | `GetCourse`         |
| `PATCH`  | `/courses/:id`                                       | `EditCourseDetails` |
| `PUT`    | `/courses/:id/price`                                 | `ChangeCoursePrice` |
| `POST`   | `/courses/:id/sections`                              | `AddSection`        |
| `POST`   | `/courses/:id/sections/:sectionId/lessons`           | `AddLesson`         |
| `DELETE` | `/courses/:id/sections/:sectionId/lessons/:lessonId` | `RemoveLesson`      |
| `POST`   | `/courses/:id/publish`                               | `PublishCourse`     |
| `POST`   | `/courses/:id/archive`                               | `ArchiveCourse`     |

<details>
<summary>Ejemplo con curl</summary>

```bash
# Crear un borrador
curl -s -X POST localhost:3000/courses -H 'content-type: application/json' \
  -d '{"title":"Introducción a DDD","price":{"amount":19.99,"currency":"USD"}}'
# -> 201 { "id": "<course>", "status": "DRAFT", "sections": [], ... }

# Armar el temario
curl -s -X POST localhost:3000/courses/<course>/sections -H 'content-type: application/json' -d '{"title":"Fundamentos"}'
curl -s -X POST localhost:3000/courses/<course>/sections/<section>/lessons -H 'content-type: application/json' \
  -d '{"title":"Qué es un agregado","durationMinutes":12}'

# Publicar (422 si el curso no tiene lecciones) y listar el catálogo
curl -s -X POST localhost:3000/courses/<course>/publish
curl -s 'localhost:3000/courses?status=PUBLISHED'
```

</details>

> [!TIP]
> Para Postman, importa [`docs/postman/courses.postman_collection.json`](docs/postman/courses.postman_collection.json). Trae un request por caso de uso y ejemplos de cada error. Ejecutada en orden con el Collection Runner, pasa los ids de un request al siguiente.

### Errores

Todas las respuestas de error usan el formato por defecto de NestJS: `{ statusCode, message, error }`.

| Código | Cuándo                                  | Origen                                  |
| ------ | --------------------------------------- | --------------------------------------- |
| `400`  | La solicitud no tiene la forma esperada | `ZodValidationPipe`; nombra cada campo  |
| `404`  | El recurso no existe                    | `NotFoundError` del dominio             |
| `422`  | La solicitud viola una regla de negocio | `DomainError` del dominio               |
| `500`  | Error inesperado                        | Mensaje genérico, sin detalles internos |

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

## Base de datos y migraciones

- Las migraciones viven en `src/platform/database/migrations/`.
- Las entidades de persistencia llevan el sufijo `*.orm-entity.ts`. El CLI de migraciones las encuentra por ese sufijo, y el servicio las carga porque cada bounded context las registra con `TypeOrmModule.forFeature`.
- El esquema nunca se sincroniza ni se migra al arrancar: solo cambia con `npm run migration:run`.

## Tests

| Tipo      | Dónde              | Qué cubre                                                     |
| --------- | ------------------ | ------------------------------------------------------------- |
| Unitarios | `src/**/*.spec.ts` | Agregado, value objects y casos de uso, con dobles en memoria |
| E2E       | `test/e2e/`        | Cada escenario de las specs, contra la API y una base real    |

Los tests e2e levantan su propio PostgreSQL con [Testcontainers](https://testcontainers.com) y aplican las migraciones reales; no usan la base de `compose.yaml`.

## Documentación

| Documento                                      | Contenido                                                           |
| ---------------------------------------------- | ------------------------------------------------------------------- |
| [`docs/domain.md`](docs/domain.md)             | Subdominios, lenguaje ubicuo y context map                          |
| [`docs/diagrams/`](docs/diagrams/)             | Diagramas PlantUML: modelo de dominio, ciclo de vida y arquitectura |
| [`openspec/specs/`](openspec/specs/)           | Specs vigentes del comportamiento del servicio                      |
| [`openspec/config.yaml`](openspec/config.yaml) | Convenciones del proyecto                                           |
