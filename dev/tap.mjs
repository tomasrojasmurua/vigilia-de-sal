/** Recorre el uso de cartas con toques reales: cambiar mano, jugar, robar, ficha y reforzar. node dev/tap.mjs */
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
p.setDefaultTimeout(9000); const t0 = Date.now(); let bad = 0; const fail = (m) => { bad++; console.log('FALLO', m); };
p.on('pageerror', (e) => fail(e.stack?.slice(0, 400)));
await p.goto('http://localhost:5199/'); await p.getByText('Comenzar').waitFor({ timeout: 40000 });
await p.evaluate(async () => {
  const g = window.game, E = await import('/src/core/engine.ts');
  Object.defineProperty(g.stage.tw, 'rate', { get: () => 12, set: () => {} }); g.stage.adapt = () => {}; g.stage.renderer.render = () => {};
  const s = E.newGame('elvira', 'calma', 8); s.creatures = []; s.bag = ['hondo']; s.hero.coins = 9; s.actions = 9; s.hero.deck = ['lente', 'barreta', 'camara', 'farol']; s.hero.hand = ['trompeta', 'caja', 'contener', 'telegrafista'];
  await g.begin(s, false);
});
const st = () => p.evaluate(() => { const { hero: h, actions, canRedraw, pending } = window.game.state; return { hand: h.hand, play: h.play.map((x) => x.id), coins: h.coins, actions, canRedraw, pending: pending?.kind }; });
const ready = () => p.waitForFunction(() => !window.game.busy, null, { timeout: 9000 });
const open = async (i) => { await ready(); await p.locator('.mini').nth(i).tap({ position: { x: 14, y: 40 } }); await p.locator('.tray.show').waitFor(); };
const tapText = async (t) => { await p.locator('.tray').getByText(t, { exact: true }).tap(); await p.waitForTimeout(150); await ready(); };
const want = async (name, f) => { const s = await st(); if (f(s)) console.log('bien', name, Date.now() - t0); else fail(name + ' ' + JSON.stringify(s)); };
await open(0); await tapText('Jugar'); await want('jugar apoyo', (s) => s.play[0] === 'trompeta' && s.coins === 6 && s.actions === 8 && !s.canRedraw);
await open(1); await tapText('Jugar'); await want('suceso rápido', (s) => s.actions === 8 && s.coins === 5);
await open(0); await tapText('Robar carta'); await want('robar', (s) => s.hand.length === 3 && s.actions === 7);
await open(0); await tapText('Pedir ficha'); await want('ficha', (s) => s.coins === 6);
await open(0); await p.getByLabel('Cerrar', { exact: true }).tap(); await want('cerrar', () => true);
await p.locator('.act', { hasText: 'Investigar' }).tap(); await p.waitForTimeout(200); await ready();
await want('prueba', (s) => s.pending === 'test');
const n = (await st()).hand.length; await p.locator('.mini.good').first().tap({ position: { x: 14, y: 40 } }); await p.waitForTimeout(200); await ready(); await want('comprometer', (s) => s.hand.length === n - 1 && s.pending === 'test');
await p.getByText('Sacar piedra', { exact: true }).tap(); await p.waitForTimeout(200); await ready();
if ((await st()).pending) { await p.getByText('Aceptar', { exact: true }).tap(); await p.waitForTimeout(200); await ready(); }
await want('resolver', (s) => !s.pending);
await b.close(); console.log(bad ? `${bad} fallos` : 'todo bien'); process.exit(bad ? 1 : 0);
