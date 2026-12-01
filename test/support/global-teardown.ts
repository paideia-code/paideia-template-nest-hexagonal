/** Stops the PostgreSQL container started by global-setup.ts. */
export default async function globalTeardown(): Promise<void> {
  await globalThis.postgresTestContainer?.stop();
  globalThis.postgresTestContainer = undefined;
}
