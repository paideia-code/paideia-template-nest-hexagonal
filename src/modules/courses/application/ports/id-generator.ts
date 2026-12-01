/**
 * Port (driven): new unique identifiers for courses, sections and lessons.
 * A port because application cannot use node:crypto, and so tests get predictable ids.
 */
export interface IdGenerator {
  nextId(): string;
}
