// node video/render.mjs                -> video/out/silent.mp4
// node video/render.mjs --stills 0,3   -> video/out/sheet.jpg
import { spawn, execFileSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '..');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};
// Serves only the video folder and the public images, on loopback.
const allowed = [join(root, 'video') + sep, join(root, 'client', 'public') + sep];
const server = createServer((req, res) => {
  const file = resolve(root, `.${decodeURIComponent(req.url.split('?')[0])}`);
  if (!allowed.some((dir) => file.startsWith(dir)) || !types[extname(file)] || !existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': types[extname(file)] });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-gpu'],
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`http://127.0.0.1:${server.address().port}/video/ad.html`);
await page
  .waitForFunction(() => window.SIM?.ready, null, { timeout: 30000 })
  .catch(() => {
    throw new Error(errors.join('\n') || 'page never became ready');
  });
const { duration, fps, hits } = await page.evaluate(() => ({
  duration: window.SIM.duration,
  fps: window.SIM.fps,
  hits: window.SIM.hits,
}));
writeFileSync(join(here, 'out', 'hits.json'), JSON.stringify(hits));
const frame = async (t) =>
  Buffer.from(
    await page.evaluate((s) => {
      window.SIM.render(s);
      return document.getElementById('out').toDataURL('image/jpeg', 0.95).split(',')[1];
    }, t),
    'base64'
  );

mkdirSync(join(here, 'out'), { recursive: true });
const at = process.argv.indexOf('--stills');
if (at > -1) {
  const times = process.argv[at + 1].split(',').map(Number);
  for (const [i, t] of times.entries())
    writeFileSync(join(here, 'out', `still-${String(i).padStart(2, '0')}.jpg`), await frame(t));
  const cols = Math.min(5, times.length);
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-i',
    join(here, 'out', 'still-%02d.jpg'),
    '-vf',
    `scale=360:640,tile=${cols}x${Math.ceil(times.length / cols)}`,
    '-frames:v',
    '1',
    join(here, 'out', 'sheet.jpg'),
  ]);
} else {
  const ff = spawn(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-i',
      '-',
      '-c:v',
      'libx264',
      '-crf',
      '20',
      '-preset',
      'slow',
      '-maxrate',
      '9M',
      '-bufsize',
      '18M',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      join(here, 'out', 'silent.mp4'),
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );
  const total = Math.round(duration * fps);
  for (let i = 0; i < total; i++) {
    if (!ff.stdin.write(await frame(i / fps))) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(`frame ${i}/${total}`);
  }
  ff.stdin.end();
  await new Promise((r, j) => ff.on('close', (c) => (c ? j(new Error(`ffmpeg ${c}`)) : r())));
}
if (errors.length) console.log(errors.join('\n'));
await browser.close();
server.close();
