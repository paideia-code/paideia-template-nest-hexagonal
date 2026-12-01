import { z } from 'zod';

const NODE_ENVIRONMENTS = ['development', 'test', 'production'] as const;

const REQUIRED = 'is required';
const reasonOrRequired =
  (reason: string) =>
  (issue: { input?: unknown }): string =>
    issue.input === undefined ? REQUIRED : reason;

const NODE_ENV_REASON = `must be one of: ${NODE_ENVIRONMENTS.join(', ')}`;
const PORT_REASON = 'must be an integer between 1 and 65535';
const DATABASE_URL_REASON = 'must be a postgres:// or postgresql:// URL with a host';

/**
 * Environment variables recognized by the service.
 *
 * Every reason is a fixed text: validation messages must never echo the received value,
 * because some variables (DATABASE_URL) carry secrets.
 */
const environmentSchema = z.object({
  NODE_ENV: z.enum(NODE_ENVIRONMENTS, { error: NODE_ENV_REASON }).default('development'),
  // Only plain decimal digits: Number() would also accept '1e3', '0x50', '+80' or ' 80 '.
  PORT: z
    .string({ error: PORT_REASON })
    .regex(/^\d+$/, { error: PORT_REASON })
    .transform(Number)
    .pipe(z.number().min(1, { error: PORT_REASON }).max(65535, { error: PORT_REASON }))
    .default(3000),
  // A host is required: new URL() accepts 'postgres:' or 'postgresql:foo', and pg would fall back to localhost.
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/, hostname: /.+/, error: reasonOrRequired(DATABASE_URL_REASON) }),
});

export type Environment = z.infer<typeof environmentSchema>;

/** Names of every environment variable the service recognizes. */
export const ENVIRONMENT_VARIABLES: readonly string[] = Object.keys(environmentSchema.shape);

export interface EnvironmentProblem {
  variable: string;
  reason: string;
}

export class InvalidEnvironmentError extends Error {
  constructor(readonly problems: readonly EnvironmentProblem[]) {
    super(['Invalid environment configuration:', ...problems.map(({ variable, reason }) => `  - ${variable}: ${reason}`)].join('\n'));
    this.name = 'InvalidEnvironmentError';
  }
}

/**
 * Validates and converts the raw environment. Empty values are treated as not defined.
 *
 * @throws {InvalidEnvironmentError} listing every missing or invalid variable, without their values.
 */
export function validateEnvironment(raw: Record<string, unknown>): Environment {
  const input = Object.fromEntries(Object.entries(raw).map(([name, value]) => [name, value === '' ? undefined : value]));
  const result = environmentSchema.safeParse(input);
  if (result.success) {
    return result.data;
  }

  const problems: EnvironmentProblem[] = [];
  for (const issue of result.error.issues) {
    const variable = String(issue.path[0]);
    if (!problems.some((problem) => problem.variable === variable)) {
      problems.push({ variable, reason: issue.message });
    }
  }
  throw new InvalidEnvironmentError(problems);
}
