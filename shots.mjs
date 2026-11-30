// Takes Lullock's screenshots: serves game/ on localhost, loads each ?shot=
// scene at 1280x800 in headless Chromium, and saves a JPEG (quality ~80).
// Usage: node shots.mjs   (run from ~/workspace/make-fun/work/lullock-entry)
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire('/home/hatch/workspace/make-fun/work/shot-tools/package.json');
const { chromium } = require('playwright');

const root = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const outDir = resolve(fileURLToPath(new URL('./screenshots', import.meta.url)));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let pathname = url.pathname;
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = join(root, decodeURIComponent(pathname));
  try {
    const size = statSync(file).size;
    res.writeHead(200, {
      'content-type': MIME[extname(file)] ?? 'application/octet-stream',
      'content-length': size,
    });
    res.end(readFileSync(file));
  } catch {
    res.writeHead(404).end('not found');
  }
});

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const port = server.address().port;

const browser = await chromium.launch();
const shots = [
  { name: '1-start.jpg', query: '?shot=start' },
  { name: '2-play.jpg', query: '?shot=play' },
  { name: '3-end.jpg', query: '?shot=end' },
];
for (const shot of shots) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('console', (msg) => console.log(`[${shot.name}] console:`, msg.text()));
  page.on('pageerror', (err) => console.log(`[${shot.name}] pageerror:`, String(err)));
  await page.goto(`http://127.0.0.1:${port}/${shot.query}`, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(outDir, shot.name), type: 'jpeg', quality: 80 });
  console.log('saved', shot.name);
  await page.close();
}
await browser.close();
server.close();
