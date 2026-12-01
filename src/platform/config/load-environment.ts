import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';
import { type Environment, validateEnvironment } from './environment';

/**
 * Loads the .env file of the working directory, when there is one, and validates the resulting environment.
 * Variables already defined in the process environment take precedence over the file. A variable defined
 * as empty counts as not defined, as in validateEnvironment, so the file value is used.
 *
 * @throws {InvalidEnvironmentError} when the configuration is missing or invalid.
 */
export function loadEnvironment(envFile = resolve(process.cwd(), '.env')): Environment {
  if (existsSync(envFile)) {
    const fileVariables = parseEnv(readFileSync(envFile, 'utf-8'));
    for (const [name, value] of Object.entries(fileVariables)) {
      const current = process.env[name];
      if ((current === undefined || current === '') && value !== undefined) {
        process.env[name] = value;
      }
    }
  }
  return validateEnvironment(process.env);
}
