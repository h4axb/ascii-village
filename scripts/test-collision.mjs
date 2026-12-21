// Checks the pixel-precise collision (src/collision.ts) without a browser:
// loads scripts/collision-check.ts through Vite (it needs the project's JSON
// and import.meta.glob) and runs its scenarios. Exits non-zero on a failure.
//   node scripts/test-collision.mjs
import { createServer } from 'vite';

// The modules expect a page (the theme writes CSS variables, the save reads
// localStorage): an inert stand-in that accepts anything.
const inert = () =>
  new Proxy(function () {}, {
    get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : inert()),
    apply: () => inert(),
    construct: () => inert(),
    set: () => true,
  });
for (const k of ['document', 'window', 'localStorage', 'sessionStorage', 'location', 'navigator', 'matchMedia', 'requestAnimationFrame', 'getComputedStyle'])
  if (!(k in globalThis)) Object.defineProperty(globalThis, k, { value: inert(), configurable: true, writable: true });

const server = await createServer({
  root: new URL('..', import.meta.url).pathname,
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
});
try {
  // an optional other scenario module (e.g. a scratch probe): node scripts/test-collision.mjs <path>
  const m = await server.ssrLoadModule(process.argv[2] ?? '/scripts/collision-check.ts');
  const failed = await m.run();
  process.exitCode = failed ? 1 : 0;
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await server.close();
}
