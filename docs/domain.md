# Dominio

Documento vivo del dominio de este servicio: una plataforma de cursos online sin cupos, donde instructores publican cursos y estudiantes se inscriben en ellos. Se actualiza en el mismo cambio que introduce o modifica un concepto. Lo marcado como _por decidir_ se resuelve en el cambio que introduce ese contexto.

## Subdominios

| Subdominio    | Tipo          | Bounded context | Por qué                                                                                                                                 |
| ------------- | ------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Cursos        | core          | `courses`       | El catálogo y la forma de armar un curso son lo que la plataforma ofrece y lo que la diferencia; se modela con el mejor diseño posible. |
| Inscripciones | _por decidir_ | `enrollments`   |                                                                                                                                         |

Tipos: **core** (diferencia al negocio; se construye con el mejor diseño), **supporting** (necesario pero no diferenciador; se construye simple), **generic** (problema resuelto; se compra o se integra).

## Lenguaje ubicuo

Un término pertenece a un bounded context. El mismo término puede significar cosas distintas en contextos distintos.

### courses

| Término             | Significado                                                                                                               | En el código                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| Curso               | Lo que un instructor arma y ofrece: datos, precio y temario. Raíz del agregado; todo cambio del temario pasa por él.      | `Course`                    |
| Temario             | Las secciones de un curso, en orden, cada una con sus lecciones en orden.                                                 | `Course.sections`           |
| Sección             | Un capítulo del temario, con título y lecciones.                                                                          | `Section`                   |
| Lección             | Una unidad del temario, con título y duración. Solo metadata: su material (video, archivos) pertenecería a otro contexto. | `Lesson`                    |
| Precio              | Monto (≥ 0, a lo sumo dos decimales) y moneda ISO 4217. Un curso gratuito tiene precio 0.                                 | `Money`                     |
| Borrador            | Estado inicial: el curso se está armando y no está en el catálogo.                                                        | `CourseStatus.Draft`        |
| Publicar            | Llevar un borrador al catálogo. Exige al menos una lección.                                                               | `Course.publish()`          |
| Publicado           | En el catálogo. Se puede seguir editando mientras conserve al menos una lección.                                          | `CourseStatus.Published`    |
| Archivar            | Sacar del catálogo un curso publicado, para siempre.                                                                      | `Course.archive()`          |
| Archivado           | Fuera del catálogo y de solo lectura.                                                                                     | `CourseStatus.Archived`     |
| Curso sin contenido | Un curso sin lecciones: no se puede publicar, y uno publicado no puede quedar así.                                        | `CourseWithoutContentError` |

**Posible separación futura.** `courses` mezcla hoy dos lenguajes: la **autoría** (el instructor arma un borrador) y el **catálogo** (el estudiante ve cursos publicados con precio). Mientras compartan el mismo modelo, viven juntos. Si sus reglas o sus términos divergen (por ejemplo, borradores con versiones o un catálogo con búsqueda y reseñas), conviene separarlos en dos bounded contexts.

### enrollments

| Término | Significado |
| ------- | ----------- |

## Context map

| Upstream  | Downstream    | Patrón        | Cómo se integra                             |
| --------- | ------------- | ------------- | ------------------------------------------- |
| `courses` | `enrollments` | _por decidir_ | Eventos de integración (Published Language) |
