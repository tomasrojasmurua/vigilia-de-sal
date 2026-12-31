import type { Audio, Voice } from '../audio/audio.ts';
import { encounterById, secretById, tideCardById } from '../core/engine.ts';
import { NAMED, SETTLE } from '../content/named.ts';
import { CREATURES } from '../content/creatures.ts';
import { Narrator } from './narrator.ts';
import type { CreatureId, GameEvent, GameState, LocId } from '../core/types.ts';
import { HEROES } from '../content/heroes.ts';
import { CARDS } from '../content/cards.ts';
import { PAYBACK, SCENARIO } from '../content/scenario.ts';
import type { Stage } from '../render/stage.ts';
import { nightPicture } from '../ui/art.ts';
import { FINDS, LAMPS, PLACES, sceneOf, VOICES, type Page } from '../content/story.ts';
import { LOCATIONS } from '../content/locations.ts';
import { tell, type Hud } from '../ui/hud.ts';

type Of<K extends GameEvent['e']> = Extract<GameEvent, { e: K }>;

/** Convierte los eventos del motor en cámara, animación, sonido y texto, uno tras otro. */
export class Director {
  private view = { hp: 0, luc: 0, ecos: 0, coins: 0, tide: 0 };
  private noise: Partial<Record<LocId, number>> = {};
  private here: LocId = 'pulperia';
  private away = false;
  private night = false;
  /** El primer anuncio del Oyente se lee entero; los demás pasan de largo. */
  private warned = false;
  private readonly voice = new Narrator();

  constructor(private readonly stage: Stage, private readonly audio: Audio, private readonly hud: Hud, private readonly once: (id: string) => boolean) {}

  /** Coloca la escena tal como dice el estado, sin animar. */
  sync(s: GameState) {
    this.here = s.hero.loc; this.noise = { ...s.noise };
    this.view = { hp: s.hero.hp, luc: s.hero.luc, ecos: s.hero.ecos, coins: s.hero.coins, tide: s.tide };
    this.stage.syncCreatures(s.creatures); this.stage.setCrowd(s.tide / s.tideMax);
    for (const [l, n] of Object.entries(s.ecosAt)) this.stage.echoes.set(l as LocId, n);
    for (const l of Object.keys(s.ecosAt) as LocId[]) this.stage.marks.set(l, { noise: s.noise[l] ?? 0 });
    for (const l of SCENARIO.lamps.at) if ((s.lamps[l] ?? 0) >= SCENARIO.lamps.need) void this.stage.lightLamp(l, true);
    this.mood(s);
  }
  mood(s: GameState) {
    this.audio.tension = Math.min(1, 0.08 + 0.5 * (s.tide / s.tideMax) + 0.16 * (s.act - 1) + 0.12 * s.creatures.filter((c) => c.loc === s.hero.loc).length);
    this.audio.panic = 1 - Math.min(s.hero.luc / HEROES[s.hero.id].luc, s.hero.hp / HEROES[s.hero.id].hp);
  }
  private home(lag = 2.6) { this.stage.focus(this.here, { lag }); this.away = false; }
  private look(l: LocId) { if (l !== this.here) { this.stage.focus(l, { dist: 11, lag: 4.6 }); this.away = true; return this.stage.tw.wait(0.34); } return Promise.resolve(); }

