# courses/catalog Specification

## Purpose

Permite consultar un curso con su temario completo y listar los cursos existentes, opcionalmente filtrados por estado, por ejemplo para mostrar solo los publicados.

## Requirements

### Requirement: Consultar un curso
`GET /courses/:id` SHALL responder 200 con la representación del curso: `id`, `title`, `description`, `price` (`amount` y `currency`), `status` y `sections`, cada sección con `id`, `title` y `lessons`, y cada lección con `id`, `title` y `durationMinutes`, en el orden en que se agregaron.

#### Scenario: curso con temario
- **GIVEN** existe un curso con dos secciones, la primera con dos lecciones
- **WHEN** se hace `GET /courses/:id`
- **THEN** la respuesta es 200
- **AND** el cuerpo muestra las secciones y lecciones en el orden en que se agregaron

### Requirement: Curso inexistente
`GET /courses/:id` SHALL responder 404 cuando no exista un curso con ese id, incluido un id que no tenga formato de UUID.

#### Scenario: id desconocido
- **GIVEN** no existe un curso con el id indicado
- **WHEN** se hace `GET /courses/:id`
- **THEN** la respuesta es 404

#### Scenario: id con formato inválido
- **GIVEN** el servicio está iniciado
- **WHEN** se hace `GET /courses/not-a-uuid`
- **THEN** la respuesta es 404

### Requirement: Listar cursos por estado
`GET /courses` SHALL responder 200 con la lista de cursos. Con el parámetro `status` igual a `DRAFT`, `PUBLISHED` o `ARCHIVED`, la lista incluye solo los cursos en ese estado; un valor distinto se rechaza con 400.

#### Scenario: solo publicados
- **GIVEN** existe un curso en `DRAFT` y otro en `PUBLISHED`
- **WHEN** se hace `GET /courses?status=PUBLISHED`
- **THEN** la respuesta es 200
- **AND** la lista contiene solo el curso publicado

#### Scenario: sin filtro
- **GIVEN** existe un curso en `DRAFT` y otro en `PUBLISHED`
- **WHEN** se hace `GET /courses`
- **THEN** la lista contiene ambos cursos

#### Scenario: estado desconocido
- **GIVEN** el servicio está iniciado
- **WHEN** se hace `GET /courses?status=DELETED`
- **THEN** la respuesta es 400
