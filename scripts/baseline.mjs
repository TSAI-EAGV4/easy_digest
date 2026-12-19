// Bundles scripts/baseline.ts for Node and runs it (see that file). Usage: npm run baseline
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const outfile = path.resolve('dist-bench/baseline.mjs');
await build({
  entryPoints: ['scripts/baseline.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  outfile,
  // The key is read from .env at run time, never bundled.
  define: {
    __OPENAI_API_KEY__: '""',
    __DEFAULT_MODEL__: '"gpt-6-luna"',
    __ANTHROPIC_API_KEY__: '""',
    __TEST_BUILD__: 'false',
  },
  logLevel: 'warning',
});
await import(pathToFileURL(outfile).href);
