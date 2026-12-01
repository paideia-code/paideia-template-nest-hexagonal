import { Test } from '@nestjs/testing';
import { EnvironmentModule } from './environment.module';
import { EnvironmentService } from './environment.service';

describe('EnvironmentModule', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.NODE_ENV;
    delete process.env.PORT;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('exposes the validated and converted configuration', async () => {
    process.env.DATABASE_URL = 'postgres://app:pass@localhost:5432/app';
    process.env.PORT = '8080';

    const moduleRef = await Test.createTestingModule({ imports: [EnvironmentModule] }).compile();
    const environment = moduleRef.get(EnvironmentService);

    expect(environment.get('PORT')).toBe(8080);
    expect(environment.get('NODE_ENV')).toBe('development');
    expect(environment.get('DATABASE_URL')).toBe('postgres://app:pass@localhost:5432/app');
  });

  it('fails to start when the configuration is invalid', async () => {
    delete process.env.DATABASE_URL;

    await expect(Test.createTestingModule({ imports: [EnvironmentModule] }).compile()).rejects.toThrow(/DATABASE_URL: is required/);
  });
});
