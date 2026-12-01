# Dominio

Documento vivo del dominio de este servicio. Se actualiza en el mismo cambio que introduce o modifica un concepto. Lo marcado como _por decidir_ se resuelve en la exploración de `add-courses-context`.

## Subdominios

| Subdominio    | Tipo          | Bounded context | Por qué |
| ------------- | ------------- | --------------- | ------- |
| Cursos        | _por decidir_ | `courses`       |         |
| Inscripciones | _por decidir_ | `enrollments`   |         |

Tipos: **core** (diferencia al negocio; se construye con el mejor diseño), **supporting** (necesario pero no diferenciador; se construye simple), **generic** (problema resuelto; se compra o se integra).

## Lenguaje ubicuo

Un término pertenece a un bounded context. El mismo término puede significar cosas distintas en contextos distintos.

### courses

| Término | Significado |
| ------- | ----------- |

### enrollments

| Término | Significado |
| ------- | ----------- |

## Context map

| Upstream  | Downstream    | Patrón        | Cómo se integra                             |
| --------- | ------------- | ------------- | ------------------------------------------- |
| `courses` | `enrollments` | _por decidir_ | Eventos de integración (Published Language) |
