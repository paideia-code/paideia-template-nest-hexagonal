// VALID: application may import its own context's domain and application, and the shared kernel.
import { SharedValue } from '../../../shared/shared-value';
import { Sample } from '../domain/sample';
import { SampleId } from '../domain/sample-id';

export class CreateSample {
  execute(): Sample {
    return new Sample(new SampleId(), new SharedValue());
  }
}
