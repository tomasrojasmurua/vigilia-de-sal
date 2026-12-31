/** Capturas de estados concretos de la interfaz. node dev/ui.mjs */
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const which = process.argv[2];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: which === 'lleno' ? { width: 740, height: 360 } : { width: 844, height: 390 } });
p.on('console', (m) => m.type() === 'error' && console.log('CONSOLA', m.text().slice(0, 600))); p.on('pageerror', (e) => console.log('ERROR', e.stack?.slice(0, 500)));
await p.goto('http://localhost:5199/'); await p.getByText('Comenzar').waitFor({ timeout: 40000 });
await p.evaluate(async (which) => {
  const g = window.game, E = await import('/src/core/engine.ts'); g.prefs.hints = ['mover', 'investigar', 'insistir', 'ruido', 'llega', 'noche', 'bolsa', 'sigue', 'provoca', 'fin', 'acto1', 'mano', 'reforzar', 'debilidad', 'acto2', 'acto3', 'ronda'];
  Object.defineProperty(g.stage.tw, 'rate', { get: () => 12, set: () => {} }); g.stage.adapt = () => {};
  const s = E.newGame('bautista', 'vigilia', 5);
  Object.assign(s, { act: 3, tide: 11, tolls: 3, lamps: { faro: 2, capilla: 2, socavon: 2 }, actions: 2, creatures: [{ uid: 1, type: 'doblador', loc: 'salar', hp: 3, stun: 0 }, { uid: 2, type: 'velo', loc: 'salar', hp: 1, stun: 0 }], stage: 2, omen: 'grito' });
  Object.assign(s.hero, { loc: 'salar', hp: 5, luc: 2, ecos: 3, coins: 4, hand: ['nooigo', 'martillo', 'vendas', 'reloj', 'tirosal', 'caracola'], play: [{ id: 'caja', uses: 2, hp: 0, luc: 0 }, { id: 'perro', uses: 0, hp: 2, luc: 1 }, { id: 'insomnio', uses: 0, hp: 0, luc: 0 }] });
  if (which === 'test') s.pending = { kind: 'test', stone: 'campana', insisted: false, skill: 4, added: 0, committed: [], test: { attr: 'temple', diff: 3 }, source: { t: 'toll' }, freeRerolls: 0 };
  // Un lugar tranquilo: node dev/ui.mjs faro
  if (which in s.ecosAt) Object.assign(s, { act: 1, omen: null, tide: 3, stage: 0, lamps: {}, creatures: [{ uid: 1, type: 'salobre', loc: which, hp: 2, stun: 0 }] }, void (s.hero.loc = which));
  if (which === 'historia') s.pending = { kind: 'encounter', id: 'acto3' };
  if (which === 'prep') s.pending = { kind: 'test', stone: null, insisted: false, skill: 0, added: 1, committed: [], test: { attr: 'temple', diff: 3 }, source: { t: 'tide', id: 'coro' }, freeRerolls: 0 };
  if (which === 'lleno') { s.act = 2; s.lamps = {}; s.hero.loc = 'capilla'; s.omen = null; s.creatures.forEach((c) => { c.loc = 'capilla'; }); s.hero.hand = ['nooigo', 'martillo', 'vendas', 'reloj', 'pulso', 'fe', 'instinto', 'oido']; }
  if (which === 'hondo' || which === 'ancla' || which === 'm2') s.pending = { kind: 'test', stone: which, insisted: false, skill: 4, added: 0, committed: [], test: { attr: 'temple', diff: 6 }, source: { t: 'toll' }, freeRerolls: 0 };
  if (which === 'bolsa') setTimeout(() => g.hud.showBag(), 300);
  if (which === 'fin') { s.flags = ['aviso', 'luz', 'badajo']; s.stats.xp = 4; s.over = 'victoria'; }
  await g.begin(s, false); g.stage.rig.snap();
  if (which === 'marea' || which === 'adversidad') { const E2 = await import('/src/core/engine.ts'), A = await import('/src/ui/art.ts'), c = E2.tideCardById(which === 'marea' ? 'zancos' : 'coro'); void g.hud.night({ title: c.title, text: c.text, rule: c.rule, foe: c.effects[0].creature, picture: A.nightPicture(c) }); }
  if (which === 'criatura') document.querySelector('.chip.near').click();
  if (which === 'pistas') { Object.assign(s, { act: 1, omen: null, tide: 3, stage: 0, lamps: {}, creatures: [], actions: 3, heard: 2 }); s.hero.loc = 'muelle'; s.hero.ecos = 2; await g.begin(s, false); g.stage.rig.snap(); }
  if (which === 'cuaderno') { s.heard = 6; s.flags = ['aviso', 'solo']; document.querySelector('.goal').click(); }
  if (which === 'voz') { const S = await import('/src/content/story.ts'); void g.hud.voice(S.FINDS.muelle, S.VOICES[2]); }
  if (which === 'brief') void g.hud.brief({ ...s, act: 1, hero: { ...s.hero, ecos: 1 } });
  if (/^escena\d/.test(which)) { const S = await import('/src/content/story.ts'), all = [...S.intro('ines'), ...S.SCENES[2], ...S.SCENES[3]]; void g.director.tellScene([all[+which.slice(6)], all[0]]); g.stage.rig.snap(); }
  if (which === 'investiga') { Object.assign(s, { act: 1, omen: null, tide: 4, stage: 0, lamps: {}, actions: 2, heard: 2, noise: { muelle: 2 }, creatures: [{ uid: 1, type: 'salobre', loc: 'pulperia', hp: 2, stun: 0 }, { uid: 2, type: 'velo', loc: 'muelle', hp: 1, stun: 0 }], pending: { kind: 'test', stone: null, insisted: false, skill: 0, added: 0, committed: [], test: { attr: 'ingenio', diff: 2 }, source: { t: 'search' }, freeRerolls: 0 } }); s.hero.loc = 'muelle'; s.ecosAt.muelle = 3; await g.begin(s, false); g.stage.rig.snap(); }
  if (which === 'plan') { Object.assign(s, { act: 2, omen: null, tide: 9, stage: 1, lamps: { capilla: 2 }, noise: { salar: 2 } }); s.hero.coins = 9; await g.begin(s, false); g.stage.rig.snap(); s.creatures[1].loc = 'estacion'; await g.act({ a: 'coin' }); }
  if (which === 'ronda') void g.hud.round();
  if (which === 'nombre' || which === 'trato' || which === 'paz') { Object.assign(s, { act: 2, omen: null, tide: 8, stage: 1, lamps: {}, actions: 3, creatures: [{ uid: 1, type: 'vidal', loc: 'muelle', hp: 3, stun: 0, calm: 1 }] }); s.hero.loc = 'muelle'; s.hero.id = 'elvira'; s.hero.coins = 5; s.hero.ecos = 3; await g.begin(s, false); g.stage.rig.snap(); if (which === 'nombre') void g.hud.meet('vidal', s); if (which === 'paz') document.querySelector('.act.peace').click(); }
  if (which === 'encuentro') { Object.assign(s, { act: 1, omen: null, tide: 5, stage: 0, lamps: {}, creatures: [], pending: { kind: 'encounter', id: 'muelle1' } }); s.hero.loc = 'muelle'; await g.begin(s, false); g.stage.rig.snap(); }
  if (which === 'pasos') { ['Fallaste, y El Velo te devuelve el golpe', 'El Salobre oyó ruido y va a Muelle'].forEach((t) => g.hud.tell(t, 4)); g.hud.phase('criaturas', s); g.busy = true; g.hud.render(s, true); }
  if (which === 'menu') { s.creatures = []; }
  if (which === 'menu') document.querySelector('[aria-label="Menú"]').click();
  if (which === 'ayuda') g.screens.help(() => {});
  if (which === 'item') document.querySelector('[aria-label="Caja de música"]').click();
  if (which === 'apuntar') { document.querySelector('[aria-label="Caja de música"]').click(); document.querySelector('.tip .small').click(); g.stage.rig.snap(); }
  if (which === 'mano') document.querySelectorAll('.mini')[1].click();
  if (which === 'debilidad') void g.hud.showCard('insomnio', 30);
  if (which === 'fin') { g.hud.show(false); g.screens.end('victoria', s, 'El mar vuelve', () => {}, () => {}); }
  if (['mazo', 'mejora', 'cambio', 'elige'].includes(which)) { localStorage.setItem('vigilia.diario', JSON.stringify({ ines: { xp: 3, scarHp: 1 } })); await g.choose(); }
}, which);
if (['mazo', 'mejora', 'cambio'].includes(which)) { await p.waitForTimeout(600); await p.getByText('Mazo', { exact: true }).click(); }
if (['mejora', 'cambio'].includes(which)) await p.getByText('Farol de carburo').click();
if (which === 'cambio') await p.getByText('Cambiar por otra').click();
await p.waitForTimeout(1500); console.log(which, JSON.stringify(await p.evaluate(() => window.game.stage.stats()))); await p.screenshot({ path: `.shots/ui-${which}.png` }); await b.close();
