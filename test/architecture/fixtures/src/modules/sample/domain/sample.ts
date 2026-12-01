// VALID: domain may import its own context's domain and the shared kernel.
import { SharedValue } from '../../../shared/shared-value';
import { SampleId } from './sample-id';

export class Sample {
  constructor(
    readonly id: SampleId,
    readonly value: SharedValue,
  ) {}
}
