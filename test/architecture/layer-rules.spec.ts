import { spawnSync } from 'node:child_process';
import { join, relative, sep } from 'node:path';

/**
 * Verifies that the layer rules configured in eslint.config.mjs are actually enforced.
 *
 * ESLint runs as a child process over test/architecture/fixtures, a tree that mirrors src/ and contains
 * files that respect each rule and files that break it on purpose ("invalid-*"). If a rule stops being
 * applied (for example after a plugin upgrade), these tests fail.
 */

const ROOT_DIR = join(__dirname, '..', '..');
const FIXTURES_DIR = join(__dirname, 'fixtures');
const BOUNDARIES_RULES = ['boundaries/dependencies', 'boundaries/no-unknown-dependencies', 'boundaries/no-unknown-files'];

interface LintMessage {
  ruleId: string | null;
  message: string;
}

interface LintResult {
  filePath: string;
  messages: LintMessage[];
}

function lintFixtures(): Map<string, LintMessage[]> {
  const eslintBin = join(ROOT_DIR, 'node_modules', 'eslint', 'bin', 'eslint.js');
  const run = spawnSync(process.execPath, [eslintBin, '--no-ignore', '--format', 'json', FIXTURES_DIR], {
    cwd: ROOT_DIR,
    encoding: 'utf-8',
    maxBuffer: 20 * 1024 * 1024,
  });

  if (run.status !== 0 && run.status !== 1) {
    throw new Error(`ESLint failed to run (exit code ${run.status}): ${run.stderr}`);
  }

  const results = JSON.parse(run.stdout) as LintResult[];
  const byFile = new Map<string, LintMessage[]>();
  for (const result of results) {
    const fixturePath = relative(join(FIXTURES_DIR, 'src'), result.filePath).split(sep).join('/');
    byFile.set(
      fixturePath,
      result.messages.filter((message) => message.ruleId !== null && BOUNDARIES_RULES.includes(message.ruleId)),
    );
  }
  return byFile;
}

describe('layer rules', () => {
  let violations: Map<string, LintMessage[]>;

  beforeAll(() => {
    violations = lintFixtures();
  }, 120_000);

  const violationsOf = (fixturePath: string): LintMessage[] => {
    const messages = violations.get(fixturePath);
    if (messages === undefined) {
      throw new Error(`Fixture not linted: ${fixturePath}`);
    }
    return messages;
  };

  describe.each([
    ['modules/sample/domain/invalid-imports-nest.ts', 'domain imports NestJS'],
    ['modules/sample/domain/invalid-imports-node-core.ts', 'domain imports a Node.js built-in'],
    ['modules/sample/domain/invalid-imports-application.ts', 'domain imports application'],
    ['modules/sample/domain/invalid-imports-platform.ts', 'domain imports platform'],
    ['modules/sample/domain/invalid-imports-other-context.ts', 'domain imports another bounded context'],
    ['modules/sample/domain/invalid-imports-unclassified.ts', 'domain imports a file outside the layers'],
    ['modules/sample/application/invalid-imports-nest.ts', 'application imports NestJS'],
    ['modules/sample/application/invalid-imports-typeorm.ts', 'application imports TypeORM'],
    ['modules/sample/application/invalid-imports-infrastructure.ts', 'application imports infrastructure'],
    ['modules/sample/infrastructure/invalid-imports-other-context.ts', 'infrastructure imports another bounded context'],
    ['platform/invalid-imports-module.ts', 'platform imports a bounded context'],
    ['shared/invalid-imports-module.ts', 'shared imports a bounded context'],
    ['shared/invalid-imports-package.ts', 'shared imports an npm package'],
    ['modules/sample/invalid-context-root.module.ts', 'a file of a bounded context is outside its layers'],
    ['unclassified/invalid-imports-module.ts', 'a file outside the layers that is not the composition root imports a bounded context'],
  ])('%s', (fixturePath, description) => {
    it(`reports a violation when ${description}`, () => {
      expect(violationsOf(fixturePath).length).toBeGreaterThan(0);
    });
  });

  describe.each([
    ['modules/sample/domain/sample.ts', 'domain imports its own context and the shared kernel'],
    ['modules/sample/application/create-sample.ts', 'application imports its own domain and the shared kernel'],
    ['modules/sample/infrastructure/sample.controller.ts', 'infrastructure imports NestJS, its own layers, shared and platform'],
    ['platform/platform-value.ts', 'platform imports NestJS and the shared kernel'],
    ['app.module.ts', 'the composition root imports layers and packages'],
  ])('%s', (fixturePath, description) => {
    it(`reports no violation when ${description}`, () => {
      expect(violationsOf(fixturePath)).toEqual([]);
    });
  });
});
