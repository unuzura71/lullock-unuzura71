// Interactive flow test: drives the real game in headless Chromium — turn the
// ring with the keyboard, settle all three rounds, and reach the breathing cue.
// Usage: node test-flow.mjs   (run from ~/workspace/make-fun/work/lullock-entry)
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire('/home/hatch/workspace/make-fun/work/shot-tools/package.json');
const { chromium } = require('playwright');

const root = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let pathname = url.pathname;
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = join(root, decodeURIComponent(pathname));
  try {
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'content-length': statSync(file).size });
    res.end(readFileSync(file));
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (err) => errors.push(String(err)));
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
await page.waitForTimeout(500);

const state = () => page.evaluate(() => {
  const g = window.__lullock;
  return { angle: g.ring.angle, settles: g.ring.settles, progress: g.ring.progress, phase: g.ring.phase, breath: g.breath.elapsed, breathDone: g.breath.done };
});

console.log('start:', JSON.stringify(await state()));

// 1. Keyboard turning: hold ArrowLeft for 1s, the ring must turn left (slowly).
await page.keyboard.down('ArrowLeft');
await page.waitForTimeout(1000);
await page.keyboard.up('ArrowLeft');
const afterKeys = await state();
console.log('after 1s ArrowLeft:', JSON.stringify(afterKeys));
if (!(afterKeys.angle < -5)) throw new Error('arrow keys did not turn the ring');

// 2. Settle three rounds: nudge the ring near upright, release, wait for the snap.
for (let round = 1; round <= 3; round += 1) {
  await page.evaluate(() => { window.__lullock.ring.angle = 3; });
  await page.evaluate(() => { window.__lullock.ring.release(); });
  await page.waitForTimeout(2500);
  const s = await state();
  console.log(`after settle ${round}:`, JSON.stringify(s));
  if (s.settles !== round) throw new Error(`expected ${round} settles, got ${s.settles}`);
  // Wait out the drift to the next scramble (rounds 1-2 only).
  await page.waitForTimeout(3000);
}
// 3. After the third settle the breathing cue must begin.
await page.waitForTimeout(2500);
const end = await state();
console.log('end:', JSON.stringify(end));
if (end.phase !== 'breath') throw new Error(`expected breath phase, got ${end.phase}`);
if (end.breath <= 0) throw new Error('breath timer did not advance');
if (end.progress < 2.9) throw new Error(`expected progress near 3, got ${end.progress}`);

// 4. Restart with R returns to a fresh night.
await page.keyboard.press('r');
await page.waitForTimeout(300);
const restarted = await state();
console.log('after R:', JSON.stringify(restarted));
if (restarted.phase !== 'play' || restarted.settles !== 0) throw new Error('R did not restart the session');

console.log('page errors:', errors.length === 0 ? 'none' : errors);
if (errors.length > 0) throw new Error('page errors present');
console.log('FLOW TEST PASSED');
await browser.close();
server.close();
