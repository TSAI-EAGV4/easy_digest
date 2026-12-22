// Tiny static server for the e2e fixtures: node tests/fixtures/server.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.argv[2] ?? 4317);

createServer(async (req, res) => {
  const name = path.basename(new URL(req.url, 'http://x').pathname) || 'article.html';
  try {
    const body = await readFile(path.join(dir, name));
    const types = { '.html': 'text/html; charset=utf-8', '.pdf': 'application/pdf' };
    res.writeHead(200, { 'content-type': types[path.extname(name)] ?? 'text/plain' });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
}).listen(port, () => console.log(`fixtures on http://localhost:${port}`));
