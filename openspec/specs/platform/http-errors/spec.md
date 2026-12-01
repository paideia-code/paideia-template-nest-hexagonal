# platform/http-errors Specification

## Purpose

Define el contrato de las respuestas de error del adaptador REST, para que todos los clientes reciban errores con un formato único y estándar, identificables por máquina y sin detalles internos.

## Requirements

### Requirement: Formato Problem Details
Toda respuesta de error de la API REST SHALL seguir RFC 9457: `Content-Type` igual a `application/problem+json` y los campos `type`, `title`, `status`, `detail`, `instance` y `code`. `status` coincide con el código HTTP, `instance` es la ruta solicitada y `code` es un identificador estable en `UPPER_SNAKE_CASE`. La respuesta de estado de `GET /health` está excluida.

#### Scenario: estructura de un error
- **GIVEN** el servicio está iniciado
- **WHEN** una solicitud termina en error
- **THEN** la respuesta tiene `Content-Type` igual a `application/problem+json`
- **AND** el cuerpo tiene los campos `type`, `title`, `status`, `detail`, `instance` y `code`
- **AND** `status` coincide con el código HTTP de la respuesta
- **AND** `instance` es la ruta de la solicitud

### Requirement: Error de validación de entrada
Cuando la entrada de una solicitud no cumpla el formato que exige el endpoint, la API SHALL responder 400 con `code` igual a `VALIDATION_FAILED` y el campo `errors`. `errors` es una lista con un elemento por problema, cada uno con `field` (el campo afectado) y `message` (el motivo).

#### Scenario: campos inválidos
- **GIVEN** un endpoint que exige el campo `title` no vacío y el campo `capacity` numérico
- **WHEN** se envía una solicitud con `title` vacío y `capacity` igual a `"abc"`
- **THEN** la respuesta es 400
- **AND** `code` es `VALIDATION_FAILED`
- **AND** `errors` contiene un elemento con `field` igual a `title` y otro con `field` igual a `capacity`

### Requirement: Cuerpo mal formado
Cuando el cuerpo de una solicitud no se pueda interpretar (por ejemplo, un JSON con sintaxis inválida), la API SHALL responder 400 con `code` igual a `MALFORMED_REQUEST`, sin el campo `errors` y sin reproducir el mensaje del intérprete.

#### Scenario: JSON con sintaxis inválida
- **GIVEN** el servicio está iniciado
- **WHEN** se envía una solicitud con `Content-Type: application/json` y el cuerpo `{"title":`
- **THEN** la respuesta es 400
- **AND** `code` es `MALFORMED_REQUEST`

### Requirement: Ruta inexistente
Cuando una solicitud no coincida con ninguna ruta ni método definido, la API SHALL responder 404 con `code` igual a `NOT_FOUND`.

#### Scenario: ruta desconocida
- **GIVEN** el servicio está iniciado
- **WHEN** se hace `GET /does-not-exist`
- **THEN** la respuesta es 404
- **AND** `code` es `NOT_FOUND`
- **AND** `instance` es `/does-not-exist`

### Requirement: Error inesperado
Ante un error no previsto, la API SHALL responder 500 con `code` igual a `INTERNAL_ERROR` y un `detail` genérico. La respuesta MUST NOT incluir el mensaje original del error, trazas, consultas SQL ni nombres internos. El error completo se registra en el log del servicio.

#### Scenario: falla no controlada
- **GIVEN** un endpoint que falla con un error no previsto cuyo mensaje es `connection to 10.0.0.5 refused`
- **WHEN** se invoca ese endpoint
- **THEN** la respuesta es 500
- **AND** `code` es `INTERNAL_ERROR`
- **AND** el cuerpo no contiene `10.0.0.5` ni una traza de error
- **AND** el log del servicio contiene el error original con su traza
