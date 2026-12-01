import { existsSync } from 'node:fs';
import { z } from 'zod';

const configSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  // A host is required: without one, pg silently connects to localhost.
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/, hostname: /.+/ }),
});

export type Config = z.infer<typeof configSchema>;

/** Injection token for the validated Config. */
export const CONFIG = Symbol('CONFIG');

export class InvalidConfigError extends Error {
  override name = 'InvalidConfigError';
}

/**
 * Loads .env (when present; variables already in the environment win) and validates the environment.
 * Error messages name each variable and the reason, never its value.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env, envFile = '.env'): Config {
  if (env === process.env && existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }
  const result = configSchema.safeParse(env);
  if (!result.success) {
    throw new InvalidConfigError(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
