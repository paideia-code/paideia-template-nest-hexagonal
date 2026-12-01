# platform/http-errors Specification

## Purpose

Define cómo el adaptador REST traduce cada tipo de error a un código HTTP, con el formato de error por defecto del framework y sin exponer detalles internos.

## Requirements

### Requirement: Forma de la entrada inválida
Cuando el cuerpo, los parámetros o la query de una solicitud no tengan la forma que exige el endpoint (campos ausentes o de otro tipo), la API SHALL responder 400 con un mensaje que nombre cada campo con problemas.

#### Scenario: campo de tipo incorrecto
- **GIVEN** el servicio está iniciado
- **WHEN** se hace `POST /courses` con `title` igual a `42` y sin `price`
- **THEN** la respuesta es 400
- **AND** el mensaje nombra `title` y `price`

### Requirement: Regla de negocio violada
Cuando una solicitud tenga la forma correcta pero viole una regla del dominio, la API SHALL responder 422 con un mensaje que describa la regla violada.

#### Scenario: publicar sin contenido
- **GIVEN** existe un curso en `DRAFT` sin lecciones
- **WHEN** se hace `POST /courses/:id/publish`
- **THEN** la respuesta es 422
- **AND** el mensaje indica que el curso no tiene lecciones

### Requirement: Recurso inexistente
Cuando una solicitud apunte a un recurso que no existe, la API SHALL responder 404 con un mensaje que indique qué recurso no se encontró.

#### Scenario: curso desconocido
- **GIVEN** no existe un curso con el id indicado
- **WHEN** se hace `GET /courses/:id`
- **THEN** la respuesta es 404

### Requirement: Error inesperado sin detalles internos
Ante un error no previsto, la API SHALL responder 500 con un mensaje genérico. La respuesta MUST NOT incluir el mensaje original del error, trazas, consultas SQL ni nombres internos.

#### Scenario: falla no controlada
- **GIVEN** la base de datos deja de responder después de iniciar el servicio
- **WHEN** se hace `GET /courses`
- **THEN** la respuesta es 500
- **AND** el cuerpo no contiene el mensaje original del error ni una traza
