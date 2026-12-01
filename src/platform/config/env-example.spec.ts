import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { ENVIRONMENT_VARIABLES } from './environment';

describe('.env.example', () => {
  const content = readFileSync(join(__dirname, '..', '..', '..', '.env.example'), 'utf-8');
  const declared = Object.keys(parseEnv(content));

  it.each(ENVIRONMENT_VARIABLES)('declares %s', (variable) => {
    expect(declared).toContain(variable);
  });

  it.each(ENVIRONMENT_VARIABLES)('documents whether %s is required or optional', (variable) => {
    const documentation = new RegExp(`^#.*\\b(required|optional)\\b.*\\n(#.*\\n)*${variable}=`, 'm');
    expect(content).toMatch(documentation);
  });

  it('declares only variables the service recognizes', () => {
    expect(declared.filter((variable) => !ENVIRONMENT_VARIABLES.includes(variable))).toEqual([]);
  });
});
