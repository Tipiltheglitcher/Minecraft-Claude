// Test de la souris : la vue ne doit jamais se « téléporter » quand on tourne la caméra en sautant.
// node tools/mouse-test.mjs [page]
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChromium } from './browser.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer((req, res) => {
  const f = join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, r));
const browser = await launchChromium({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
let fail = 0;
const check = (ok, name, info = '') => { if (!ok) fail++; console.log((ok ? '  OK  ' : ' ÉCHEC ') + name + (info === '' ? '' : ' — ' + info)); };
page.on('pageerror', (e) => check(false, 'erreur dans la page', e.message));
await page.route('**/fonts.googleapis.com/**', (r) => r.abort());
await page.addInitScript(() => localStorage.setItem('mcjs-settings', JSON.stringify({ renderDistance: 3, shaders: 0 })));
await page.goto(`http://localhost:${server.address().port}/${process.argv[2] || 'index.html'}`);
await page.waitForFunction(() => window.game && window.game.ui.menu);
await page.evaluate(() => { window.game.newWorld({ name: 'Souris', seed: '777', gamemode: 'survival', bonus: false }); });
await page.waitForFunction(() => window.game.state === 'playing', null, { timeout: 180000 });

// ----- verrouillage -----
// le système refuse le mouvement brut : on doit retomber sur le verrouillage ordinaire
const fallback = await page.evaluate(async () => {
  const inp = window.game.input, c = inp.canvas, calls = [];
  inp.locked = false;
  inp.dragLook = false;
  c.requestPointerLock = (o) => {
    calls.push(!!o?.unadjustedMovement);
    document.dispatchEvent(new Event('pointerlockerror'));
    return o ? Promise.reject(new DOMException('non', 'NotSupportedError')) : Promise.resolve();
  };
  inp.lockPromise = true;
  inp.requestLock(true);
  await new Promise((r) => setTimeout(r, 50));
  delete c.requestPointerLock;
  return { calls, dragLook: inp.dragLook };
});
check(fallback.calls.join() === 'true,false' && !fallback.dragLook, 'mouvement brut refusé : verrouillage ordinaire', JSON.stringify(fallback));

// ----- mouvements de souris (vrais événements mousemove, horodatés toutes les 16 ms) -----
const turn = (moves, gap = 16) => page.evaluate(([moves, gap]) => {
  const inp = window.game.input;
  inp.locked = true;
  inp.look = { px: 0, py: 0, time: 1000, held: null };
  inp.mouse.dx = inp.mouse.dy = 0;
  let t = 1000;
  for (const [x, y] of moves) {
    const e = new MouseEvent('mousemove', { movementX: x, movementY: y });
    Object.defineProperty(e, 'timeStamp', { value: t += gap });
    window.dispatchEvent(e);
  }
  const r = [inp.mouse.dx, inp.mouse.dy];
  inp.mouse.dx = inp.mouse.dy = 0;
  return r.join();
}, [moves, gap]);
const expect = async (name, moves, want, gap) => { const got = await turn(moves, gap); check(got === want, name, got); };
await expect('rotation normale conservée', [[12, 3], [15, 2], [9, -4]], '36,1');
await expect('à-coup en sens inverse ignoré', [[12, 0], [12, 0], [-700, 0], [12, 0]], '36,0');
await expect('à-coup dans le même sens ignoré', [[12, 0], [12, 0], [700, 0], [12, 0]], '36,0');
await expect('à-coup aller-retour ignoré', [[12, 0], [600, 300], [-600, -300], [12, 0]], '24,0');
await expect('geste rapide conservé en entier', [[5, 0], [60, 0], [400, 20], [700, 30], [500, 10], [80, 0]], '1745,60');
await expect('demi-tour rapide conservé en entier', [[300, 0], [500, 0], [-300, 0], [-600, 0], [-200, 0]], '-300,0');
await expect('image lente : mouvement regroupé conservé', [[40, 0], [900, 0], [40, 0]], '980,0', 120);

// ----- sauter en tournant : position de l'œil image par image, sur un sol plat -----
const jump = await page.evaluate(() => {
  const g = window.game, p = g.player, k = g.settings.keys;
  window.requestAnimationFrame = () => 0; // on fait avancer le jeu à la main
  g.settings.difficulty = 0;
  g.input.locked = true;
  g.ui.menu = null; g.paused = false;
  const X = Math.floor(p.x), Z = Math.floor(p.z), Y = 110;
  for (let x = -20; x <= 20; x++) for (let z = -20; z <= 20; z++) g.world.setBlock(X + x, Y, Z + z, 1);
  const out = [];
  for (const dt of [1000 / 144, 1000 / 60, 1000 / 30]) {
    p.setPos(X + 0.5, Y + 1, Z + 0.5); p.vx = p.vy = p.vz = 0; p.yaw = 0;
    for (const a of ['forward', 'sprint', 'jump']) g.input.keys.add(k[a]);
    let t = g.last, prev = null, speed = 0, turnErr = 0, jumps = p.stats.jumps;
    for (let i = 0; i < 3000 / dt; i++) {
      const yaw = p.yaw;
      g.input.mouse.dx = dt; g.loop(t += dt);
      turnErr = Math.max(turnErr, Math.abs(yaw - p.yaw - dt * 0.0022 * g.settings.sensitivity));
      const r = g.renderer, m = r.view, c = [r.cam.x, r.cam.y, r.cam.z];
      const eye = c.map((v, j) => v - (m[j * 4] * m[12] + m[j * 4 + 1] * m[13] + m[j * 4 + 2] * m[14]));
      if (prev && i > 10) speed = Math.max(speed, Math.hypot(...eye.map((v, j) => v - prev[j])) / dt * 50);
      prev = eye;
    }
    g.input.keys.clear();
    out.push({ ips: Math.round(1000 / dt), sauts: p.stats.jumps - jumps, speed: +speed.toFixed(2), turnErr, y: p.y - Y });
  }
  return out;
});
// en sprint sauté le joueur parcourt moins de 0,8 bloc par tick, montée et balancement compris
for (const j of jump) check(j.sauts >= 3 && j.y >= 1 && j.speed < 0.8 && j.turnErr < 1e-9, `sauter en tournant à ${j.ips} images/s : caméra continue`, `${j.sauts} sauts, ${j.speed} bloc/tick au plus`);

await browser.close();
server.close();
console.log(fail ? `\n${fail} échec(s)` : '\nTout est bon');
process.exit(fail ? 1 : 0);
