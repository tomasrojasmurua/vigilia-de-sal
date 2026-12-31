import * as THREE from 'three';
import type { Creature, CreatureId, HeroId, LocId } from '../core/types.ts';
import { CREATURES } from '../content/creatures.ts';
import { LOC_IDS } from '../content/locations.ts';
import { animate, newPose, type Pose, type Species } from './animate.ts';
import { CameraRig } from './camera.ts';
import { Crowd } from './crowd.ts';
import { BagTray } from './bag.ts';
import { buildFigure, parseFigure, type Figure, type FigureAsset } from './figure.ts';
import { beacon, Dust, Echoes, Marks, sky, Sparks } from './fx.ts';
import { LampMap, type LampSpec } from './lampmap.ts';
import { shared, uber, type UberMaterial } from './materials.ts';
import { Post } from './post.ts';
import { makeReliefs, type Surface } from './textures.ts';
import { ease, Tweens } from './tween.ts';
import { parseWorld, pathBetween, type WorldInfo } from './world.ts';

const URLS = import.meta.glob('../assets/*.bin', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const HEROES: HeroId[] = ['ines', 'mateo', 'elvira', 'bautista'];
const SPECIES: Species[] = [...HEROES, ...(Object.keys(CREATURES) as CreatureId[]), 'oyente'];

export type Quality = 'baja' | 'media' | 'alta';
const TIERS: Record<Quality, { samples: number; dpr: number; shadow: number; relief: number; dust: number }> = {
  baja: { samples: 0, dpr: 1, shadow: 1024, relief: 256, dust: 60 },
  media: { samples: 2, dpr: 1.5, shadow: 1536, relief: 512, dust: 140 },
  alta: { samples: 4, dpr: 2, shadow: 2048, relief: 512, dust: 220 },
};

export interface Actor { kind: Species; fig: Figure; mat: UberMaterial; pose: Pose; home: THREE.Vector3; loc: LocId | null; slot: number }

/** Altura aproximada de cada criatura, para etiquetas y retratos. */
const TALL: Record<CreatureId, number> = { salobre: 1.28, zancuda: 1.95, velo: 1.34, doblador: 1.9, vidal: 1.5, ulloa: 1.85, constanza: 1.6, amalia: 1.52 };

const sizeOf = (k: Species) => (k in CREATURES ? (CREATURES[k as CreatureId].named ? 1.42 : 1.32) : 1.18);

/** Puestos alrededor del centro; el investigador ocupa el centro. */
const SLOTS: [number, number][] = [[-1.4, -0.2], [1.4, -0.15], [-1.05, 1.25], [1.15, 1.3], [0.05, -1.3], [-2.2, 0.8]];

export class Stage {
  readonly tw = new Tweens();
  readonly rig = new CameraRig();
  readonly bag = new BagTray(this.tw);
  readonly scene = new THREE.Scene();
  world!: WorldInfo;
  marks!: Marks;
  echoes!: Echoes;
  crowd!: Crowd;
  sparks!: Sparks;
  hero: Actor | null = null;
  listener!: Actor;
  readonly creatures = new Map<number, Actor>();
  readonly lineup = new Map<HeroId, Actor>();
  onFrame: (() => void) | null = null;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly post: Post;
  private readonly tier;
  private readonly assets = new Map<Species, FigureAsset>();
  private reliefs!: Record<Surface, THREE.Texture>;
  private lamps!: LampMap;
  private readonly lit = new Map<LocId, { mesh: THREE.Mesh; k: number }>();
  private readonly lantern = new THREE.PointLight(0xffa45c, 0, 7.5, 1.5);
  private readonly omen = new THREE.PointLight(0x7dffe0, 0, 16, 1.4);
  private readonly moon = new THREE.DirectionalLight(0x8fb6c4, 1.75);
  private readonly dust: Dust;
  private readonly pointScale = { value: 1 };
  private time = 0; private last = 0; private slow = 0; private fast = 0; private scale = 1; private shadowAge = 0; private raf = 0;
  /** 0–1: cuánto se nota el Oyente en la imagen. */
  dread = 0;
  private listenerY = -9;

  constructor(readonly canvas: HTMLCanvasElement, quality: Quality) {
    this.tier = TIERS[quality];
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap; this.renderer.shadowMap.autoUpdate = false;
    this.renderer.autoClear = false;
    this.renderer.info.autoReset = false;
    this.post = new Post(this.renderer, this.tier.samples);
    this.dust = new Dust(this.tier.dust, this.pointScale);
    addEventListener('resize', () => this.resize());
    // Si el sistema descarta la GPU en segundo plano, se recarga: la partida ya está guardada.
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.stop(); });
    canvas.addEventListener('webglcontextrestored', () => location.reload());
  }

  // ---------- carga ----------
  async load(progress: (k: number) => void) {
    let done = 0; const total = SPECIES.length + 4;
    const get = async (n: string) => { const r = await fetch(URLS[`../assets/${n}.bin`]!); if (!r.ok) throw new Error(`No se pudo cargar ${n}`); const b = await r.arrayBuffer(); progress(++done / total); return b; };
    const [w, e1, e2] = await Promise.all([get('world'), get('estatua1'), get('estatua2'), ...SPECIES.map(async (s) => this.assets.set(s, parseFigure(await get(s))))]);
    const { info, ground, built } = parseWorld(w as ArrayBuffer);
    this.world = info;
    this.reliefs = makeReliefs(this.renderer, this.tier.relief);
    this.lamps = new LampMap(info.lamps);
    const s = this.scene;
    for (const [g, surface] of [[ground, 'ground'], [built, 'built']] as const) {
      const m = new THREE.Mesh(g, uber({ surface, relief: this.reliefs[surface] }));
      m.castShadow = surface === 'built'; m.receiveShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false; s.add(m);
    }
    this.crowd = new Crowd([e1, e2].map((b) => parseFigure(b as ArrayBuffer).geometry), uber({ surface: 'figure', relief: this.reliefs.figure, rim: 0.3 }), info, ground); this.crowd.set(0); s.add(...this.crowd.meshes);
    s.add(sky(), new THREE.HemisphereLight(0x5a7f88, 0x1c1614, 0.72), this.lantern, this.omen);
    const d = this.moon, c = d.shadow.camera;
    d.position.set(-15, 21, -9); d.castShadow = true; d.shadow.mapSize.setScalar(this.tier.shadow);
    c.left = -21; c.right = 21; c.top = 17; c.bottom = -17; c.near = 4; c.far = 52; d.shadow.bias = -0.0006; d.shadow.normalBias = 0.035;
    s.add(d, d.target);
    this.marks = new Marks(info); this.echoes = new Echoes(info); this.sparks = new Sparks(this.pointScale);
    s.add(this.marks.mesh, this.echoes.mesh, this.dust.points, this.sparks.points);
    this.listener = this.make('oyente'); this.listener.fig.mesh.position.set(info.listener[0], -9, info.listener[2]);
    this.omen.position.set(info.listener[0], 3.4, info.listener[2] + 2.4);
    this.resize();
    await Promise.all([this.renderer.compileAsync(s, this.rig.cam), this.bag.prepare(this.renderer)]);
    progress(1);
  }
  private make(kind: Species): Actor {
    const hero = HEROES.includes(kind as HeroId);
    const mat = uber({ surface: 'figure', relief: this.reliefs.figure, rim: hero ? 0.5 : kind === 'oyente' ? 0.22 : 2.1 });
    const fig = buildFigure(this.assets.get(kind)!, mat);
    if (kind !== 'oyente') fig.mesh.scale.setScalar(sizeOf(kind));
    this.scene.add(fig.mesh);
    return { kind, fig, mat, pose: newPose(), home: new THREE.Vector3(), loc: null, slot: 0 };
  }
  private drop(a: Actor) { this.scene.remove(a.fig.mesh); a.fig.mesh.skeleton.dispose(); a.mat.dispose(); }

  // ---------- investigadores ----------
  /** Los cuatro frente a la pulpería, para elegir. */
  showLineup(on: boolean) {
    for (const a of this.lineup.values()) this.drop(a);
    this.lineup.clear();
    if (!on) return;
    const [x, y, z] = this.world.nodes.pulperia;
    HEROES.forEach((h, i) => { const a = this.make(h); a.fig.mesh.position.set(x - 1.95 + i * 1.3, y, z + 0.25 + (i % 2) * 0.12); this.lineup.set(h, a); });
    this.renderer.shadowMap.needsUpdate = true;
  }
  removeHero() { if (this.hero) this.drop(this.hero); this.hero = null; }
  placeHero(id: HeroId, loc: LocId) {
    this.removeHero();
    this.hero = this.make(id);
    const [x, y, z] = this.world.nodes[loc];
    this.hero.loc = loc; this.hero.fig.mesh.position.set(x, y, z);
    this.renderer.shadowMap.needsUpdate = true;
  }
  async walkHero(from: LocId, to: LocId, onStep: () => void) {
    const h = this.hero!;
    this.focus(to, { lag: 1.7 });
    h.loc = to;
    await this.walk(h, pathBetween(this.world, from, to), 6.4, onStep);
  }
  private async walk(a: Actor, pts: THREE.Vector3[], speed: number, onStep?: () => void) {
    pts = [a.fig.mesh.position.clone(), ...pts.slice(1)];
    const curve = new THREE.CatmullRomCurve3(pts), len = curve.getLength(), p = new THREE.Vector3(), t = new THREE.Vector3(), start = a.pose.phase;
    let beat = Math.floor(start / Math.PI);
    await this.tw.run(len / speed, (k) => {
      curve.getPointAt(k, p); curve.getTangentAt(Math.min(0.999, k), t);
      a.fig.mesh.position.copy(p); this.turn(a, Math.atan2(t.x, t.z), 0.2);
      a.pose.walk = Math.min(1, Math.min(k, 1 - k) * 9); a.pose.phase = start + k * len * (a.kind === 'zancuda' ? 3.2 : 5.2);
      const b = Math.floor(a.pose.phase / Math.PI); if (b !== beat) { beat = b; onStep?.(); }
    }, (k) => (k < 0.12 ? (k * k) / 0.2256 : k > 0.88 ? 1 - ((1 - k) * (1 - k)) / 0.2256 : 0.0638 + (k - 0.12) * 1.1476));
    a.pose.walk = 0;
  }
  private turn(a: Actor, yaw: number, k: number) {
    const r = a.fig.mesh.rotation; let d = yaw - r.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.y += d * k;
  }

  // ---------- criaturas ----------
  private freeSlot(loc: LocId, uid: number) {
    const used = new Set([...this.creatures].filter(([u, a]) => u !== uid && a.loc === loc).map(([, a]) => a.slot));
    return SLOTS.findIndex((_, i) => !used.has(i));
  }
  private spot(loc: LocId, slot: number) { const [x, y, z] = this.world.nodes[loc], s = SLOTS[Math.max(0, slot)]!; return new THREE.Vector3(x + s[0], y, z + s[1]); }
  addCreature(uid: number, type: CreatureId, loc: LocId): Actor {
    const a = this.make(type);
    a.loc = loc; a.slot = this.freeSlot(loc, uid); a.fig.mesh.position.copy(this.spot(loc, a.slot)); a.fig.mesh.rotation.y = Math.random() - 0.5;
    this.creatures.set(uid, a); this.renderer.shadowMap.needsUpdate = true;
    return a;
  }
  syncCreatures(list: readonly Creature[]) {
    for (const [uid, a] of this.creatures) if (!list.some((c) => c.uid === uid)) { this.drop(a); this.creatures.delete(uid); }
    for (const c of list) { const a = this.creatures.get(c.uid) ?? this.addCreature(c.uid, c.type, c.loc); if (a.loc !== c.loc) { a.loc = c.loc; a.slot = this.freeSlot(c.loc, c.uid); a.fig.mesh.position.copy(this.spot(c.loc, a.slot)); } a.pose.stun = c.stun ? 1 : 0; }
  }
  /** Surge del suelo, de la niebla o de la sal. */
  async emerge(uid: number) {
    const a = this.creatures.get(uid)!, m = a.fig.mesh, y = m.position.y, depth = a.kind === 'velo' || a.kind === 'amalia' ? 0.5 : a.kind === 'zancuda' ? 2 : 1.4;
    this.sparks.burst(m.position.clone().setY(y + 0.15), 0xbfe8dc, 45, 2.2);
    await this.tw.run(0.75, (k) => { m.position.y = y - depth * (1 - k); a.mat.fx.uDissolve.value = Math.max(0, 0.95 * (1 - k * 1.1)); }, ease.out);
    a.mat.fx.uDissolve.value = 0;
  }
  async creep(uid: number, path: LocId[], onStep: () => void) {
    const a = this.creatures.get(uid)!;
    for (const to of path) {
      const from = a.loc!; a.loc = to; a.slot = this.freeSlot(to, uid);
      const pts = pathBetween(this.world, from, to).slice(1, -2); pts.push(this.spot(to, a.slot));
      await this.walk(a, [a.fig.mesh.position, ...pts], a.kind === 'zancuda' ? 11 : 7.5, onStep);
    }
  }
  async lunge(uid: number, onHit: () => void) {
    const a = this.creatures.get(uid)!, m = a.fig.mesh, from = m.position.clone(), h = this.hero!.fig.mesh.position, to = from.clone().lerp(h, 0.45);
    m.rotation.y = Math.atan2(h.x - from.x, h.z - from.z);
    let hit = false;
    await this.tw.run(0.58, (k) => {
      const s = k < 0.35 ? -0.15 * (k / 0.35) : k < 0.5 ? (k - 0.35) / 0.15 : 1 - (k - 0.5) / 0.5;
      m.position.lerpVectors(from, to, s); a.pose.strike = Math.max(0, s);
      if (!hit && k > 0.48) { hit = true; onHit(); }
    }, ease.lin);
    a.pose.strike = 0;
  }
  flinchHero() { const h = this.hero!; void this.tw.run(0.5, (k) => { h.pose.hit = Math.sin(k * Math.PI); h.mat.fx.uFlash.value = (1 - k) * 0.35; }, ease.lin); this.rig.shake(0.16); }
  async heroStrike(uid: number, onHit: () => void) {
    const h = this.hero!, c = this.creatures.get(uid); if (!c) return;
    const m = h.fig.mesh, from = m.position.clone(), t = c.fig.mesh.position, to = from.clone().lerp(t, 0.4); m.rotation.y = Math.atan2(t.x - from.x, t.z - from.z);
    let hit = false;
    await this.tw.run(0.46, (k) => { const s = Math.sin(k * Math.PI); m.position.lerpVectors(from, to, s); h.pose.strike = k < 0.9 ? k / 0.9 : 0; if (!hit && k > 0.45) { hit = true; onHit(); } }, ease.lin);
    h.pose.strike = 0;
  }
  async hurtCreature(uid: number, dead: boolean) {
    const a = this.creatures.get(uid); if (!a) return;
    const p = a.fig.mesh.position.clone(); p.y += TALL[a.kind as CreatureId] * 0.62;
    this.sparks.burst(p, 0xffe2b8, dead ? 70 : 28, dead ? 3.4 : 2.4); this.rig.shake(dead ? 0.12 : 0.07);
    await this.tw.run(0.34, (k) => { a.pose.hit = Math.sin(k * Math.PI); a.mat.fx.uFlash.value = (1 - k) * 0.6; }, ease.lin);
    if (!dead) return;
    const y = a.fig.mesh.position.y;
    await this.tw.run(0.55, (k) => { a.mat.fx.uDissolve.value = k; a.fig.mesh.position.y = y - 0.25 * k; a.pose.hit = k * 0.6; }, ease.lin);
    this.drop(a); this.creatures.delete(uid); this.renderer.shadowMap.needsUpdate = true;
  }
  /** Se va en paz: se apaga despacio, con chispas cálidas. */
  async restCreature(uid: number) {
    const a = this.creatures.get(uid); if (!a) return;
    this.sparks.burst(a.fig.mesh.position.clone().setY(a.fig.mesh.position.y + TALL[a.kind as CreatureId] * 0.7), 0xffc27a, 90, 1.4, 3);
    await this.tw.run(1.5, (k) => { a.mat.fx.uDissolve.value = k; }, ease.lin);
    this.drop(a); this.creatures.delete(uid); this.renderer.shadowMap.needsUpdate = true;
  }
  /** Los vecinos de sal aumentan con la marea. */
  setCrowd(k: number) { if (this.crowd.set(k)) this.renderer.shadowMap.needsUpdate = true; }
  setStun(uid: number, on: boolean) { const a = this.creatures.get(uid); if (a) a.pose.stun = on ? 1 : 0; }

  // ---------- mundo ----------
  focus(loc: LocId, o: { dist?: number; lag?: number; pitch?: number; yaw?: number } = {}) {
    const [x, y, z] = this.world.nodes[loc];
    // En el salar la cámara baja para que el Oyente entre en cuadro.
    const low = loc === 'salar';
    this.rig.look(x, y + (low ? 1.7 : 0.65), z - 0.35, { dist: low ? 13.5 : 10.4, pitch: low ? 0.36 : 0.7, yaw: 0, ...o });
  }
  /** Enciende una de las tres luces. `instant` se usa al retomar una partida. */
  async lightLamp(loc: LocId, instant = false) {
    if (this.lit.has(loc)) return;
    const [x, y, z] = this.world.nodes[loc], at: Record<string, { p: [number, number, number]; c: number; r: number }> = {
      faro: { p: [x - 0.7, y + 5.1, z - 2.2], c: 0xffd9a0, r: 6.5 }, capilla: { p: [x, y + 3.7, z - 1.05], c: 0xffa860, r: 5.5 }, socavon: { p: [x + 1.6, y + 0.8, z - 1.8], c: 0xff8a48, r: 5.5 },
    }, cfg = at[loc]!, mesh = beacon(cfg.c, loc === 'faro');
    mesh.position.set(...cfg.p); if (loc === 'faro') mesh.rotation.x = 0;
    const lamp: LampSpec = { p: [cfg.p[0], y + 1.6, cfg.p[2] + 1.6], r: cfg.r, c: cfg.c, power: 1.5 };
    this.scene.add(mesh); this.lamps.add(lamp);
    const e = { mesh, k: instant ? 1 : 0 }; this.lit.set(loc, e);
    if (!instant) { this.sparks.burst(new THREE.Vector3(...cfg.p), cfg.c, 90, 4); await this.tw.run(1.3, (k) => { e.k = k + Math.sin(k * Math.PI) * 1.5; }); e.k = 1; }
  }
  clearLamps() {
    for (const e of this.lit.values()) { this.scene.remove(e.mesh); e.mesh.geometry.dispose(); (e.mesh.material as THREE.Material).dispose(); }
    this.lit.clear(); this.lamps = new LampMap(this.world.lamps);
  }
  /** Cuánto asoma el Oyente: 0 enterrado, 1 erguido. */
  raiseListener(k: number, seconds = 0) {
    const a = this.listenerY, b = -7.6 + 7.6 * k;
    if (!seconds) { this.listenerY = b; return Promise.resolve(); }
    return this.tw.run(seconds, (t) => { this.listenerY = a + (b - a) * t; if (k > 0.9) this.rig.shake(0.1 * (1 - t)); });
  }
  async listenerPulse() { const p = this.listener.pose; this.rig.shake(0.2); await this.tw.run(1.1, (k) => { p.strike = Math.sin(k * Math.PI); this.dread = Math.max(this.dread, 0.25 + 0.6 * Math.sin(k * Math.PI)); }, ease.lin); }
  async listenerHurt() { const p = this.listener.pose; await this.tw.run(0.6, (k) => { p.hit = Math.sin(k * Math.PI); this.listener.mat.fx.uFlash.value = (1 - k) * 0.35; }, ease.lin); }
  fade(to: number, s: number) { const u = this.post.uniforms.uFade, a = u.value; return this.tw.run(s, (k) => { u.value = a + (to - a) * k; }); }
  setTilt(k: number) { this.post.uniforms.uTilt.value = k; }

  /** Retrato de busto para la interfaz. */
  portrait(id: HeroId | CreatureId, size = 160): string {
    const foe = !(HEROES as string[]).includes(id);
    const a = this.make(id), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 10), s = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(size, size, { samples: 4, type: THREE.UnsignedByteType });
    this.scene.remove(a.fig.mesh); s.add(a.fig.mesh); animate(id, a.fig, a.pose, 1.2); a.fig.mesh.rotation.y = 0.32; a.fig.mesh.updateMatrixWorld(true);
    const near = shared.uFogNear.value, far = shared.uFogFar.value, amt = shared.uFogAmount.value; shared.uFogNear.value = 900; shared.uFogFar.value = 999; shared.uFogAmount.value = 0;
    const k = new THREE.DirectionalLight(0xffc890, 2.6); k.position.set(1.6, 1.6, 2.2); const r = new THREE.DirectionalLight(0x7cc8c4, 2.4); r.position.set(-2, 1.4, -1.4);
    s.add(k, r, new THREE.HemisphereLight(0x8fb4b4, 0x2a1c14, 0.7)); s.background = new THREE.Color(0x0c1a1c);
    if (foe) { const t = TALL[id as CreatureId] * sizeOf(id), y = t * 0.63; cam.fov = 34; cam.updateProjectionMatrix(); cam.position.set(0, y + 0.06, id === 'ulloa' || id === 'constanza' ? t * 1.7 : t * 1.45); cam.lookAt(0, y, 0); } else { cam.position.set(0, 1.08, 1.75); cam.lookAt(0, 1.02, 0); }
    this.renderer.setRenderTarget(rt); this.renderer.clear(); this.renderer.render(s, cam);
    const px = new Uint8Array(size * size * 4); this.renderer.readRenderTargetPixels(rt, 0, 0, size, size, px); this.renderer.setRenderTarget(null);
    shared.uFogNear.value = near; shared.uFogFar.value = far; shared.uFogAmount.value = amt;
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d')!, img = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4, o = ((size - 1 - y) * size + x) * 4; for (let q = 0; q < 3; q++) img.data[o + q] = Math.pow(px[i + q]! / 255, 0.52) * 255; img.data[o + 3] = 255; }
    g.putImageData(img, 0, 0); rt.dispose(); a.fig.mesh.skeleton.dispose(); a.mat.dispose();
    return c.toDataURL('image/jpeg', 0.9);
  }

  // ---------- pantalla ----------
  /** Posición en píxeles CSS de un punto del mundo. */
  project(v: THREE.Vector3, out: { x: number; y: number; ok: boolean }) {
    const p = v.project(this.rig.cam); out.x = (p.x * 0.5 + 0.5) * this.canvas.clientWidth; out.y = (0.5 - p.y * 0.5) * this.canvas.clientHeight; out.ok = p.z < 1; return out;
  }
  private readonly V = new THREE.Vector3(); private readonly O = { x: 0, y: 0, ok: true };
  nodeOnScreen(l: LocId, lift = 0.2) { const [x, y, z] = this.world.nodes[l]; return this.project(this.V.set(x, y + lift, z), this.O); }
  headOnScreen(a: Actor) { const p = a.fig.mesh.position, h = (TALL[a.kind as CreatureId] ?? 1.06) * sizeOf(a.kind) + 0.12; return this.project(this.V.set(p.x, p.y + h, p.z), this.O); }
  /** Criatura o lugar bajo el dedo, con margen generoso. */
  pick(x: number, y: number): { creature?: number; loc?: LocId } {
    let best = 46, out: { creature?: number; loc?: LocId } = {};
    for (const [uid, a] of this.creatures) { const p = a.fig.mesh.position, s = this.project(this.V.set(p.x, p.y + TALL[a.kind as CreatureId] * 0.55, p.z), this.O), d = Math.hypot(s.x - x, s.y - y); if (d < best) { best = d; out = { creature: uid }; } }
    if (out.creature !== undefined && best < 34) return out;
    best = Math.min(best, 80) + 20;
    for (const l of LOC_IDS) { const s = this.nodeOnScreen(l, 0.3), d = Math.hypot(s.x - x, (s.y - y) * 1.2); if (d < best) { best = d; out = { loc: l }; } }
    return out;
  }
  private resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, this.tier.dpr) * this.scale;
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false);
    const W = Math.floor(w * dpr), H = Math.floor(h * dpr);
    this.post.resize(W, H); this.pointScale.value = H / 390;
    // Un encuadre constante en vertical, algo más abierto en pantallas poco anchas.
    this.rig.cam.aspect = this.bag.cam.aspect = w / h; this.rig.cam.fov = w / h < 1.6 ? 36 : 30; this.rig.cam.updateProjectionMatrix(); this.bag.cam.updateProjectionMatrix();
  }
  /** Ajusta la resolución según el tiempo real por cuadro: antes nitidez que tirones, pero nunca tirones. */
  private adapt(ms: number) {
    if (ms > 24 && ms < 400) { this.slow++; this.fast = 0; } else if (ms < 18) { this.fast++; this.slow = Math.max(0, this.slow - 1); }
    if (this.slow > 28 && this.scale > 0.55) { this.scale = Math.max(0.55, this.scale - 0.12); this.slow = 0; this.resize(); }
    else if (this.fast > 900 && this.scale < 1) { this.scale = Math.min(1, this.scale + 0.08); this.fast = 0; this.resize(); }
  }
  start() { this.last = performance.now(); const loop = (now: number) => { this.raf = requestAnimationFrame(loop); const ms = now - this.last; if (ms < 7) return; this.last = now; this.adapt(ms); this.frame(Math.min(0.05, ms / 1000)); }; this.raf = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.raf); }
  stats() { const r = this.renderer.info.render; return { calls: r.calls, tris: r.triangles, scale: this.scale }; }

  frame(dt: number) {
    this.time += dt; const t = this.time;
    shared.uTime.value = t; this.post.uniforms.uTime.value = t;
    this.tw.step(dt);
    let moving = false;
    const pose = (a: Actor) => { animate(a.kind, a.fig, a.pose, t + a.pose.phase * 0.0 + a.slot * 1.7); if (a.pose.walk || a.pose.strike) moving = true; };
    if (this.hero) {
      pose(this.hero); const p = this.hero.fig.mesh.position;
      if (!this.hero.pose.walk && !this.hero.pose.strike) this.turn(this.hero, 0.25 * Math.sin(t * 0.2), 1 - Math.exp(-dt * 4));
      this.lantern.position.set(p.x + 0.35, p.y + 0.95, p.z + 0.75); this.lantern.intensity = 10 + Math.sin(t * 9) * 0.35 + Math.sin(t * 23) * 0.25;
      this.dust.follow(p);
      for (const a of this.creatures.values()) if (a.loc === this.hero.loc && !a.pose.walk && !a.pose.strike) this.turn(a, Math.atan2(p.x - a.fig.mesh.position.x, p.z - a.fig.mesh.position.z), 1 - Math.exp(-dt * 3));
    } else if (this.lineup.size) { const [x, y, z] = this.world.nodes.pulperia; this.lantern.position.set(x, y + 1.4, z + 2.4); this.lantern.intensity = 11; } else this.lantern.intensity = 0;
    for (const a of this.creatures.values()) pose(a);
    for (const a of this.lineup.values()) pose(a);
    const L = this.listener.fig.mesh; L.position.y = this.listenerY; L.visible = this.listenerY > -7.7;
    if (L.visible) animate('oyente', this.listener.fig, this.listener.pose, t);
    this.omen.intensity = Math.max(0, (this.listenerY + 8) / 8) * (16 + 5 * Math.sin(t * 1.3)) + this.dread * 14;
    for (const [l, e] of this.lit) { (e.mesh.material as THREE.ShaderMaterial).uniforms.uK!.value = e.k * (l === 'faro' ? 0.8 : 0.55); if (l === 'faro') e.mesh.rotation.y = t * 0.55; }
    this.marks.step(dt); this.echoes.step(t); this.sparks.step(dt); this.rig.update(dt, t);
    this.dread *= Math.exp(-dt * 0.9); this.post.uniforms.uDread.value = Math.min(1, this.dread);

    const r = this.renderer; r.info.reset();
    // Las sombras fijas no se recalculan: solo cuando alguien se mueve.
    this.shadowAge += dt; if (moving || this.shadowAge > 0.5) { r.shadowMap.needsUpdate = true; this.shadowAge = 0; }
    r.setRenderTarget(this.post.target); r.clear(); r.render(this.scene, this.rig.cam);
    if (this.bag.visible) { r.clearDepth(); r.render(this.bag.scene, this.bag.cam); }
    this.post.render();
    this.onFrame?.();
  }
}
