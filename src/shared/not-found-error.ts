/**
 * Base for "the requested thing does not exist": an aggregate the repository cannot find,
 * or an entity missing inside an aggregate. Adapters translate it to their protocol (REST: 404).
 */
export abstract class NotFoundError extends Error {
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
