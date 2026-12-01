# Spec Delta

## REMOVED Requirements

### Requirement: Formato Problem Details
**Reason**: Se definió sin ningún endpoint que lo usara. El formato de error de la API se decide en `add-courses-context`, junto con la traducción de errores de dominio a HTTP.
**Migration**: Mientras tanto, la API responde los errores con el formato por defecto de NestJS (`statusCode`, `message`, `error`).

### Requirement: Error de validación de entrada
**Reason**: No hay DTOs todavía. La validación de formato en el borde se define con el primer endpoint que la necesite, en `add-courses-context`.
**Migration**: Ninguna; no hay endpoints con entrada.

### Requirement: Cuerpo mal formado
**Reason**: Depende del formato de error, que se elimina (ver "Formato Problem Details").
**Migration**: Un JSON mal formado responde 400 con el formato por defecto de NestJS.

### Requirement: Ruta inexistente
**Reason**: Depende del formato de error, que se elimina (ver "Formato Problem Details").
**Migration**: Una ruta inexistente responde 404 con el formato por defecto de NestJS.

### Requirement: Error inesperado
**Reason**: Depende del formato de error, que se elimina (ver "Formato Problem Details"). NestJS ya responde 500 con un mensaje genérico sin exponer el error original y lo registra en el log.
**Migration**: Ninguna; el comportamiento por defecto de NestJS cubre el caso.
