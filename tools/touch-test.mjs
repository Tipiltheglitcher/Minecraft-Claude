// Test tactile : simule un téléphone (écran tactile, plusieurs doigts) et vérifie les commandes au doigt.
// node tools/touch-test.mjs [page] [téléphone] [étape]   ex. : node tools/touch-test.mjs index.html portrait inventaire
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChromium } from './browser.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const shots = join(root, 'tools/shots');
mkdirSync(shots, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const f = join(root, p);
  if (!existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, r));
const url = `http://localhost:${server.address().port}/${process.argv[2] || 'index.html'}`;
const filter = process.argv[3] || '';
const only = process.argv[4] || '';
const browser = await launchChromium({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

const PHONES = [
  { name: 'paysage', width: 844, height: 390, full: true },
  { name: 'portrait', width: 390, height: 844, full: true },
  { name: 'petit écran', width: 667, height: 375, full: false },
];
let pass = 0, fail = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const phone of PHONES) {
  if (filter && !phone.name.includes(filter)) continue;
  console.log(`\nTéléphone ${phone.name} (${phone.width}×${phone.height})`);
  await testPhone(phone);
}
console.log(`\n${pass} réussis, ${fail} échoués`);
await browser.close();
server.close();
process.exit(fail ? 1 : 0);

async function testPhone(phone) {
  const context = await browser.newContext({
    viewport: { width: phone.width, height: phone.height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text()); });
  await page.route('**/fonts.googleapis.com/**', (r) => r.abort());
  await page.goto(url);
  await page.waitForFunction(() => window.game && window.game.ui.menu);
  const cdp = await context.newCDPSession(page);
  const R = (fn, arg) => page.evaluate(fn, arg);
  const until = (fn, arg, ms = 4000) => page.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
  const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
  const step = async (name, fn) => {
    const t0 = Date.now();
    try { await fn(); pass++; console.log('  OK  ' + name + (process.env.TEMPS ? ` (${Date.now() - t0} ms)` : '')); } catch (e) {
      fail++; console.log(' ÉCHEC ' + name + ' — ' + e.message.split('\n')[0]);
      await page.screenshot({ path: join(shots, `touch_echec_${phone.name.replace(' ', '_')}_${fail}.png`) });
      if (window_ready) await reset();
    }
  };
  let window_ready = false;

  // ----- doigts (événements tactiles réels du navigateur, plusieurs à la fois) -----
  const fingers = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers.entries()].map(([id, [x, y]]) => ({ id, x, y })) });
  const down = (id, p) => { fingers.set(id, p); return send('touchStart'); };
  const move = (id, p) => { fingers.set(id, p); return send('touchMove'); };
  // touchEnd = plus aucun doigt ; s'il en reste, le navigateur compare la liste pour savoir lequel s'est levé
  const up = (id) => { fingers.delete(id); return send(fingers.size ? 'touchMove' : 'touchEnd'); };
  const cancel = () => { fingers.clear(); return cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); };
  const tap = async (p, ms = 40) => { await down(0, p); await sleep(ms); await up(0); };
  const drag = async (id, a, b, n = 6) => { for (let i = 1; i <= n; i++) { await move(id, [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); await sleep(16); } };
  // point de l'écran correspondant à une fraction de l'affichage du jeu (tourné si le téléphone est en portrait)
  const at = (fx, fy, dx = 0, dy = 0) => R(([fx, fy, dx, dy]) => {
    const u = window.game.ui, x = u.viewW() * fx + dx, y = u.viewH() * fy + dy;
    return u.rotated ? [window.innerWidth - y, x] : [x, y];
  }, [fx, fy, dx, dy]);
  // centre d'un élément ; il doit être à l'écran et rien ne doit le recouvrir
  const center = async (get, arg) => {
    const h = await page.evaluateHandle(get, arg);
    const r = await h.evaluate((e) => {
      if (!e) return { err: 'élément absent' };
      const b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2;
      const name = e.className + ' ' + e.textContent.slice(0, 20);
      if (!b.width || x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return { err: `« ${name} » hors de l'écran (${Math.round(x)}, ${Math.round(y)})` };
      const hit = document.elementFromPoint(x, y);
      if (!hit || !(e === hit || e.contains(hit))) return { err: `« ${name} » recouvert par « ${hit && hit.className} »` };
      return { p: [x, y] };
    });
    if (r.err) throw new Error(r.err);
    return r.p;
  };
  const button = (text) => center((t) => [...document.querySelectorAll('#ui button')].find((b) => b.textContent === t), text);
  const tb = (name) => center((n) => window.game.ui.tb[n], name);
  const hot = (i) => center((i) => window.game.ui.hotSlots[i], i);
  const slot = (group, i) => center(([g, i]) => window.game.ui.screen[g][i].el, [group, i]);

  // ----- création du monde, au doigt -----
  await step('menus au doigt : créer un monde', async () => {
    await R(() => { const g = window.game; Object.assign(g.settings, { renderDistance: 2, difficulty: 0, doMobSpawning: false, doDaylightCycle: false, resolution: 0.4, clouds: false }); g.applySettings(); });
    await tap(await button('Solo'));
    assert(await until(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'Nouveau monde')), 'liste des mondes absente');
    await tap(await button('Nouveau monde'));
    assert(await until(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'Créer le monde')), 'formulaire absent');
    await R(() => { document.querySelectorAll('.form input')[1].value = '4242'; });
    await tap(await button('Créer le monde'));
    assert(await until(() => window.game.state === 'playing', null, 120000), 'le monde ne se lance pas');
    assert(await R(() => window.game.ui.touchMode), 'le mode tactile s\'est désactivé');
  });
  await until(() => window.game.state === 'playing', null, 120000);
  await R(async () => {
    const ids = await import('/src/data/ids.js');
    window.B = ids.B; window.I = ids.I;
    const p = window.game.player;
    window.O = { x: Math.floor(p.x), y: Math.min(100, Math.floor(p.y) + 20), z: Math.floor(p.z) };
  });
  // terrain plat, survie, inventaire vide, regard droit devant
  async function reset() {
    if (fingers.size) await cancel();
    await R(() => {
      const g = window.game, w = g.world, p = g.player, { x, y, z } = window.O;
      if (g.ui.chatOpen) g.ui.closeChat(true);
      g.ui.closeScreen(true); if (g.ui.menu) g.ui.closeMenu(false);
      g.paused = false;
      g.input.releaseAll(); g.ui.tb.sneak.classList.remove('on');
      g.settings.toggleSneak = false;
      for (const e of w.entities) if (e !== p) e.removed = true;
      for (let dx = -14; dx <= 14; dx++) for (let dz = -14; dz <= 14; dz++) {
        if (w.getBlock(x + dx, y - 1, z + dz) !== window.B.dirt) w.setBlock(x + dx, y - 1, z + dz, window.B.dirt, 0, false);
        for (let dy = 0; dy < 5; dy++) if (w.getBlock(x + dx, y + dy, z + dz)) w.setBlock(x + dx, y + dy, z + dz, 0, 0, false);
      }
      Object.assign(p, { vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, creative: false, gamemode: 'survival', flying: false, health: 20, food: 20 });
      p.setPos(x + 0.5, y, z + 0.5);
      p.inventory.slots.fill(null); p.inventory.sel = 0; p.inventory.changed();
    });
    await until(() => window.game.player.onGround);
    await sleep(350); // pas de double appui entre deux étapes
  }
  window_ready = true;
  const scene = async (name, fn) => { if (only && !name.includes(only)) return; await reset(); await step(name, fn); };
  const pos = () => R(() => { const p = window.game.player; return { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch }; });
  const give = (list) => R((l) => { const inv = window.game.player.inventory; for (const [i, key, n] of l) inv.slots[i] = { id: window.I[key] || window.B[key], count: n }; inv.changed(); }, list);
  const counts = (list) => R((l) => l.map((i) => { const s = window.game.player.inventory.slots[i]; return s ? s.count : 0; }), list);
  const openInv = async () => { await tap(await tb('inv')); assert(await until(() => !!window.game.ui.screen), 'l\'inventaire ne s\'ouvre pas'); await sleep(60); };

  await scene('boutons visibles, à l\'écran, sans se chevaucher', async () => {
    const p = await R(() => {
      const u = window.game.ui, out = [];
      const list = [...Object.entries(u.tb), ['barre d\'action', u.hotbar]].map(([n, e]) => [n, e.getBoundingClientRect()]);
      for (const [n, r] of list) if (r.width < 30 || r.height < 30 || r.left < 0 || r.top < 0 || r.right > window.innerWidth || r.bottom > window.innerHeight) out.push(n + ' hors écran');
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i][1], b = list[j][1];
        if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) out.push(list[i][0] + ' / ' + list[j][0]);
      }
      return out;
    });
    assert(!p.length, p.join(', '));
    await page.screenshot({ path: join(shots, `touch_${phone.name.replace(' ', '_')}.png`) });
  });
  await scene('joystick : avancer, sprinter, reculer, s\'arrêter', async () => {
    const a = await at(0.2, 0.6);
    const go = async (dx, dy) => at(0.2, 0.6, dx, dy);
    const Rj = await R(() => window.game.ui.joyRadius);
    await down(0, a); await move(0, await go(0, -Rj * 0.6));
    assert(await until(() => window.game.player.z < window.O.z - 0.5), 'n\'avance pas');
    assert(!(await R(() => window.game.player.sprinting)), 'sprinte sans pousser à fond');
    await move(0, await go(0, -Rj * 1.3));
    assert(await until(() => window.game.player.sprinting), 'ne sprinte pas');
    await move(0, await go(0, Rj * 1.5));
    const z = (await pos()).z;
    assert(await until((z) => window.game.player.z > z + 0.5, z), 'ne recule pas');
    await up(0);
    assert(await until(() => Math.hypot(window.game.player.vx, window.game.player.vz) < 0.01), 'ne s\'arrête pas');
  });
  await scene('regarder en glissant à droite', async () => {
    const a = await at(0.7, 0.5), b = await at(0.7, 0.5, 60, 40);
    await down(0, a); await drag(0, a, b); await sleep(100); await up(0); await sleep(100);
    const p = await pos();
    assert(p.yaw < -0.1 && p.pitch < -0.05, JSON.stringify(p));
    assert(!(await R(() => window.game.player.stats.blocksMined)), 'a miné en regardant');
  });
  await scene('marcher et regarder en même temps', async () => {
    const a = await at(0.2, 0.6), b = await at(0.7, 0.5);
    await down(0, a); await move(0, await at(0.2, 0.6, 0, -40));
    await down(1, b); await drag(1, b, await at(0.7, 0.5, 60, 0));
    assert(await until(() => window.game.player.yaw < -0.1 && window.game.player.z < window.O.z - 0.3), JSON.stringify(await pos()));
    await up(1);
    const z = (await pos()).z;
    assert(await until((z) => window.game.player.z < z - 0.3, z), 'lever un doigt arrête la marche');
    await up(0);
  });
  await scene('appui bref : poser un bloc', async () => {
    await give([[0, 'stone', 5]]);
    await R(() => { window.game.player.pitch = -0.9; }); await sleep(150);
    await tap(await at(0.7, 0.5));
    assert(await until(() => window.game.player.inventory.slots[0].count === 4), 'rien posé');
    await sleep(400);
    assert((await counts([0]))[0] === 4, 'plusieurs blocs posés');
  });
  await scene('geste annulé par le téléphone : aucun bloc posé', async () => {
    await give([[0, 'stone', 5]]);
    await R(() => { window.game.player.pitch = -0.9; }); await sleep(150);
    await down(0, await at(0.7, 0.5)); await sleep(30); await cancel(); await sleep(400);
    assert((await counts([0]))[0] === 5, 'un bloc a été posé');
  });
  await scene('appui long : miner, puis arrêter en levant le doigt', async () => {
    await R(() => { window.game.player.pitch = -0.9; }); await sleep(150);
    const n = await R(() => window.game.player.stats.blocksMined);
    await down(0, await at(0.7, 0.5));
    assert(await until((n) => window.game.player.stats.blocksMined > n, n, 8000), 'bloc non miné');
    await up(0);
    assert(await until(() => !window.game.input.mouse.left && !window.game.interaction.breaking), 'continue de miner');
  });
  await scene('appui long avec de la nourriture : manger', async () => {
    await give([[0, 'bread', 2]]);
    await R(() => { window.game.player.food = 8; });
    await down(0, await at(0.7, 0.5));
    assert(await until(() => window.game.player.food > 8, null, 8000), 'n\'a pas mangé');
    await up(0);
    assert(await until(() => !window.game.input.mouse.right), 'continue d\'utiliser');
  });
  await scene('créature : appui bref = un coup, doigt maintenu = plusieurs coups', async () => {
    await R(() => { const { x, y, z } = window.O; const c = window.C = window.game.world.spawn('cow', x + 0.5, y, z - 1.5); c.tick = () => {}; window.hits = 0; c.damage = () => { window.hits++; return false; }; window.game.player.pitch = -0.3; });
    assert(await until(() => !!window.game.targetEntity), 'vache non visée');
    await tap(await at(0.7, 0.5));
    assert(await until(() => window.hits === 1), 'pas de coup');
    await down(0, await at(0.7, 0.5));
    assert(await until(() => window.hits >= 4, null, 6000), 'pas de coups répétés');
    await up(0);
  });
  await scene('sauter, et voler en créatif par double appui', async () => {
    const j = await tb('jump');
    await down(0, j);
    assert(await until(() => window.game.player.y > window.O.y + 0.3), 'ne saute pas');
    await up(0);
    await until(() => window.game.player.onGround); await sleep(350);
    await R(() => { window.game.player.creative = true; window.game.player.gamemode = 'creative'; });
    await tap(j, 30); await sleep(60); await tap(j, 30);
    assert(await until(() => window.game.player.flying), 'ne vole pas');
  });
  const sneaking = (v) => until((v) => !!window.game.player.input.sneak === v && window.game.ui.tb.sneak.classList.contains('on') === v, v, 2000);
  await scene('s\'accroupir : bascule', async () => {
    const s = await tb('sneak');
    await tap(s); assert(await sneaking(true), 'ne s\'accroupit pas');
    await tap(s); assert(await sneaking(false), 'ne se relève pas');
  });
  await scene('s\'accroupir avec l\'option « Basculer »', async () => {
    await R(() => { window.game.settings.toggleSneak = true; });
    const s = await tb('sneak');
    await tap(s); assert(await sneaking(true), 'ne s\'accroupit pas');
    await tap(s); assert(await sneaking(false), 'ne se relève pas');
  });
  await scene('s\'accroupir : bouton et joueur d\'accord après le chat', async () => {
    await tap(await tb('sneak')); assert(await sneaking(true), 'ne s\'accroupit pas');
    await R(() => { window.game.ui.openChat(''); window.game.ui.closeChat(true); });
    await sleep(200);
    const s = await R(() => [!!window.game.player.input.sneak, window.game.ui.tb.sneak.classList.contains('on')]);
    assert(s[0] === s[1], `joueur accroupi : ${s[0]}, bouton allumé : ${s[1]}`);
  });
  await scene('jeter un objet, choisir une case, appui long sur une case', async () => {
    await give([[0, 'stone', 5], [3, 'dirt', 5]]);
    await tap(await tb('drop'));
    assert(await until(() => window.game.player.inventory.slots[0].count === 4), 'rien jeté');
    await tap(await hot(3));
    assert(await until(() => window.game.player.inventory.sel === 3), 'case non choisie');
    await sleep(700);
    assert((await counts([3]))[0] === 5, 'objet jeté par un appui bref');
    await tap(await hot(3), 750);
    assert((await counts([3]))[0] === 4, 'appui long : ' + (await counts([3]))[0]);
  });
  await scene('pause puis reprise au doigt', async () => {
    await tap(await tb('pause'));
    assert(await until(() => window.game.paused), 'pas de pause');
    await sleep(100);
    await tap(await button('Reprendre la partie'));
    assert(await until(() => !window.game.paused && !window.game.ui.menu), 'pas de reprise');
    await sleep(700);
    const s = await R(() => ({ tactile: window.game.ui.touchMode, souris: window.game.input.locked, pause: window.game.paused }));
    assert(s.tactile && !s.souris && !s.pause, JSON.stringify(s));
  });
  await scene('inventaire : prendre, poser, moitié, un par un', async () => {
    await give([[9, 'stone', 8]]);
    await openInv();
    await tap(await slot('mainSlots', 0)); await sleep(350);
    assert(await R(() => window.game.ui.cursor?.count === 8), 'pile non prise');
    await tap(await slot('mainSlots', 1)); await sleep(350);
    assert((await counts([10]))[0] === 8, 'pile non posée');
    await tap(await slot('mainSlots', 1), 500); await sleep(50);
    assert(await R(() => window.game.ui.cursor?.count === 4), 'moitié non prise');
    await tap(await slot('mainSlots', 2), 500); await sleep(50);
    assert(String(await counts([10, 11])) === '4,1', 'dépôt d\'un objet : ' + await counts([10, 11]));
    await tap(await center(() => document.querySelectorAll('.pbtn')[1]));
    assert(await until(() => !window.game.ui.screen && !window.game.ui.cursor), 'ne se ferme pas');
    assert(await R(() => window.game.player.inventory.slots.reduce((n, s) => n + (s ? s.count : 0), 0) === 8), 'objets perdus');
    await sleep(500);
    assert(await R(() => window.game.ui.touchMode && !window.game.input.locked && !window.game.paused), 'souris capturée ou jeu en pause');
  });
  await scene('inventaire : glisser une pile, un objet par case, déplacement rapide', async () => {
    await give([[9, 'stone', 8]]);
    await openInv();
    const s = []; for (let i = 0; i < 5; i++) s.push(await slot('mainSlots', i));
    await down(0, s[0]); await drag(0, s[0], s[2]); await up(0); await sleep(350);
    assert(String(await counts([9, 10, 11])) === '0,0,8', 'pile glissée : ' + await counts([9, 10, 11]));
    await tap(s[2]); await sleep(350);
    await down(0, s[0]); await drag(0, s[0], s[4], 12); await up(0); await sleep(50);
    assert(String(await counts([9, 10, 11, 12, 13])) === '1,1,1,1,1', 'un par case : ' + await counts([9, 10, 11, 12, 13]));
    await tap(await slot('mainSlots', 8)); await sleep(350);
    await tap(await center(() => document.querySelector('.pbtn'))); await sleep(50);
    await tap(await slot('mainSlots', 8)); await sleep(50);
    assert((await counts([17]))[0] === 0 && (await counts([0]))[0] === 3, 'déplacement rapide');
  });
  await scene('inventaire fermé pendant un appui : pas d\'objet coincé', async () => {
    await give([[9, 'stone', 8]]);
    await openInv();
    await down(0, await slot('mainSlots', 0)); await sleep(50);
    await R(() => window.game.ui.closeScreen(true));
    await sleep(500); await up(0); await sleep(50);
    assert(await R(() => !window.game.ui.cursor) && (await counts([9]))[0] === 8, 'objet resté au bout du doigt');
  });
  await scene('livre de recettes au doigt', async () => {
    await give([[9, 'oak_log', 4]]);
    await openInv();
    await tap(await center(() => document.querySelector('.rbitem:not(.missing)')));
    assert(await until(() => !!window.game.ui.screen.result), 'recette non placée');
    await tap(await slot('slots', await R(() => window.game.ui.screen.slots.indexOf(window.game.ui.screen.resultSlot))));
    assert(await until(() => window.game.ui.cursor?.count === 4), 'résultat non pris');
  });
  await scene('inventaire créatif : défiler, prendre, changer d\'onglet', async () => {
    await R(() => { window.game.player.creative = true; window.game.player.gamemode = 'creative'; });
    await openInv();
    const a = await center(() => document.querySelectorAll('.cgrid .slot')[30]);
    const up60 = (await at(0, 0, 0, -60)), o = await at(0, 0);
    await down(0, a); await drag(0, a, [a[0] + up60[0] - o[0], a[1] + up60[1] - o[1]]); await up(0); await sleep(300);
    assert(await R(() => document.querySelector('.cgrid').scrollTop > 10 && !window.game.ui.cursor), 'la liste ne défile pas');
    await R(() => { document.querySelector('.cgrid').scrollTop = 0; }); await sleep(600);
    await tap(await center(() => document.querySelectorAll('.cgrid .slot')[1]));
    assert(await until(() => !!window.game.ui.cursor), 'objet non pris');
    await tap(await slot('hotSlots', 4)); await sleep(100);
    assert((await counts([4]))[0] > 0, 'objet non posé');
    await tap(await button('Combat'));
    assert(await until(() => window.game.ui.screen.cat === 4), 'onglet non changé');
  });
  await scene('options au doigt : faire défiler et bouger un curseur', async () => {
    await R(() => window.game.ui.openOptions(() => window.game.ui.closeMenu(false)));
    await sleep(100);
    const v = await R(() => window.game.settings.fov);
    const s = await center(() => document.querySelector('#opt-fov'));
    const o = await at(0, 0), right = await at(0, 0, 50, 0);
    await down(0, s); await drag(0, s, [s[0] + right[0] - o[0], s[1] + right[1] - o[1]]); await up(0); await sleep(100);
    const v2 = await R(() => window.game.settings.fov);
    await R(() => { window.game.settings.fov = 70; window.game.applySettings(); });
    assert(v2 > v + 5, `le curseur ne suit pas le doigt : ${v} → ${v2}`);
    const n = await center(() => document.querySelector('.options button.opt'));
    const t = await at(0, 0, 0, -50);
    await down(0, n); await drag(0, n, [n[0] + t[0] - o[0], n[1] + t[1] - o[1]]); await up(0); await sleep(200);
    assert(await R(() => document.querySelector('.options').scrollTop > 10 || document.querySelector('.menu').scrollTop > 10), 'la liste ne défile pas');
  });
  await scene('ouvrir un coffre d\'un appui, tout tient à l\'écran', async () => {
    await R(() => { const { x, y, z } = window.O; window.game.world.setBlock(x, y, z - 2, window.B.chest); window.game.player.pitch = -0.6; });
    await sleep(200);
    await tap(await at(0.7, 0.5));
    assert(await until(() => !!window.game.ui.screen), 'coffre fermé'); await sleep(100);
    await slot('slots', 0); await slot('hotSlots', 8);
    await center(() => document.querySelectorAll('.pbtn')[1]);
  });
  await scene('échanger avec un villageois au doigt', async () => {
    await R(() => {
      const { x, y, z } = window.O, g = window.game; const v = g.world.spawn('villager', x + 0.5, y, z - 2.5);
      v.trades = [0, 1].map(() => ({ buy: [window.I.emerald, 1], sell: [window.I.bread, 3], uses: 0, max: 5 }));
      window.V = v;
    });
    await give([[0, 'emerald', 3]]);
    await R(() => window.game.ui.openTrading(window.V)); await sleep(150);
    const bad = await R(() => { const b = [...document.querySelectorAll('.trade')].map((r) => { const a = r.getBoundingClientRect(), c = r.querySelector('button').getBoundingClientRect(); return c.top >= a.top - 1 && c.bottom <= a.bottom + 1 && c.left >= a.left - 1 && c.right <= a.right + 1; }); return b.some((x) => !x); });
    await page.screenshot({ path: join(shots, `touch_echange_${phone.name.replace(' ', '_')}.png`) });
    assert(!bad, 'bouton « Échanger » sorti de sa ligne');
    await tap(await center(() => document.querySelectorAll('.trade button')[1]));
    assert(await until(() => window.V.trades[1].uses === 1), 'échange non fait');
  });
  await scene('chat : envoyer avec un clavier Android, fermer sans clavier', async () => {
    await tap(await tb('chat'));
    assert(await until(() => window.game.ui.chatOpen && document.activeElement === window.game.ui.chatInput), 'chat fermé');
    await R(() => { const i = window.game.ui.chatInput; i.value = 'bonjour'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: '', keyCode: 13, bubbles: true, cancelable: true })); });
    assert(await until(() => !window.game.ui.chatOpen, null, 1000), 'Entrée d\'un clavier Android ignorée');
    assert(await R(() => window.game.ui.chatLines.at(-1).textContent.includes('bonjour')), 'message absent');
    await sleep(100); await tap(await tb('chat')); await sleep(200);
    await tap(await at(0.8, 0.4));
    assert(await until(() => !window.game.ui.chatOpen, null, 1000), 'impossible de fermer le chat au doigt');
  });
  if (phone.full) await scene('générique : le passer au doigt', async () => {
    await R(() => { window.fini = false; window.game.ui.openCredits(false, () => { window.fini = true; }); });
    await sleep(200);
    const p = await at(0.5, 0.5);
    await tap(p, 30); await sleep(80); await tap(p, 30);
    const ok = await until(() => window.fini, null, 1500);
    await R(() => window.game.ui.setHudVisible(true));
    assert(ok, 'double appui sans effet');
  });
  await step('aucune erreur dans la page', async () => assert(!errors.length, errors.slice(0, 3).join(' | ')));
  await context.close();
}
