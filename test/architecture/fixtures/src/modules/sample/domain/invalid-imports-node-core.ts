// INVALID: domain must not depend on Node.js built-ins.
import { randomUUID } from 'node:crypto';

export const value = randomUUID;
