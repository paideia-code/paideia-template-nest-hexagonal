// INVALID: application must not depend on infrastructure.
import { SampleController } from '../infrastructure/sample.controller';

export const value = SampleController;
