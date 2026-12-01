// INVALID: only the composition root (main.ts, app.module.ts) may import anything.
import { Sample } from '../modules/sample/domain/sample';

export const value = Sample;
