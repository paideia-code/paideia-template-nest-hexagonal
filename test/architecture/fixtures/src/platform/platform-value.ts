// VALID: platform may import npm packages and the shared kernel.
import { Injectable } from '@nestjs/common';
import { SharedValue } from '../shared/shared-value';

@Injectable()
export class PlatformValue {
  readonly value = new SharedValue();
}
