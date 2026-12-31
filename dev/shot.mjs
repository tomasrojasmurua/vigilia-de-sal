/** Captura rápida: node dev/shot.mjs salida.png "ruta" [ancho alto] */
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [, , out, path, w = 1200, h = 640] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DPR ?? 1) });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 900)));
p.on('pageerror', (e) => console.log('ERROR', e.message));
await p.goto(`http://localhost:5199/${path}`);
await p.waitForFunction(() => document.title === 'listo', null, { timeout: 40000 }).catch(() => console.log('sin listo'));
await p.screenshot({ path: out });
await b.close();
