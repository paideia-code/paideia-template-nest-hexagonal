import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Starts the real process (src/main.ts) with an invalid configuration and checks how it fails.
 * It runs from an empty temporary directory, so no .env file is picked up.
 */

const ROOT_DIR = join(__dirname, '..', '..');

function startService(env: Record<string, string>): { status: number | null; stderr: string; stdout: string } {
  const workDir = mkdtempSync(join(tmpdir(), 'startup-'));
  try {
    const run = spawnSync(process.execPath, ['--require', require.resolve('ts-node/register/transpile-only'), join(ROOT_DIR, 'src', 'main.ts')], {
      cwd: workDir,
      env: { PATH: process.env.PATH ?? '', SystemRoot: process.env.SystemRoot ?? '', TS_NODE_PROJECT: join(ROOT_DIR, 'tsconfig.json'), ...env },
      encoding: 'utf-8',
      timeout: 60_000,
    });
    return { status: run.status, stderr: run.stderr, stdout: run.stdout };
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

describe('service startup', () => {
  it('exits with a non-zero code and names the variable when DATABASE_URL is missing', () => {
    const run = startService({});

    expect(run.status).not.toBe(0);
    expect(run.stderr).toContain('DATABASE_URL: is required');
  }, 60_000);

  it('reports every invalid variable without stack traces or values', () => {
    const run = startService({ DATABASE_URL: 'http://app:s3cr3t-p4ss@internal-db.local/app', PORT: 'abc' });

    expect(run.status).not.toBe(0);
    expect(run.stderr).toContain('DATABASE_URL: must be a postgres:// or postgresql:// URL with a host');
    expect(run.stderr).toContain('PORT: must be an integer between 1 and 65535');
    expect(run.stderr).not.toMatch(/^\s+at /m);
    expect(run.stderr + run.stdout).not.toContain('s3cr3t-p4ss');
    expect(run.stderr + run.stdout).not.toContain('internal-db.local');
  }, 60_000);
});
