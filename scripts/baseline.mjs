// Bundles a script in scripts/ for Node and runs it (see that file).
//   npm run baseline   → scripts/baseline.ts
//   npm run agent      → scripts/agent.ts (node scripts/baseline.mjs agent)
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const name = process.argv[2] === 'agent' ? 'agent' : 'baseline';
if (name === 'agent') process.argv.splice(2, 1);
const outfile = path.resolve(`dist-bench/${name}.mjs`);
await build({
  entryPoints: [`scripts/${name}.ts`],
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
    __EXA_API_KEY__: '""',
    __MCP_TOKENS__: '{"full":"","read":""}',
    __TEST_BUILD__: 'false',
    __MCP_PORT__: process.env.EASYDIGEST_PORT || '8765',
  },
  logLevel: 'warning',
});
await import(pathToFileURL(outfile).href);
