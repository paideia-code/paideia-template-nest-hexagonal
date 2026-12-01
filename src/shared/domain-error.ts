/**
 * Base for business rule violations raised by the domain (a value outside its rules, an illegal state transition).
 * Subclasses are named after the ubiquitous language; `code` is a stable identifier for logs and clients.
 * Adapters translate it to their protocol (REST: 422).
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
