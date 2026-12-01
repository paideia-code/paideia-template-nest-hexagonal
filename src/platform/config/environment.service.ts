import type { Environment } from './environment';

/** Typed, read-only access to the validated configuration. Never read process.env directly. */
export class EnvironmentService {
  constructor(private readonly environment: Environment) {}

  get<Key extends keyof Environment>(key: Key): Environment[Key] {
    return this.environment[key];
  }
}
