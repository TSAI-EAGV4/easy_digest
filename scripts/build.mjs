// Builds the extension into dist/ (or dist-test/ with --test).
//
//   node scripts/build.mjs           production build
//   node scripts/build.mjs --watch   rebuild on change
//   node scripts/build.mjs --test    test build: adds <all_urls> host access so
//                                    Playwright can open the overlay without a
//                                    real toolbar click (activeTab needs a user gesture)
//
// OPENAI_API_KEY and ANTHROPIC_API_KEY from .env, and the MCP server's tokens from server/data/tokens.json,
// are injected into background.js only. (The MCP server reads EXA_API_KEY itself.) EASYDIGEST_MODEL picks the default model (an OpenAI or a Claude model).
// dist/ and dist-test/ are git-ignored for that reason.

import { build, context } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const isTest = args.has('--test');
const isWatch = args.has('--watch');
const outdir = path.join(root, isTest ? 'dist-test' : 'dist');

function readEnv() {
  const file = path.join(root, '.env');
  const env = {};
  if (!existsSync(file)) return env;
  return readFile(file, 'utf8').then((text) => {
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
    return env;
  });
}

/** The MCP server's tokens, made here if the server hasn't yet (server/main.py does the same). */
async function serverTokens() {
  const file = path.join(root, 'server/data/tokens.json');
  if (!existsSync(file)) {
    const token = () => randomBytes(24).toString('base64url');
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify({ full: token(), read: token() }, null, 2) + '\n', { mode: 0o600 });
  }
  const { full, read } = JSON.parse(await readFile(file, 'utf8'));
  return JSON.stringify({ full, read });
}

const env = await readEnv();
const openaiKey = env.OPENAI_API_KEY ?? '';
// The e2e tests use OpenAI unless EASYDIGEST_MODEL is set in the shell.
const model = process.env.EASYDIGEST_MODEL || (isTest ? 'gpt-6-luna' : env.EASYDIGEST_MODEL) || 'gpt-6-luna';
const anthropicKey = env.ANTHROPIC_API_KEY ?? '';
const neededKey = model.startsWith('claude') ? 'ANTHROPIC_API_KEY' : 'OPENAI_API_KEY';
if (!env[neededKey]) {
  console.warn(`⚠  ${neededKey} is empty in .env (model ${model}) — add a key in the extension settings instead.`);
}
const noKeys = { __OPENAI_API_KEY__: '""', __ANTHROPIC_API_KEY__: '""', __EXA_API_KEY__: '""', __MCP_TOKENS__: '{"full":"","read":""}' };

await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });

const common = {
  bundle: true,
  format: 'iife',
  target: 'chrome120',
  jsx: 'automatic',
  jsxImportSource: 'preact',
  loader: { '.css': 'text' },
  legalComments: 'none',
  minify: !isWatch,
  sourcemap: isWatch ? 'inline' : false,
  logLevel: 'info',
  define: {
    __TEST_BUILD__: JSON.stringify(isTest),
    // The tests run their own server, so they never meet the one you are using.
    __MCP_PORT__: isTest ? '8766' : '8765',
    __DEFAULT_MODEL__: JSON.stringify(model),
  },
};

const entries = [
  {
    entryPoints: [path.join(root, 'src/background/index.ts')],
    outfile: path.join(outdir, 'background.js'),
    define: { ...common.define, __OPENAI_API_KEY__: JSON.stringify(openaiKey), __ANTHROPIC_API_KEY__: JSON.stringify(anthropicKey),
      __EXA_API_KEY__: JSON.stringify(env.EXA_API_KEY ?? ''),
      __MCP_TOKENS__: await serverTokens(),
    },
  },
  {
    entryPoints: [path.join(root, 'src/content/index.tsx')],
    outfile: path.join(outdir, 'content.js'),
    define: { ...common.define, ...noKeys },
  },
  {
    // Injected only on PDFs, so other pages don't load pdf.js.
    entryPoints: [path.join(root, 'src/content/pdf-reader.ts')],
    outfile: path.join(outdir, 'pdf-reader.js'),
  },
  {
    entryPoints: [path.join(root, 'src/options/index.tsx')],
    outfile: path.join(outdir, 'options.js'),
    define: { ...common.define, ...noKeys },
  },
];

async function copyStatic() {
  await cp(path.join(root, 'public'), outdir, { recursive: true });
  const manifest = JSON.parse(await readFile(path.join(root, 'public/manifest.json'), 'utf8'));
  if (isTest) {
    manifest.name = 'EasyDigest (test build)';
    manifest.host_permissions = [...manifest.host_permissions, '<all_urls>'];
  }
  await writeFile(path.join(outdir, 'manifest.json'), JSON.stringify(manifest, null, 2));
}

if (isWatch) {
  for (const e of entries) {
    const ctx = await context({ ...common, ...e });
    await ctx.watch();
  }
  await copyStatic();
  console.log(`Watching… output in ${path.relative(root, outdir)}/`);
} else {
  await Promise.all(entries.map((e) => build({ ...common, ...e })));
  await copyStatic();
  console.log(`Built ${path.relative(root, outdir)}/`);
}
