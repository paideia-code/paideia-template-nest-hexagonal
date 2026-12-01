// VALID: infrastructure may import NestJS, its own context's layers, the shared kernel and platform.
import { Controller } from '@nestjs/common';
import { PlatformValue } from '../../../platform/platform-value';
import { SharedValue } from '../../../shared/shared-value';
import { CreateSample } from '../application/create-sample';
import { Sample } from '../domain/sample';

@Controller('samples')
export class SampleController {
  readonly deps = [PlatformValue, SharedValue, CreateSample, Sample];
}
