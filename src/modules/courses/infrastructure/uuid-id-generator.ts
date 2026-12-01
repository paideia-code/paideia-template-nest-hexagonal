import { randomUUID } from 'node:crypto';
import type { IdGenerator } from '../application/ports/id-generator';

/** Adapter of IdGenerator: random UUIDs (v4). */
export class UuidIdGenerator implements IdGenerator {
  nextId(): string {
    return randomUUID();
  }
}
