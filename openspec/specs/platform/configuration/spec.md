# platform/configuration Specification

## Purpose

Garantiza que el servicio solo arranque con una configuración completa y válida, leída de variables de entorno, y que los problemas de configuración se detecten al iniciar y no durante la atención de solicitudes.

## Requirements

### Requirement: Rechazo de variables requeridas ausentes
El servicio SHALL negarse a arrancar cuando falte alguna variable de entorno requerida. Hay que terminar el proceso con un código de salida distinto de cero antes de aceptar conexiones.

#### Scenario: falta la URL de la base de datos
- **GIVEN** la variable `DATABASE_URL` no está definida
- **WHEN** se inicia el servicio
- **THEN** el proceso termina con un código de salida distinto de cero
- **AND** el servicio nunca acepta conexiones HTTP

### Requirement: Rechazo de valores con formato inválido
El servicio SHALL negarse a arrancar cuando una variable de entorno tenga un valor con un formato inválido para su tipo. Esto incluye un puerto que no sea un entero decimal entre 1 y 65535, una URL mal formada o sin host, o un valor fuera de los permitidos.

#### Scenario: puerto no numérico
- **GIVEN** la variable `PORT` vale `abc`
- **WHEN** se inicia el servicio
- **THEN** el proceso termina con un código de salida distinto de cero

#### Scenario: puerto en notación no decimal
- **GIVEN** la variable `PORT` vale `1e3` o `0x50`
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

### Requirement: Mensaje de error de configuración
Cuando el servicio rechace la configuración, SHALL informar en un único mensaje el nombre de cada variable ausente o inválida y el motivo. El mensaje MUST NOT incluir los valores de las variables, para no exponer secretos.

#### Scenario: varias variables inválidas a la vez
- **GIVEN** la variable `DATABASE_URL` no está definida
- **AND** la variable `PORT` vale `abc`
- **WHEN** se inicia el servicio
- **THEN** la salida de error nombra `DATABASE_URL` y `PORT` con el motivo de cada una

#### Scenario: no se exponen valores
- **GIVEN** la variable `DATABASE_URL` contiene una contraseña y tiene un formato inválido
- **WHEN** se inicia el servicio
- **THEN** la salida de error nombra `DATABASE_URL`
- **AND** la salida de error no contiene el valor de `DATABASE_URL`

### Requirement: Valores por defecto de variables opcionales
El servicio SHALL usar un valor por defecto documentado para cada variable opcional que no esté definida. El puerto HTTP por defecto es 3000.

#### Scenario: puerto no definido
- **GIVEN** la variable `PORT` no está definida
- **AND** el resto de la configuración es válida
- **WHEN** se inicia el servicio
- **THEN** el servicio acepta solicitudes HTTP en el puerto 3000

### Requirement: Variables documentadas
El repositorio SHALL incluir un archivo de ejemplo que liste todas las variables de entorno que reconoce el servicio, indicando cuáles son requeridas y el valor por defecto de las opcionales.

#### Scenario: archivo de ejemplo completo
- **GIVEN** el servicio reconoce un conjunto de variables de entorno
- **WHEN** se revisa el archivo `.env.example`
- **THEN** cada variable reconocida aparece en el archivo, con su indicación de requerida u opcional