  async play(events: readonly GameEvent[], s: GameState, before: GameState) {
    this.voice.begin(before);
    // La noche dura desde que terminas el día hasta que amanece, aunque te pregunten algo en medio.
    this.night = events.some((e) => e.e === 'night') || before.pending?.kind === 'encounter' || before.pending?.kind === 'test' && ['choice', 'tide'].includes(before.pending.source.t);
    for (let i = 0; i < events.length; i++) {
      const e = events[i]!; if (e.e === 'dawn') this.night = false;
      if (e.e === 'creep') {
        // Todos se mueven a la vez, vistos desde lo alto.
        const all: Of<'creep'>[] = [];
        while (events[i]?.e === 'creep') all.push(events[i++] as Of<'creep'>);
        i--; await this.creep(all, s);
      } else await this.one(e, s, events[i + 1]);
    }
    if (this.away && !s.over) this.home();
  }
  private async creep(all: Of<'creep'>[], s: GameState) {
    // Primero, quien viene hacia ti.
    const lines = [...all].sort((a, b) => Number(b.path.at(-1) === this.here) - Number(a.path.at(-1) === this.here)).map((c) => this.voice.line(c, s)!); for (const l of lines.reverse()) this.hud.tell(l, s.round);
    const [x, y, z] = this.stage.world.nodes[this.here];
    this.stage.rig.look(x * 0.75, y, z * 0.7, { dist: 21, pitch: 0.86, lag: 2.6 }); this.away = true;
    await this.stage.tw.wait(0.5);
    await Promise.all(all.map((c, i) => this.stage.creep(c.uid, c.path, () => { if (i < 2) this.audio.step(0.6); })));
    const near = all.filter((c) => c.path[c.path.length - 1] === this.here);
    this.home();
    if (near[0]) { this.audio.voice(this.stage.creatures.get(near[0].uid)!.kind as Voice); this.stage.dread = 0.4; await this.stage.tw.wait(0.5); await this.meet(this.stage.creatures.get(near[0].uid)!.kind as CreatureId, s); }
  }
  /** Encuadre de una página de la historia. El texto va abajo, así que se apunta algo más bajo que el sujeto. */
  frame(p: Page) {
    const { rig, world } = this.stage, n = (l: LocId) => world.nodes[l]; this.audio.card(); if (!p.look) return; this.away = true;
    if (p.look === 'bahia') { const [x, y, z] = n('lecho'); rig.look(x + 1, y - 0.6, z, { dist: 21, pitch: 0.42, yaw: 0.25, lag: 1.1 }); }
    else if (p.look === 'investigador') { const [x, y, z] = n(this.here); rig.look(x, y + 0.45, z, { dist: 6.4, pitch: 0.2, yaw: 0.12, lag: 1.6 }); }
    else if (p.look === 'oyente') { const [x, , z] = world.listener; rig.look(x, 1.4, z + 1, { dist: 16, pitch: 0.2, yaw: 0, lag: 1.6 }); }
    else { const [x, y, z] = n(p.look); rig.look(x, y, z, { dist: 12.5, pitch: 0.42, yaw: 0.16, lag: 1.5 }); }
  }
  tellScene(pages: readonly Page[]) { return this.hud.scene(pages, (p) => this.frame(p)); }
  /** La primera vez que aparece una especie se presenta su carta. */
  private async meet(type: CreatureId, s: GameState) { if (this.once(`criatura-${type}`)) await this.hud.meet(type, s); }
  private meters(s: GameState) { this.hud.meters(this.view, s); }

