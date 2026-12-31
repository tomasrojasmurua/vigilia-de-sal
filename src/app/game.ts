import { Audio } from '../audio/audio.ts';
import { canUndo, dispatch, isLegal, newGame, objectiveReady } from '../core/engine.ts';
import { pageOf, settle } from '../core/diary.ts';
import type { Action, CardId, CreatureId, GameState, HeroId } from '../core/types.ts';
import { CREATURES } from '../content/creatures.ts';
import { HEROES } from '../content/heroes.ts';
import { LOCATIONS, LOC_IDS } from '../content/locations.ts';
import { epilogue, intro as opening, type Page } from '../content/story.ts';
import { SCENARIO } from '../content/scenario.ts';
import { Stage, type Quality } from '../render/stage.ts';
import { setPortrait } from '../ui/card.ts';
import { Hud } from '../ui/hud.ts';
import { Screens } from '../ui/screens.ts';
import { Director } from './director.ts';
import { storage } from './storage.ts';

/** Punto de partida según el equipo; después la resolución se ajusta sola. */
function guessQuality(): Quality {
  const n = navigator as Navigator & { deviceMemory?: number };
  if ((n.deviceMemory ?? 8) <= 3) return 'baja';
  return matchMedia('(pointer: coarse)').matches ? 'media' : 'alta';
}

