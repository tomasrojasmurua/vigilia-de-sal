/** Recorre la interfaz real con toques y captura cada paso. node dev/play.mjs [url] */
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const url = process.argv[2] ?? 'http://localhost:5199/', dir = '.shots';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 } });
p.on('console', (m) => m.type() === 'error' && console.log('CONSOLA', m.text().slice(0, 600)));
p.on('pageerror', (e) => console.log('ERROR', e.stack?.slice(0, 600)));
const t0 = Date.now(), log = (m) => console.log(((Date.now() - t0) / 1000).toFixed(1), m);
await p.goto(url);
const fast = (n) => p.evaluate((n) => { const g = window.game; let r = n; Object.defineProperty(g.stage.tw, 'rate', { get: () => r, set: () => {}, configurable: true }); g.stage.rig.update = ((f) => function (dt, t) { f.call(this, dt * n, t); })(Object.getPrototypeOf(g.stage.rig).update); }, n);
await p.getByText('Comenzar').waitFor({ timeout: 40000 }); await fast(8); await p.waitForTimeout(1500);
await p.screenshot({ path: `${dir}/p1.png` }); log('título');
await p.getByText('Comenzar').click(); await p.getByText('Velar').waitFor(); await p.waitForTimeout(2500);
await p.screenshot({ path: `${dir}/p2.png` }); log('elección');
await p.getByLabel('Siguiente').click(); await p.waitForTimeout(1200); await p.screenshot({ path: `${dir}/p3.png` });
await p.getByText('Velar').click();
for (let i = 0; i < 3; i++) { await p.locator('.panel.note.show').waitFor({ timeout: 20000 }); await p.locator('.panel').click(); await p.waitForTimeout(150); }
await p.locator('.act.end').waitFor({ timeout: 20000 }); await p.waitForTimeout(1500); await p.screenshot({ path: `${dir}/p4.png` }); log('partida');
await p.getByText('Investigar').click(); await p.locator('.panel.test.show, .act.end').first().waitFor({ timeout: 20000 }); await p.waitForTimeout(700); await p.screenshot({ path: `${dir}/p5.png` });
if (await p.locator('.panel.test.show').count()) await p.getByText('Aceptar').click();
await p.locator('.act.end').waitFor({ timeout: 20000 }); log('prueba');
await p.locator('.act.end').click(); await p.locator('.panel.story.show').waitFor({ timeout: 30000 }); await p.waitForTimeout(1200); await p.screenshot({ path: `${dir}/p6.png` }); log('encuentro');
console.log(JSON.stringify(await p.evaluate(() => window.game.stage.stats())));
await b.close();
