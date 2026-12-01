# platform/health Specification

## Purpose

Permite que orquestadores, balanceadores y monitoreo sepan si el servicio está en condiciones de atender solicitudes, incluido el acceso a sus dependencias críticas, como la base de datos.

## Requirements

### Requirement: Servicio saludable
`GET /health` SHALL responder 200 cuando el servicio y todas sus dependencias críticas estén disponibles. El cuerpo es un JSON con el campo `status` en `ok` y el estado de cada dependencia verificada.

#### Scenario: base de datos disponible
- **GIVEN** el servicio está iniciado
- **AND** la base de datos responde
- **WHEN** se hace `GET /health`
- **THEN** la respuesta es 200
- **AND** el cuerpo tiene `status` igual a `ok`
- **AND** el cuerpo indica que la base de datos está disponible

### Requirement: Servicio no saludable
`GET /health` SHALL responder 503 cuando alguna dependencia crítica no esté disponible. El cuerpo es un JSON con el campo `status` en `error` y la dependencia que falla.

#### Scenario: base de datos caída
- **GIVEN** el servicio está iniciado
- **AND** la base de datos no acepta conexiones
- **WHEN** se hace `GET /health`
- **THEN** la respuesta es 503
- **AND** el cuerpo tiene `status` igual a `error`
- **AND** el cuerpo indica que la base de datos no está disponible

### Requirement: Respuesta acotada en el tiempo
`GET /health` SHALL limitar la verificación de cada dependencia a 1500 ms y responder en menos de 2000 ms, aunque una dependencia no responda. Si una verificación supera los 1500 ms, esa dependencia se informa como no disponible.

#### Scenario: base de datos que no responde
- **GIVEN** el servicio está iniciado
- **AND** la base de datos acepta la conexión pero no responde a las consultas
- **WHEN** se hace `GET /health`
- **THEN** la respuesta es 503
- **AND** la respuesta llega en menos de 2000 ms desde que se envió la solicitud
- **AND** el cuerpo indica que la base de datos no está disponible

### Requirement: Sin exposición de detalles internos
La respuesta de `GET /health` MUST NOT incluir credenciales, cadenas de conexión, nombres de host internos ni trazas de error.

#### Scenario: falla de base de datos sin filtrar datos
- **GIVEN** la base de datos no está disponible
- **WHEN** se hace `GET /health`
- **THEN** el cuerpo de la respuesta no contiene el valor de `DATABASE_URL` ni ninguna parte de él
- **AND** el cuerpo no contiene una traza de error
