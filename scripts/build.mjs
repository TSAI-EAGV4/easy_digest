// Build an unpacked development extension, a Playwright test extension, or a
// credential-free Chrome Web Store package. See docs/chrome-web-store.md.

import { build, context } from 'esbuild';
import { cp, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash, createPublicKey, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { isIP } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const isTest = args.has('--test');
const isWatch = args.has('--watch');
const isStore = args.has('--store');
if (isStore && (isWatch || isTest)) throw new Error('--store cannot be used with --watch or --test.');
const outdir = path.join(root, isStore ? 'dist-store' : isTest ? 'dist-test' : 'dist');
const storeZip = path.join(root, 'easydigest-chrome-web-store.zip');

function readEnv() {
  const file = path.join(root, '.env');
  const env = {};
  if (!existsSync(file)) return env;
  return readFile(file, 'utf8').then((text) => {
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
    return env;
  });
}

/** Create the loopback research token if the server hasn't created it yet. */
async function serverToken() {
  const file = path.join(root, 'server/data/tokens.json');
  await mkdir(path.dirname(file), { recursive: true });
  try {
    await writeFile(file, JSON.stringify({ read: randomBytes(24).toString('base64url') }, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  const { read } = JSON.parse(await readFile(file, 'utf8'));
  if (!read || typeof read !== 'string') throw new Error('The local research token file needs a read token.');
  return JSON.stringify(read);
}

function requireStoreValue(name) {
  const value = configValue(name).trim();
  if (!value) throw new Error('Set ' + name + ' before building for the Chrome Web Store.');
  return value;
}

function storeSettings() {
  const itemId = requireStoreValue('EASYDIGEST_STORE_EXTENSION_ID');
  const publicKey = requireStoreValue('EASYDIGEST_STORE_EXTENSION_PUBLIC_KEY');
  const googleWebClientId = requireStoreValue('EASYDIGEST_GOOGLE_WEB_CLIENT_ID');
  const backendUrl = requireStoreValue('EASYDIGEST_HOSTED_MCP_URL');
  const der = Buffer.from(publicKey, 'base64');
  try {
    const parsed = createPublicKey({ key: der, type: 'spki', format: 'der' });
    if (parsed.export({ type: 'spki', format: 'der' }).toString('base64') !== publicKey) throw new Error();
  } catch {
    throw new Error('EASYDIGEST_STORE_EXTENSION_PUBLIC_KEY must be the single-line public key from the Store dashboard.');
  }
  const digest = createHash('sha256').update(der).digest('hex').slice(0, 32);
  const computedId = Array.from(digest, (digit) => String.fromCharCode(97 + parseInt(digit, 16))).join('');
  if (itemId !== computedId) throw new Error('The Store public key does not match EASYDIGEST_STORE_EXTENSION_ID.');
  if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(googleWebClientId)) {
    throw new Error('EASYDIGEST_GOOGLE_WEB_CLIENT_ID must be the Google OAuth web application client ID.');
  }

  const url = URL.canParse(backendUrl) ? new URL(backendUrl) : null;
  if (!url || url.protocol !== 'https:' || url.port || url.username || url.password || url.hash || url.search
    || url.pathname !== '/mcp' || isIP(url.hostname) || !/\.[a-z]+$/.test(url.hostname)
    || /\.(localhost|local|internal|test)$/.test(url.hostname)) {
    throw new Error('EASYDIGEST_HOSTED_MCP_URL must be the public HTTPS Cloud Run /mcp endpoint.');
  }
  return { publicKey, googleWebClientId, url };
}

function readFirebaseConfig(raw) {
  if (!raw) return null;
  let config;
  try {
    config = JSON.parse(raw);
  } catch {
    throw new Error('EASYDIGEST_FIREBASE_CONFIG must be a Firebase Web app configuration JSON object.');
  }
  const fields = ['apiKey', 'projectId', 'appId', 'authDomain'];
  if (!config || !fields.every((key) => typeof config[key] === 'string' && config[key].trim())) {
    throw new Error('EASYDIGEST_FIREBASE_CONFIG needs apiKey, projectId, appId and authDomain.');
  }
  // The Store package needs only Firebase's public, client-side configuration.
  return isStore ? Object.fromEntries(fields.map((key) => [key, config[key]])) : config;
}

const env = await readEnv();
const configValue = (name) => process.env[name] ?? env[name] ?? '';
// A failed rebuild must not leave the previous ZIP looking like a fresh result.
if (isStore) await rm(storeZip, { force: true });
const store = isStore ? storeSettings() : null;
const firebaseEmulator = isTest ? (process.env.EASYDIGEST_AUTH_EMULATOR_URL ?? '') : '';
const firebaseConfig = firebaseEmulator
  ? { apiKey: 'demo-api-key', projectId: 'demo-easy-digest', appId: '1:1234:web:5678', authDomain: 'demo-easy-digest.firebaseapp.com' }
  : !isTest ? readFirebaseConfig(isStore ? requireStoreValue('EASYDIGEST_FIREBASE_CONFIG') : configValue('EASYDIGEST_FIREBASE_CONFIG')) : null;
const googleClientId = !isStore && !isTest && firebaseConfig ? configValue('EASYDIGEST_GOOGLE_CLIENT_ID') : '';
const googleWebClientId = store?.googleWebClientId ?? '';
const requireOwnModelKeys = !!firebaseConfig;
const noBundledSecrets = isStore || !!firebaseEmulator;
// Playwright can override the development model in the shell.
const model = (isStore ? '' : process.env.EASYDIGEST_MODEL || (!isTest && env.EASYDIGEST_MODEL)) || 'gpt-6-luna';
const neededKey = model.startsWith('claude') ? 'ANTHROPIC_API_KEY' : 'OPENAI_API_KEY';
if (!requireOwnModelKeys && !env[neededKey]) {
  console.warn('⚠  ' + neededKey + ' is empty in .env (model ' + model + ') — add a key in the extension settings instead.');
}

const noKeys = {
  __OPENAI_API_KEY__: '""',
  __ANTHROPIC_API_KEY__: '""',
  __MCP_TOKEN__: '""',
};
const backgroundKeys = noBundledSecrets ? noKeys : {
  __OPENAI_API_KEY__: JSON.stringify(requireOwnModelKeys ? '' : (env.OPENAI_API_KEY ?? '')),
  __ANTHROPIC_API_KEY__: JSON.stringify(requireOwnModelKeys ? '' : (env.ANTHROPIC_API_KEY ?? '')),
  __MCP_TOKEN__: await serverToken(),
};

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
    ...noKeys,
    __TEST_BUILD__: JSON.stringify(isTest),
    // Tests use a separate local MCP server.
    __MCP_PORT__: isTest ? '8766' : '8765',
    __DEFAULT_MODEL__: JSON.stringify(model),
    __FIREBASE_WEB_CONFIG__: JSON.stringify(firebaseConfig),
    __GOOGLE_SIGN_IN_ENABLED__: JSON.stringify(!!googleClientId),
    __GOOGLE_WEB_CLIENT_ID__: JSON.stringify(googleWebClientId),
    __FIREBASE_AUTH_EMULATOR__: JSON.stringify(firebaseEmulator),
    __HOSTED_MCP_URL__: JSON.stringify(store?.url.href ?? ''),
  },
};

function entry(source, bundle, define = common.define) {
  return {
    entryPoints: [path.join(root, source)],
    outfile: path.join(outdir, bundle),
    define,
  };
}

const entries = [
  entry('src/background/index.ts', 'background.js', { ...common.define, ...backgroundKeys }),
  entry('src/content/index.tsx', 'content.js'),
  // Injected only on PDFs, so other pages don't load pdf.js.
  entry('src/content/pdf-reader.ts', 'pdf-reader.js'),
  entry('src/options/index.tsx', 'options.js'),
  entry('src/setup/index.tsx', 'setup.js'),
  entry('src/debate/index.tsx', 'debate.js'),
];

async function copyStatic() {
  await cp(path.join(root, 'public'), outdir, {
    recursive: true,
    filter: (file) => path.basename(file) !== '.DS_Store',
  });
  const manifest = JSON.parse(await readFile(path.join(root, 'public/manifest.json'), 'utf8'));
  // A distinct URL identifies the native side panel while sharing the Settings entry.
  await cp(path.join(outdir, manifest.options_page), path.join(outdir, manifest.side_panel.default_path));
  if (store) {
    manifest.minimum_chrome_version = '120';
    manifest.key = store.publicKey;
    // Chrome separately gates file access behind a user-controlled settings
    // toggle. This permission serves the on-demand local PDF reader.
    manifest.host_permissions = ['https://api.openai.com/*', 'https://api.anthropic.com/*', store.url.origin + '/*', 'file:///*'];
  }
  if (firebaseConfig) {
    manifest.host_permissions.push('https://identitytoolkit.googleapis.com/*', 'https://securetoken.googleapis.com/*');
  }
  if (googleClientId || googleWebClientId) manifest.permissions.push('identity');
  if (googleClientId) {
    manifest.oauth2 = {
      client_id: googleClientId,
      scopes: ['openid', 'https://www.googleapis.com/auth/userinfo.email', 'https://www.googleapis.com/auth/userinfo.profile'],
    };
  }
  const developmentKey = configValue('EASYDIGEST_EXTENSION_PUBLIC_KEY');
  if (!isTest && !isStore && developmentKey) manifest.key = developmentKey;
  if (isTest) {
    // Playwright triggers injection without the browser toolbar's activeTab grant.
    manifest.name = 'EasyDigest (test build)';
    manifest.host_permissions.push('<all_urls>');
  }
  await writeFile(path.join(outdir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
}

async function archiveStore() {
  const temporaryZip = storeZip + '.' + randomBytes(6).toString('hex') + '.zip';
  try {
    execFileSync('zip', ['-q', '-X', '-r', temporaryZip, '.'], { cwd: outdir, stdio: 'inherit' });
    await rename(temporaryZip, storeZip);
  } finally {
    await rm(temporaryZip, { force: true });
  }
}

if (isWatch) {
  for (const e of entries) {
    const ctx = await context({ ...common, ...e });
    await ctx.watch();
  }
  await copyStatic();
  console.log('Watching… output in ' + path.relative(root, outdir) + '/');
} else {
  await Promise.all(entries.map((e) => build({ ...common, ...e })));
  await copyStatic();
  console.log('Built ' + path.relative(root, outdir) + '/');
  if (isStore) {
    await archiveStore();
    console.log('Packaged ' + path.basename(storeZip));
  }
}
