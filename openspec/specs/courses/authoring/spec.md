# courses/authoring Specification

## Purpose

Permite que un instructor cree un curso en borrador, edite sus datos y su precio, y arme su temario de secciones y lecciones, respetando las reglas de cada valor del curso.

## Requirements

### Requirement: Crear un curso
`POST /courses` SHALL crear un curso en estado `DRAFT`, sin secciones, con el título, la descripción opcional y el precio recibidos, y responder 201 con la representación del curso.

#### Scenario: curso creado en borrador
- **GIVEN** el servicio está iniciado
- **WHEN** se hace `POST /courses` con `title` igual a `Introducción a DDD` y `price` igual a `{ "amount": 19.99, "currency": "USD" }`
- **THEN** la respuesta es 201
- **AND** el cuerpo tiene un `id`, `status` igual a `DRAFT`, ese título, ese precio y `sections` vacío

#### Scenario: curso gratuito
- **GIVEN** el servicio está iniciado
- **WHEN** se hace `POST /courses` con un título válido y `price.amount` igual a `0`
- **THEN** la respuesta es 201

### Requirement: Título de un curso válido
El título de un curso SHALL tener entre 1 y 120 caracteres, sin contar los espacios en los extremos, que se eliminan. Un título que no cumpla la regla se rechaza con 422.

#### Scenario: título vacío
- **GIVEN** el servicio está iniciado
- **WHEN** se hace `POST /courses` con `title` igual a `"   "` y un precio válido
- **THEN** la respuesta es 422

#### Scenario: título demasiado largo
- **GIVEN** el servicio está iniciado
- **WHEN** se hace `POST /courses` con un `title` de 121 caracteres y un precio válido
- **THEN** la respuesta es 422

### Requirement: Precio válido
El precio de un curso SHALL tener un monto mayor o igual a cero con a lo sumo dos decimales, y una moneda de tres letras mayúsculas (formato ISO 4217). Un precio que no cumpla la regla se rechaza con 422.

#### Scenario: monto negativo
- **GIVEN** el servicio está iniciado
- **WHEN** se hace `POST /courses` con un título válido y `price.amount` igual a `-1`
- **THEN** la respuesta es 422

#### Scenario: demasiados decimales
- **GIVEN** el servicio está iniciado
- **WHEN** se hace `POST /courses` con un título válido y `price.amount` igual a `9.999`
- **THEN** la respuesta es 422

#### Scenario: moneda inválida
- **GIVEN** el servicio está iniciado
- **WHEN** se hace `POST /courses` con un título válido y `price.currency` igual a `usd`
- **THEN** la respuesta es 422

### Requirement: Editar los datos de un curso
`PATCH /courses/:id` SHALL cambiar el título, la descripción o ambos de un curso existente y responder 200 con la representación del curso. Los campos que no se envían no cambian.

#### Scenario: cambio de título
- **GIVEN** existe un curso en `DRAFT`
- **WHEN** se hace `PATCH /courses/:id` solo con `title` igual a `DDD en la práctica`
- **THEN** la respuesta es 200
- **AND** el curso tiene ese título y conserva su descripción

#### Scenario: curso inexistente
- **GIVEN** no existe un curso con el id indicado
- **WHEN** se hace `PATCH /courses/:id`
- **THEN** la respuesta es 404

### Requirement: Cambiar el precio de un curso
`PUT /courses/:id/price` SHALL reemplazar el precio de un curso existente y responder 200 con la representación del curso.

#### Scenario: nuevo precio
- **GIVEN** existe un curso en `DRAFT` con precio `19.99 USD`
- **WHEN** se hace `PUT /courses/:id/price` con `{ "amount": 9.99, "currency": "USD" }`
- **THEN** la respuesta es 200
- **AND** el curso tiene precio `9.99 USD`

### Requirement: Agregar una sección
`POST /courses/:id/sections` SHALL agregar una sección vacía al final del temario del curso, con un título que cumpla la misma regla que el título del curso, y responder 201 con la representación del curso.

#### Scenario: primera sección
- **GIVEN** existe un curso en `DRAFT` sin secciones
- **WHEN** se hace `POST /courses/:id/sections` con `title` igual a `Fundamentos`
- **THEN** la respuesta es 201
- **AND** el curso tiene una sección `Fundamentos` con un `id` y sin lecciones

#### Scenario: las secciones conservan el orden
- **GIVEN** existe un curso en `DRAFT` con la sección `Fundamentos`
- **WHEN** se agrega la sección `Agregados`
- **THEN** el temario muestra `Fundamentos` antes que `Agregados`

### Requirement: Agregar una lección
`POST /courses/:id/sections/:sectionId/lessons` SHALL agregar una lección al final de la sección indicada, con un título válido y una duración en minutos entera y positiva, y responder 201 con la representación del curso.

#### Scenario: lección agregada
- **GIVEN** existe un curso en `DRAFT` con una sección
- **WHEN** se agrega a esa sección una lección con `title` igual a `Qué es un agregado` y `durationMinutes` igual a `12`
- **THEN** la respuesta es 201
- **AND** la sección tiene esa lección con un `id`

#### Scenario: duración no positiva
- **GIVEN** existe un curso en `DRAFT` con una sección
- **WHEN** se agrega una lección con `durationMinutes` igual a `0`
- **THEN** la respuesta es 422

#### Scenario: sección inexistente
- **GIVEN** existe un curso en `DRAFT`
- **WHEN** se agrega una lección a un `sectionId` que no pertenece al curso
- **THEN** la respuesta es 404

### Requirement: Quitar una lección
`DELETE /courses/:id/sections/:sectionId/lessons/:lessonId` SHALL quitar la lección indicada de su sección y responder 200 con la representación del curso.

#### Scenario: lección quitada
- **GIVEN** existe un curso en `DRAFT` con una sección de dos lecciones
- **WHEN** se quita una de ellas
- **THEN** la respuesta es 200
- **AND** la sección tiene solo la otra lección

#### Scenario: lección inexistente
- **GIVEN** existe un curso en `DRAFT` con una sección
- **WHEN** se quita un `lessonId` que no pertenece a esa sección
- **THEN** la respuesta es 404
