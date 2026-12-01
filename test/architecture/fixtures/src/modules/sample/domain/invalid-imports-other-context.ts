// INVALID: a bounded context must not import another bounded context.
import { Other } from '../../other/domain/other';

export const value = Other;
