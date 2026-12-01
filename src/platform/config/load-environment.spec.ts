import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { InvalidEnvironmentError } from './environment';
import { loadEnvironment } from './load-environment';

describe('loadEnvironment', () => {
  const originalEnv = process.env;
  let workDir: string;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.DATABASE_URL;
    delete process.env.PORT;
    delete process.env.NODE_ENV;
    workDir = mkdtempSync(join(tmpdir(), 'load-environment-'));
  });

  afterEach(() => {
    process.env = originalEnv;
    rmSync(workDir, { recursive: true, force: true });
  });

  const writeEnvFile = (content: string): string => {
    const envFile = join(workDir, '.env');
    writeFileSync(envFile, content);
    return envFile;
  };

  it('reads the variables from the .env file', () => {
    const envFile = writeEnvFile('DATABASE_URL=postgres://app:pass@localhost:5432/app\nPORT=4000\n');

    expect(loadEnvironment(envFile)).toMatchObject({ DATABASE_URL: 'postgres://app:pass@localhost:5432/app', PORT: 4000 });
  });

  it('gives precedence to variables already defined in the process environment', () => {
    const envFile = writeEnvFile('DATABASE_URL=postgres://app:pass@localhost:5432/app\nPORT=4000\n');
    process.env.PORT = '5000';

    expect(loadEnvironment(envFile).PORT).toBe(5000);
  });

  it('uses the .env value when the process defines the variable as empty, as validation treats empty as undefined', () => {
    const envFile = writeEnvFile('DATABASE_URL=postgres://app:pass@localhost:5432/app\n');
    process.env.DATABASE_URL = '';

    expect(loadEnvironment(envFile).DATABASE_URL).toBe('postgres://app:pass@localhost:5432/app');
  });

  it('works without a .env file when the process environment is complete', () => {
    process.env.DATABASE_URL = 'postgres://app:pass@localhost:5432/app';

    expect(loadEnvironment(join(workDir, 'missing.env')).DATABASE_URL).toBe('postgres://app:pass@localhost:5432/app');
  });

  it('rejects an invalid configuration', () => {
    expect(() => loadEnvironment(join(workDir, 'missing.env'))).toThrow(InvalidEnvironmentError);
  });
});
