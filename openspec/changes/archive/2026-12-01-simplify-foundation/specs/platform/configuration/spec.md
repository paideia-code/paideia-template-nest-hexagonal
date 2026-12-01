# Spec Delta

## ADDED Requirements

### Requirement: Rechazo de formato inválido
El servicio SHALL negarse a arrancar cuando una variable de entorno tenga un valor con un formato inválido para su tipo, por ejemplo un puerto que no sea un entero entre 1 y 65535 o una URL de base de datos mal formada o sin host.

#### Scenario: puerto no numérico
- **GIVEN** la variable `PORT` vale `abc`
- **WHEN** se inicia el servicio
- **THEN** el proceso termina con un código de salida distinto de cero

#### Scenario: puerto fuera de rango
- **GIVEN** la variable `PORT` vale `70000`
- **WHEN** se inicia el servicio
- **THEN** el proceso termina con un código de salida distinto de cero

#### Scenario: URL de base de datos mal formada
- **GIVEN** la variable `DATABASE_URL` vale `not-a-url`
- **WHEN** se inicia el servicio
- **THEN** el proceso termina con un código de salida distinto de cero

#### Scenario: URL de base de datos sin host
- **GIVEN** la variable `DATABASE_URL` vale `postgres:` o `postgresql:foo`
- **WHEN** se inicia el servicio
- **THEN** el proceso termina con un código de salida distinto de cero

## REMOVED Requirements

### Requirement: Rechazo de valores con formato inválido
**Reason**: Exigía rechazar un puerto en notación no decimal, lo que obligaba a validarlo a mano en vez de usar las reglas estándar de la librería de validación. Lo reemplaza "Rechazo de formato inválido".
**Migration**: Ninguna. Un puerto como `1e3` o `0x50` ahora se acepta como número.
