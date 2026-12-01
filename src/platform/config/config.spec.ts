import { InvalidConfigError, loadConfig } from './config';

const DATABASE_URL = 'postgres://localhost:5432/paideia';

function errorOf(env: NodeJS.ProcessEnv): InvalidConfigError {
  try {
    loadConfig(env);
  } catch (error) {
    if (error instanceof InvalidConfigError) {
      return error;
    }
    throw error;
  }
  throw new Error('Expected an InvalidConfigError');
}

/** specs/platform/configuration */
describe('loadConfig', () => {
  it('accepts a valid configuration and defaults PORT to 3000', () => {
    expect(loadConfig({ DATABASE_URL })).toEqual({ NODE_ENV: 'development', PORT: 3000, DATABASE_URL });
  });

  it('rejects a missing DATABASE_URL', () => {
    expect(errorOf({}).message).toContain('DATABASE_URL');
  });

  it.each(['abc', '0', '70000'])('rejects PORT=%s', (port) => {
    expect(errorOf({ DATABASE_URL, PORT: port }).message).toContain('PORT');
  });

  it.each(['not-a-url', 'postgres:', 'postgresql:foo'])('rejects DATABASE_URL=%s', (databaseUrl) => {
    expect(errorOf({ DATABASE_URL: databaseUrl }).message).toContain('DATABASE_URL');
  });

  it('names every invalid variable without echoing their values', () => {
    const { message } = errorOf({ DATABASE_URL: 'not-a-url-s3cret', PORT: 'abc' });

    expect(message).toContain('DATABASE_URL');
    expect(message).toContain('PORT');
    expect(message).not.toContain('s3cret');
    expect(message).not.toContain('abc');
  });
});