export class Game {
  readonly prefs = storage.prefs();
  readonly audio = new Audio();
  readonly stage: Stage;
  readonly hud: Hud;
  readonly screens = new Screens();
  private readonly director: Director;
  state: GameState | null = null;
  busy = false;
  private aiming = false;
  /** Último acto cuyo objetivo ya se explicó. */
  private briefed = 0;
  /** Estados a los que se puede volver sin conocer nada nuevo. */
  private past: GameState[] = [];
  private readonly faces = new Map<HeroId, string>();
  private hintTimer = 0; private hintUntil = 0;
  private wake: { release(): Promise<void> } | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.stage = new Stage(canvas, this.prefs.quality ?? guessQuality());
    this.audio.muted = this.prefs.muted;
    this.hud = new Hud({
      act: (a) => { this.audio.tap(); void this.act(a); }, menu: () => this.openMenu(), deny: () => this.audio.deny(),
      aim: (i) => this.setAim(i), undo: () => this.undo(),
    });
    this.director = new Director(this.stage, this.audio, this.hud, (id) => this.once(id));
    this.stage.onFrame = () => this.hud.track(this.stage, !this.busy && !this.state?.pending && !this.state?.over);
    this.bindTouch(canvas);
  }
  async boot() {
    const bar = this.screens.loading();
    try { await this.stage.load(bar); } catch (e) { console.error(e); this.screens.error('No se pudo cargar el juego. Revisa la conexión.'); return; }
    for (const id of Object.keys(CREATURES) as CreatureId[]) setPortrait(id, this.stage.portrait(id, 320));
    this.stage.start(); this.title(); void this.stage.fade(1, 1.6);
  }

  // ---------- pantallas ----------
  /** Vacía la escena de la partida anterior. */
  private leave() {
    this.state = null; this.onLineup = null; this.hud.show(false); this.stage.removeHero(); this.stage.syncCreatures([]); this.stage.clearLamps(); this.stage.dread = 0;
    for (const l of LOC_IDS) { this.stage.marks.set(l, { reach: 0, goal: 0, noise: 0, aim: 0 }); this.stage.echoes.set(l, 0); }
  }
  private title() {
    this.leave(); this.stage.showLineup(false);
    const [x, , z] = this.stage.world.nodes.salar;
    void this.stage.raiseListener(0.72); this.stage.setTilt(0.5); this.stage.rig.look(x - 2.9, 2.3, z - 3.4, { dist: 11.5, pitch: 0.1, yaw: 0.06, lag: 1.2 }); this.stage.rig.snap();
    this.audio.tension = 0.15; this.audio.panic = 0;
    this.screens.title({ save: !!storage.game(), onNew: () => { this.enter(); this.choose(); }, onContinue: () => { this.enter(); const s = storage.game(); if (s) void this.begin(s, false); } });
  }
  /** Primer toque: habilita audio, pantalla completa y evita que se apague la pantalla. */
  private enter() {
    void this.audio.start().then(() => this.audio.tap());
    if (matchMedia('(pointer: coarse)').matches && !document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => {});
    }
    if (!this.wake && 'wakeLock' in navigator) void navigator.wakeLock.request('screen').then((w) => { this.wake = w; w.addEventListener('release', () => { this.wake = null; }); }).catch(() => {});
  }
  private async choose() {
    await this.stage.fade(0, 0.35); this.leave();
    this.stage.showLineup(true); this.stage.setTilt(0.35); void this.stage.raiseListener(0);
    let first = true;
    const diary = storage.diary();
    const pick = this.screens.choose({
      hero: this.prefs.hero ?? 'ines', diff: this.prefs.diff ?? 'calma', page: (h) => pageOf(diary, h), onPage: (h, p) => { diary[h] = p; storage.saveDiary(diary); this.audio.card(); },
      onFocus: (h) => { const p = this.stage.lineup.get(h)!.fig.mesh.position; this.stage.rig.look(p.x + 0.72, p.y + 0.72, p.z, { dist: 4.3, pitch: 0.14, yaw: 0.05, lag: 3 }); if (first) { this.stage.rig.snap(); first = false; } else this.audio.tap(); },
      onStart: (h, d) => { this.audio.toll(0.6); this.prefs.hero = h; this.prefs.diff = d; storage.savePrefs(this.prefs); void this.begin(newGame(h, d, (Math.random() * 2 ** 31) | 0, pageOf(diary, h)), true); },
      onBack: () => { void this.stage.fade(0, 0.3).then(() => { this.title(); return this.stage.fade(1, 0.6); }); },
    });
    this.onLineup = pick;
    await this.stage.fade(1, 0.5);
  }
  private onLineup: ((h: HeroId) => void) | null = null;

  private async begin(s: GameState, intro: boolean) {
    this.busy = true;
    await this.stage.fade(0, 0.5);
    this.onLineup = null; this.screens.clear(); this.stage.showLineup(false); this.stage.clearLamps(); this.stage.syncCreatures([]);
    if (!this.faces.has(s.hero.id)) this.faces.set(s.hero.id, this.stage.portrait(s.hero.id));
    this.hud.setFace(this.faces.get(s.hero.id)!, HEROES[s.hero.id].name);
    this.state = s; this.past = []; storage.saveGame(s);
    this.stage.placeHero(s.hero.id, s.hero.loc); this.director.sync(s);
    void this.stage.raiseListener(s.act === 3 ? 1 : 0.42 * (s.tide / s.tideMax)); this.stage.setTilt(1);
    this.hud.show(true); this.hud.render(s, true);
    const [x, y, z] = this.stage.world.nodes[s.hero.loc];
    if (intro) { this.stage.rig.look(x - 3, y, z - 2, { dist: 27, pitch: 0.8 }); this.stage.rig.snap(); }
    void this.stage.fade(1, 1.4);
    this.briefed = s.act;
    if (intro) { await this.director.tellScene(opening(s.hero.id)); await this.hud.brief(s); }
    this.stage.focus(s.hero.loc, { lag: 2 });
    this.busy = false; this.refresh();
    if (s.pending?.kind === 'test' && s.pending.stone) await this.stage.bag.draw(s.pending.stone, false, { stir: () => {}, land: () => this.audio.die() });
    this.hint('mano', 'Toca tus cartas para jugarlas'); this.hint('mover', 'Toca un lugar vecino para moverte');
  }

  // ---------- turno ----------
  async act(a: Action): Promise<void> {
    const s = this.state;
    if (!s || this.busy || !isLegal(s, a)) { if (!this.busy) this.audio.deny(); return; }
    this.busy = true; clearTimeout(this.hintTimer); this.hud.say('');
    const { state, events } = dispatch(s, a);
    // Se guarda antes de animar: cerrar la app a mitad de una escena no pierde nada.
    if (canUndo(s, state)) this.past.push(s); else this.past = [];
    this.hud.canUndo(false);
    this.state = state; storage.saveGame(state.over ? null : state);
    if (state.over) { const d = storage.diary(), id = state.hero.id; d[id] = settle(pageOf(d, id), state); storage.saveDiary(d); }
    if (a.a === 'special') this.specialSound(s);
    if (a.a !== 'insist' && a.a !== 'commit' && a.a !== 'cast') this.hud.hidePanel();
    this.hud.render({ ...state, pending: null, tolls: state.tolls, hero: { ...state.hero, hp: s.hero.hp, luc: s.hero.luc, ecos: s.hero.ecos, coins: s.hero.coins, hand: a.a === 'redraw' ? [] : state.hero.hand.slice(0, Math.max(0, state.hero.hand.length - events.filter((e) => e.e === 'card').length)) }, tide: s.tide, creatures: s.creatures.filter((c) => state.creatures.some((n) => n.uid === c.uid) || events.some((e) => (e.e === 'hurt' || e.e === 'rest') && e.uid === c.uid)) }, true);
    this.clearMarks();
    try { await this.director.play(events, state, s); } catch (e) { console.error(e); }
    this.stage.tw.rate = 1; this.director.sync(state); this.busy = false;
    // La última frase queda un momento más, ya con el turno en la mano.
    clearTimeout(this.hintTimer); this.hintUntil = performance.now() + 1800; this.hintTimer = window.setTimeout(() => this.hud.say(''), 2600);
    if (state.over) {
      const end = epilogue(state), looks: Page['look'][] = state.over === 'victoria' ? ['bahia', 'pulperia', 'salar', 'investigador', 'estacion'] : state.over === 'marea' ? ['bahia'] : ['investigador'];
      await this.director.tellScene(end.lines.map((text, i) => ({ text, ...(i ? {} : { title: end.title }), ...(looks[i] ? { look: looks[i] } : {}) })));
      this.hud.show(false); this.screens.end(state.over, state, end.title, () => { this.enter(); void this.choose(); }, () => { void this.stage.fade(0, 0.4).then(() => { this.title(); return this.stage.fade(1, 0.8); }); }); return;
    }
    if (!state.pending && state.act !== this.briefed) { this.briefed = state.act; this.busy = true; await this.hud.brief(state); this.busy = false; }
    this.refresh();
    if (!state.pending && state.ecosAt[state.hero.loc] > 0 && state.act === 1) this.hint('investigar', 'Los cristales verdes son pistas: toca Investigar');
    if (!state.pending && (state.act > 1 || state.hero.ecos >= SCENARIO.decipher.ecos)) this.hint('secreto', 'El ojo marca un secreto: aparece al agotar las pistas del lugar');
    if (!state.pending && state.actions) this.hint('mover', 'Toca un lugar vecino para moverte');
    if (state.pending?.kind === 'test' && !state.pending.stone) this.hint('reforzar', 'Toca las cartas iluminadas para subir tu valor');
    if (!state.pending && !state.actions) this.hint('fin', 'Sin acciones: termina la ronda');
  }
  private undo() {
    if (this.busy || !this.past.length) return;
    const s = this.past.pop()!; this.state = s; storage.saveGame(s); this.audio.card(); this.hud.say('');
    if (this.stage.hero?.loc !== s.hero.loc) { this.stage.placeHero(s.hero.id, s.hero.loc); this.stage.focus(s.hero.loc, { lag: 4 }); }
    this.director.sync(s); this.clearMarks(); this.refresh();
  }
  private specialSound(s: GameState) { if (s.hero.loc === 'muelle') this.audio.horn(); else if (s.hero.loc === 'faro') this.audio.lamp(); else this.audio.card(); }
  private refresh() { const s = this.state!; if (s.pending?.kind === 'test') void this.stage.bag.open(); this.hud.render(s, false); this.hud.canUndo(this.past.length > 0 && !s.pending); this.marks(); }
  private clearMarks() { for (const l of LOC_IDS) this.stage.marks.set(l, { reach: 0, aim: 0 }); }
  private marks() {
    const s = this.state!, can = !s.pending && s.actions > 0;
    for (const l of LOC_IDS) {
      const goal = s.act === 1 ? l === SCENARIO.decipher.at && s.hero.ecos >= SCENARIO.decipher.ecos : s.act === 2 ? SCENARIO.lamps.at.includes(l) && (s.lamps[l] ?? 0) < SCENARIO.lamps.need : l === SCENARIO.bell.at;
      this.stage.marks.set(l, { reach: !this.aiming && can && LOCATIONS[s.hero.loc].links.includes(l) ? 1 : 0, goal: goal ? 1 : 0, aim: this.aiming ? 1 : 0 });
    }
    if (objectiveReady(s) && can) this.hint(`acto${s.act}`, `Aquí es: ${SCENARIO.acts[s.act].button.toLowerCase()}`);
  }
  private setAim(i: CardId | null) {
    if (this.aiming === !!i) return; this.aiming = !!i;
    if (!this.state) return;
    if (i) this.stage.rig.look(0, 0, 0.5, { dist: 35, pitch: 0.95, lag: 3 }); else if (!this.busy) this.stage.focus(this.state.hero.loc);
    this.marks();
  }
  /** Presentaciones de lugares y criaturas: una vez por jugador. */
  private once(id: string) { if (this.prefs.hints.includes(id)) return false; this.prefs.hints.push(id); storage.savePrefs(this.prefs); return true; }
  /** Cada consejo aparece una sola vez por jugador. */
  private hint(id: string, text: string) {
    // Un consejo a la vez: el siguiente espera a la próxima ocasión.
    if (this.prefs.hints.includes(id) || performance.now() < this.hintUntil) return;
    this.hintUntil = performance.now() + 4000;
    this.prefs.hints.push(id); storage.savePrefs(this.prefs); this.hud.say(text);
    clearTimeout(this.hintTimer); this.hintTimer = window.setTimeout(() => this.hud.say(''), 5200);
  }

  // ---------- menú ----------
  private openMenu() {
    this.audio.tap();
    const close = () => { this.screens.clear(); };
    this.screens.menu({
      muted: this.prefs.muted, quality: this.prefs.quality ?? guessQuality(), onClose: close,
      onMute: () => { this.prefs.muted = !this.prefs.muted; this.audio.mute(this.prefs.muted); storage.savePrefs(this.prefs); return this.prefs.muted; },
      // La calidad cambia búferes y texturas: se guarda la partida y se recarga.
      onQuality: (q) => { this.prefs.quality = q; storage.savePrefs(this.prefs); location.reload(); },
      onFlee: this.state && !this.busy && isLegal(this.state, { a: 'flee' }) ? () => { close(); void this.act({ a: 'flee' }); } : null,
      onHelp: () => this.screens.help(close),
      onQuit: () => { if (this.busy) { close(); return; } void this.stage.bag.clear(); void this.stage.fade(0, 0.4).then(() => { this.title(); return this.stage.fade(1, 0.8); }); },
    });
  }

  // ---------- gestos ----------
  private bindTouch(c: HTMLCanvasElement) {
    const live = new Map<number, { x: number; y: number }>(); let moved = 0, gap = 0;
    c.addEventListener('pointerdown', (e) => { live.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (live.size === 1) moved = 0; gap = 0; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => {
      const p = live.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (!this.state || this.busy || this.state.pending) return;
      if (live.size === 1 && moved > 10) this.stage.rig.pan(dx, dy, innerHeight);
      else if (live.size === 2) { const [a, b] = [...live.values()] as [{ x: number; y: number }, { x: number; y: number }], g = Math.hypot(a.x - b.x, a.y - b.y); if (gap) this.stage.rig.zoom(gap / g); gap = g; moved = 99; }
    });
    const up = (e: PointerEvent) => { const one = live.size === 1; live.delete(e.pointerId); gap = 0; if (one && moved < 12 && e.type === 'pointerup') this.tap(e.clientX, e.clientY); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => { e.preventDefault(); if (this.state && !this.busy) this.stage.rig.zoom(1 + Math.sign(e.deltaY) * 0.08); }, { passive: false });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  private tap(x: number, y: number) {
    if (this.onLineup) { let best = 90, who: HeroId | null = null; for (const [h, a] of this.stage.lineup) { const p = this.stage.headOnScreen(a), d = Math.abs(p.x - x); if (d < best) { best = d; who = h; } } if (who) this.onLineup(who); return; }
    const s = this.state; if (!s) return;
    if (this.busy) { this.stage.tw.rate = 2.8; return; }
    if (s.pending) return;
    const hit = this.stage.pick(x, y);
    if (this.aiming) { if (hit.loc) this.hud.aimAt(hit.loc); return; }
    this.hud.closeTip(); this.hud.closeTray();
    if (hit.creature !== undefined && isLegal(s, { a: 'attack', uid: hit.creature })) { this.audio.tap(); void this.act({ a: 'attack', uid: hit.creature }); return; }
    if (!hit.loc) return;
    if (hit.loc === s.hero.loc) this.stage.focus(hit.loc);
    else if (isLegal(s, { a: 'move', to: hit.loc })) { this.audio.tap(); void this.act({ a: 'move', to: hit.loc }); }
  }
}
