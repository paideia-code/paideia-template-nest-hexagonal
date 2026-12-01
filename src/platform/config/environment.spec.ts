import { InvalidEnvironmentError, validateEnvironment } from './environment';

const VALID_DATABASE_URL = 'postgres://app:s3cr3t-p4ss@localhost:5432/app';

function validEnvironment(overrides: Record<string, string | undefined> = {}): Record<string, string | undefined> {
  return { DATABASE_URL: VALID_DATABASE_URL, ...overrides };
}

function validationErrorOf(raw: Record<string, string | undefined>): InvalidEnvironmentError {
  try {
    validateEnvironment(raw);
  } catch (error) {
    if (error instanceof InvalidEnvironmentError) {
      return error;
    }
    throw error;
  }
  throw new Error('Expected the environment to be rejected');
}

describe('validateEnvironment', () => {
  describe('with a valid environment', () => {
    it('returns the typed configuration', () => {
      const environment = validateEnvironment(validEnvironment({ NODE_ENV: 'production', PORT: '8080' }));

      expect(environment).toEqual({
        NODE_ENV: 'production',
        PORT: 8080,
        DATABASE_URL: VALID_DATABASE_URL,
      });
    });

    it('defaults PORT to 3000 when it is not defined', () => {
      expect(validateEnvironment(validEnvironment()).PORT).toBe(3000);
    });

    it('defaults NODE_ENV to development when it is not defined', () => {
      expect(validateEnvironment(validEnvironment()).NODE_ENV).toBe('development');
    });

    it('accepts the postgresql protocol', () => {
      const url = 'postgresql://app:pass@db:5432/app';
      expect(validateEnvironment(validEnvironment({ DATABASE_URL: url })).DATABASE_URL).toBe(url);
    });

    it('ignores environment variables it does not recognize', () => {
      expect(validateEnvironment(validEnvironment({ HOME: '/home/app' }))).not.toHaveProperty('HOME');
    });
  });

  describe('with missing required variables', () => {
    it('rejects a missing DATABASE_URL', () => {
      const error = validationErrorOf({});

      expect(error.problems).toEqual([{ variable: 'DATABASE_URL', reason: 'is required' }]);
    });

    it('rejects an empty DATABASE_URL as missing', () => {
      const error = validationErrorOf({ DATABASE_URL: '' });

      expect(error.problems).toEqual([{ variable: 'DATABASE_URL', reason: 'is required' }]);
    });
  });

  describe('with invalid values', () => {
    it.each([
      ['abc', 'a non-numeric value'],
      ['0', 'a value below the range'],
      ['65536', 'a value above the range'],
      ['80.5', 'a non-integer value'],
      ['1e3', 'exponent notation'],
      ['0x50', 'hexadecimal notation'],
      ['+80', 'a signed value'],
      ['80.0', 'a decimal point'],
      [' 80 ', 'surrounding spaces'],
    ])('rejects PORT=%s (%s)', (port) => {
      const error = validationErrorOf(validEnvironment({ PORT: port }));

      expect(error.problems).toEqual([{ variable: 'PORT', reason: 'must be an integer between 1 and 65535' }]);
    });

    it.each([['not-a-url'], ['http://localhost:5432/app'], ['mysql://localhost:3306/app'], ['postgres:'], ['postgres://'], ['postgresql:foo'], ['postgres:///app']])(
      'rejects DATABASE_URL=%s',
      (url) => {
        const error = validationErrorOf(validEnvironment({ DATABASE_URL: url }));

        expect(error.problems).toEqual([{ variable: 'DATABASE_URL', reason: 'must be a postgres:// or postgresql:// URL with a host' }]);
      },
    );

    it('rejects an unknown NODE_ENV', () => {
      const error = validationErrorOf(validEnvironment({ NODE_ENV: 'staging' }));

      expect(error.problems).toEqual([{ variable: 'NODE_ENV', reason: 'must be one of: development, test, production' }]);
    });
  });

  describe('error message', () => {
    it('reports every invalid variable at once', () => {
      const error = validationErrorOf({ PORT: 'abc' });

      expect(error.problems).toEqual([
        { variable: 'PORT', reason: 'must be an integer between 1 and 65535' },
        { variable: 'DATABASE_URL', reason: 'is required' },
      ]);
      expect(error.message).toContain('DATABASE_URL');
      expect(error.message).toContain('PORT');
    });

    it('never includes the value of a variable', () => {
      const secretUrl = 'http://app:s3cr3t-p4ss@internal-db.local:5432/app';

      const error = validationErrorOf({ DATABASE_URL: secretUrl, PORT: 'not-a-port-value' });

      expect(error.message).toContain('DATABASE_URL');
      expect(error.message).not.toContain('s3cr3t-p4ss');
      expect(error.message).not.toContain('internal-db.local');
      expect(error.message).not.toContain('not-a-port-value');
    });
  });
});
