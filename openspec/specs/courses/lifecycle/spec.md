# courses/lifecycle Specification

## Purpose

Define el ciclo de vida de un curso (borrador, publicado y archivado), las transiciones permitidas entre esos estados y lo que se puede editar en cada uno.

## Requirements

### Requirement: Publicar un curso
`POST /courses/:id/publish` SHALL pasar a `PUBLISHED` un curso en `DRAFT` que tenga al menos una lección, y responder 200 con la representación del curso.

#### Scenario: curso con contenido
- **GIVEN** existe un curso en `DRAFT` con una sección que tiene una lección
- **WHEN** se hace `POST /courses/:id/publish`
- **THEN** la respuesta es 200
- **AND** el curso tiene `status` igual a `PUBLISHED`

### Requirement: Publicar exige contenido
Publicar un curso sin ninguna lección SHALL rechazarse con 422, y el curso sigue en `DRAFT`.

#### Scenario: curso sin secciones
- **GIVEN** existe un curso en `DRAFT` sin secciones
- **WHEN** se hace `POST /courses/:id/publish`
- **THEN** la respuesta es 422
- **AND** el curso sigue en `DRAFT`

#### Scenario: secciones vacías
- **GIVEN** existe un curso en `DRAFT` con una sección sin lecciones
- **WHEN** se hace `POST /courses/:id/publish`
- **THEN** la respuesta es 422

### Requirement: Archivar un curso
`POST /courses/:id/archive` SHALL pasar a `ARCHIVED` un curso en `PUBLISHED` y responder 200 con la representación del curso.

#### Scenario: curso publicado
- **GIVEN** existe un curso en `PUBLISHED`
- **WHEN** se hace `POST /courses/:id/archive`
- **THEN** la respuesta es 200
- **AND** el curso tiene `status` igual a `ARCHIVED`

### Requirement: Solo transiciones hacia adelante
El curso SHALL avanzar solo de `DRAFT` a `PUBLISHED` y de `PUBLISHED` a `ARCHIVED`. Cualquier otra transición se rechaza con 422 y el estado no cambia.

#### Scenario: archivar un borrador
- **GIVEN** existe un curso en `DRAFT`
- **WHEN** se hace `POST /courses/:id/archive`
- **THEN** la respuesta es 422
- **AND** el curso sigue en `DRAFT`

#### Scenario: publicar dos veces
- **GIVEN** existe un curso en `PUBLISHED`
- **WHEN** se hace `POST /courses/:id/publish`
- **THEN** la respuesta es 422

#### Scenario: publicar un curso archivado
- **GIVEN** existe un curso en `ARCHIVED`
- **WHEN** se hace `POST /courses/:id/publish`
- **THEN** la respuesta es 422
- **AND** el curso sigue en `ARCHIVED`

### Requirement: Edición de un curso publicado
Un curso en `PUBLISHED` SHALL aceptar los mismos cambios que un borrador (datos, precio, secciones y lecciones), siempre que conserve al menos una lección. Quitar su última lección se rechaza con 422.

#### Scenario: cambio de precio de un curso publicado
- **GIVEN** existe un curso en `PUBLISHED`
- **WHEN** se hace `PUT /courses/:id/price` con un precio válido
- **THEN** la respuesta es 200

#### Scenario: quitar la última lección
- **GIVEN** existe un curso en `PUBLISHED` con una sola lección
- **WHEN** se quita esa lección
- **THEN** la respuesta es 422
- **AND** el curso conserva la lección

### Requirement: Curso archivado de solo lectura
Un curso en `ARCHIVED` SHALL rechazar con 422 cualquier cambio de datos, precio o temario.

#### Scenario: editar un curso archivado
- **GIVEN** existe un curso en `ARCHIVED`
- **WHEN** se hace `PATCH /courses/:id` con un título nuevo
- **THEN** la respuesta es 422
- **AND** el curso conserva su título

#### Scenario: agregar una sección a un curso archivado
- **GIVEN** existe un curso en `ARCHIVED`
- **WHEN** se hace `POST /courses/:id/sections` con un título válido
- **THEN** la respuesta es 422
