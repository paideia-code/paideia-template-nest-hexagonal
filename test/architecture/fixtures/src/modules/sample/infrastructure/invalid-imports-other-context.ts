// INVALID: a bounded context must not import another bounded context, not even from infrastructure.
import { Other } from '../../other/domain/other';

export const value = Other;