  private async one(e: GameEvent, s: GameState, next?: GameEvent): Promise<void> {
    const { stage, audio, hud } = this, tw = stage.tw, line = this.voice.line(e, s);
    if (line) hud.tell(line, s.round);
    switch (e.e) {
      case 'walk': this.here = e.to; for (const l of Object.keys(s.ecosAt) as LocId[]) stage.marks.set(l, { reach: 0 }); await stage.walkHero(e.from, e.to, () => audio.step());
        if (this.once(`lugar-${e.to}`)) await hud.read(LOCATIONS[e.to].name, PLACES[e.to], 'lead', '', 'Llegas por primera vez');
        for (const c of s.creatures) if (c.loc === e.to && stage.creatures.get(c.uid)?.loc === e.to) await this.meet(c.type, s);
        break;
      case 'stone':
        hud.showSum(e); await stage.bag.draw(e.stone, e.again, { stir: () => audio.card(), land: () => { audio.die(); hud.showSum(e, true); if (e.stone === 'hondo') { audio.unravel(); stage.dread = Math.max(stage.dread, 0.5); } } });
        await tw.wait(0.34); break;
      case 'bag': audio.die(); await stage.bag.draw(e.stone, false, { stir: () => {}, land: () => audio.die() }); await tw.wait(0.7); await stage.bag.clear(); break;
      case 'result': {
        hud.hidePanel();
        if (e.ok) audio.success(); else audio.fail();
        await stage.bag.clear();
        if (e.source.t === 'attack') await stage.heroStrike(e.source.uid, () => { if (e.ok) audio.hit(); else audio.step(0.5); });
        break;
      }
      case 'noise': {
        if (!e.n) { this.noise[e.at] = 0; stage.marks.set(e.at, { noise: 0 }); break; }
        this.noise[e.at] = (this.noise[e.at] ?? 0) + e.n; stage.marks.set(e.at, { noise: this.noise[e.at]! }); audio.noise(e.n);
        if (e.at !== this.here && e.n > 1) { await this.look(e.at); await tw.wait(0.5); } else await tw.wait(0.12); break;
      }
      case 'hush': for (const l of Object.keys(this.noise) as LocId[]) stage.marks.set(l, { noise: 0 }); this.noise = {}; await tw.wait(0.15); break;
      case 'hp': case 'luc': {
        this.view[e.e] += e.n; this.meters(s);
        if (e.n < 0) { if (e.e === 'hp') { audio.wound(); stage.flinchHero(); navigator.vibrate?.(45); } else { audio.unravel(); stage.dread = Math.max(stage.dread, 0.7); navigator.vibrate?.([18, 40, 18]); } } else audio.heal();
        this.mood({ ...s, hero: { ...s.hero, hp: this.view.hp, luc: this.view.luc } }); await tw.wait(0.22); break;
      }
      case 'eco': this.view.ecos += e.n; this.meters(s); hud.progress(s); if (e.n > 0) { audio.echo(); const h = stage.hero!.fig.mesh.position.clone(); h.y += 1; stage.sparks.burst(h, 0x7fffe0, 24, 1.3, 2.4); } stage.echoes.set(this.here, s.ecosAt[this.here]); await tw.wait(0.3); break;
      case 'clue': await hud.voice(FINDS[this.here], VOICES[e.i]!); break;
      case 'secret': {
        const x = secretById(e.id); audio.toll(0.5); stage.dread = Math.max(stage.dread, 0.35);
        await hud.read(x.title, x.text, 'secret', [...tell(x.effects), ...(x.xp ? [`+${x.xp} de experiencia`] : [])].join(' · '), 'Secreto · agotaste las pistas de este lugar'); break;
      }
      case 'payback': {
        const x = PAYBACK[e.flag]!; if (e.flag === 'lamarca') { audio.voice('oyente'); stage.rig.shake(0.2); }
        await hud.read(x.title, x.text, 'lead', tell(x.effects).join(' · '), 'Consecuencia de algo que decidiste'); break;
      }
      case 'actions': await tw.wait(0.1); break;
      case 'ecosAt': stage.echoes.set(e.at, s.ecosAt[e.at]); await this.look(e.at); audio.echo(); await tw.wait(0.45); break;
      case 'coins': this.view.coins += e.n; this.meters(s); audio.tap(); await tw.wait(0.12); break;
      case 'boost': audio.heal(); await tw.wait(0.2); break;
      case 'card': audio.card(); if (e.found) { audio.heal(); await hud.showCard(e.id, 3.5, undefined, 'Encontraste una carta'); } else await hud.showCard(e.id, 0.85, 'propia', 'Robas una carta'); break;
      case 'discard': case 'reshuffle': case 'redraw': audio.card(); await tw.wait(0.15); break;
      case 'weakness': audio.unravel(); stage.dread = Math.max(stage.dread, 0.5); await hud.showCard(e.id, 3.4, CARDS[e.id].type === 'adversidad' ? 'noche' : 'propia', CARDS[e.id].type === 'adversidad' ? 'Una carga que se queda contigo' : 'Debilidad · venía escondida en tu mazo'); break;
      case 'shed': audio.heal(); await tw.wait(0.25); break;
      case 'soak': if (e.dead) audio.unravel(); else audio.hit(); stage.rig.shake(0.08); await tw.wait(0.3); break;
      case 'commit': audio.card(); await tw.wait(0.12); break;
      case 'follow': await stage.creep(e.uid, [e.to], () => audio.step(0.5)); break;
      case 'provoke': audio.deny(); break;
      case 'stage': { const t = SCENARIO.tides[e.i]!; if (this.away) this.home(); audio.tide(); audio.voice('oyente'); stage.dread = 0.7; await hud.read(t.title, t.text, 'lead', tell(t.effects).join(' · '), `La marea llegó a ${e.i ? 'dos tercios' : 'un tercio'}: el pueblo cambia`); break; }
      case 'played': case 'used': {
        const c = CARDS[e.id]; audio.card();
        if (e.e === 'played') await hud.showCard(e.id, 0.55);
        if (e.id === 'dinamita' || e.id === 'dinamita2' || e.id === 'barreno') { audio.boom(); stage.rig.shake(0.5); const h = stage.hero!.fig.mesh.position.clone(); h.y += 0.4; h.z += 0.5; stage.sparks.burst(h, 0xffa050, 140, 6, 4); }
        else if (e.id === 'caja' && e.e === 'used') audio.box(); else if (c.type === 'apoyo') audio.heal();
        await tw.wait(0.15); break;
      }
      case 'spawn': {
        stage.addCreature(e.uid, e.type, e.at).mat.fx.uDissolve.value = 1; await this.look(e.at); audio.crack(); audio.voice(e.type); this.stage.dread = Math.max(stage.dread, 0.3); await stage.emerge(e.uid); await tw.wait(0.12); if (CREATURES[e.type].named) await hud.meet(e.type, s); else await this.meet(e.type, s); break;
      }
      case 'strike': { const k = stage.creatures.get(e.uid); if (!k) break; if (this.away) { this.home(4); await tw.wait(0.4); } audio.voice(k.kind as Voice); await tw.wait(0.25); await stage.lunge(e.uid, () => audio.hit()); break; }
      case 'hurt': if (e.dead) { audio.crack(); hud.dropChip(e.uid); } else audio.hit(); await stage.hurtCreature(e.uid, e.dead); break;
      case 'stun': stage.setStun(e.uid, true); audio.lamp(); await tw.wait(0.25); break;
      case 'arrive': if (this.away) this.home(); audio.toll(0.6); stage.dread = Math.max(stage.dread, 0.5); hud.tell(`Llega un enemigo con nombre: ${CREATURES[e.id].name}`, s.round); await tw.wait(0.6); break;
      case 'calm': audio.echo(); stage.setStun(e.uid, false); await tw.wait(0.5); break;
      case 'rest': audio.lamp(); hud.dropChip(e.uid); await stage.restCreature(e.uid); break;
      case 'named': {
        const n = NAMED[e.id], x = e.how === 'paz' ? n.peace : n.slain, xp = e.how === 'paz' ? SETTLE.xp : CREATURES[e.id].xp ?? 0;
        await hud.read(CREATURES[e.id].name, x.text, 'lead', [...tell(x.effects), `+${xp} de experiencia`].join(' · '), e.how === 'paz' ? 'Lo resolviste sin pelear' : 'Lo venciste a golpes'); break;
      }
      case 'react': audio.heal(); await tw.wait(0.5); break;
      case 'seal': audio.lamp(); await tw.wait(0.7); break;
      case 'night': hud.hidePanel(); hud.phase('criaturas', s); if (this.once('ronda')) await hud.round(); await tw.wait(0.45); break;
      case 'encounter': if (encounterById(e.id).loc) hud.phase('encuentro', s); if (this.away) this.home(); audio.card(); { const [x, y, z] = stage.world.nodes[this.here]; stage.rig.look(x + 1.9, y + 0.9, z - 0.2, { dist: 8.2, pitch: 0.5, yaw: 0.12, lag: 3.2 }); this.away = true; } await tw.wait(0.2); break;
      case 'story': await hud.read('', e.text, '', tell(e.fx).join(' · '), 'Resultado de lo que decidiste'); break;
      case 'tide': if (this.night) hud.phase('marea', s); this.view.tide = e.tide; this.meters(s); stage.setCrowd(e.tide / s.tideMax); audio.tide(); if (next?.e !== 'over') { void stage.raiseListener(s.act === 3 ? 1 : 0.42 * (e.tide / s.tideMax), 1.6); await tw.wait(0.4); } break;
      case 'tideCard': {
        hud.phase('marea', s);
        const c = tideCardById(e.id), born = c.effects.find((f) => f.k === 'spawn'); if (this.away) this.home(); audio.card();
        await hud.night({ title: c.title, text: c.text, ...(c.rule ? { rule: c.rule } : {}), ...(tell(c.effects).length ? { gives: tell(c.effects).join(' · ') } : {}), ...(born ? { foe: born.creature } : {}), picture: nightPicture(c) }); break;
      }
      case 'act': {
        audio.toll();
        if (e.act === 3) { const [x, , z] = stage.world.listener; stage.rig.look(x, 2.6, z + 1, { dist: 17, pitch: 0.22, lag: 1.6 }); this.away = true; audio.voice('oyente'); stage.dread = 0.9; await stage.raiseListener(1, 3.4); }
        if (e.act !== 1) await this.tellScene(sceneOf(e.act, s)); if (this.away) this.home(); break;
      }
      case 'lamp': if (e.lit) { audio.lamp(); this.stage.focus(e.at, { dist: 15, lag: 2 }); this.away = true; await stage.lightLamp(e.at); await tw.wait(0.5); const n = SCENARIO.lamps.at.filter((l) => (s.lamps[l] ?? 0) >= SCENARIO.lamps.need).length; await hud.read(LOCATIONS[e.at].name, LAMPS[e.at]!.text, 'lead', `Luces encendidas: ${n} de 3 · Entra en tu bolsa: Más uno`, 'Encendiste una de las tres luces'); } else { audio.echo(); const [x, y, z] = stage.world.nodes[e.at]; const p = stage.hero!.fig.mesh.position.clone().set(x, y + 1.4, z - 0.8); stage.sparks.burst(p, 0xffb060, 40, 1.6, 2); await tw.wait(0.4); } break;
      case 'toll': audio.toll(); stage.rig.shake(0.14); await stage.listenerHurt(); break;
      case 'omen': { const [x, , z] = stage.world.listener; stage.rig.look(x, 2.4, z + 2, { dist: 18, pitch: 0.24, lag: 2.4 }); this.away = true; audio.voice('oyente'); if (this.warned) { hud.tell(`${SCENARIO.omens[e.omen].text}.`, s.round); await tw.wait(1.1); } else { this.warned = true; await hud.read('El Oyente', `${SCENARIO.omens[e.omen].text}.`, 'tidecard', 'Cada día verás arriba lo que hará de noche. Decide si te quedas en el Salar.', 'Aviso para esta noche'); } break; }
      case 'unbind': { const u = SCENARIO.unbind, [x, , z] = stage.world.listener; stage.rig.look(x, 2.8, z + 1, { dist: 14, pitch: 0.16, lag: 1.8 }); this.away = true; audio.voice('oyente'); stage.dread = 1; stage.rig.shake(0.4); await stage.listenerPulse(); await hud.read(u.title, u.text, 'lead', tell(u.effects).join(' · '), `Ya van ${u.at} toques o más`); this.home(); break; }
      case 'pulse': { const [x, , z] = stage.world.listener; stage.rig.look(x, 2.2, z + 2, { dist: 17, pitch: 0.26, lag: 2.6 }); this.away = true; audio.voice('oyente'); await stage.listenerPulse(); this.home(); break; }
      case 'dawn': hud.phase('alba', s); if (this.away) this.home(); audio.card(); await tw.wait(0.5); break;
      case 'over': {
        hud.hidePanel(); const win = e.outcome === 'victoria', [x, , z] = stage.world.listener;
        if (win || e.outcome === 'marea') { stage.rig.look(x, 2.4, z + 2, { dist: 17, pitch: 0.22, lag: 1.5 }); audio.voice('oyente'); if (!win) { await stage.raiseListener(1, 2.4); await stage.listenerPulse(); } else { audio.toll(); await stage.listenerHurt(); await stage.raiseListener(0, 3); } }
        else { stage.dread = 1; await tw.wait(0.9); }
        audio.ending(win); break;
      }
    }
  }
}
