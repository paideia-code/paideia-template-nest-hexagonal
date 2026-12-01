# Spec Delta

## REMOVED Requirements

### Requirement: Respuesta acotada en el tiempo
**Reason**: Exigía un pool de conexiones dedicado y límites de tiempo propios solo para el health check. El límite de tiempo de una sonda lo pone quien la consume (por ejemplo, `timeoutSeconds` en Kubernetes), que ya trata una sonda sin respuesta como fallida.
**Migration**: Configurar el límite de tiempo en el orquestador o en el monitoreo que consulta `GET /health`.
