// INVALID: files of a bounded context must live in domain, application or infrastructure.
import { readFileSync } from 'node:fs';
import { Other } from '../other/domain/other';

export const value = [readFileSync, Other];
