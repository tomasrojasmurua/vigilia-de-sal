import * as THREE from 'three';
import type { StoneId } from '../core/types.ts';
import { STONES, STONE_IDS } from '../content/stones.ts';
import { ease, type Tweens } from './tween.ts';

const GOOD: StoneId[] = ['mas', 'ancla', 'cero'];
const TINT: Partial<Record<StoneId, [string, string]>> = { mas: ['#f0dcb8', '#ff9a3c'], ancla: ['#f3d9a4', '#ffb050'], ojo: ['#a9c8bf', '#46ffe0'], campana: ['#b7a994', '#ff6a48'], hondo: ['#2b3436', '#2fd6c0'] };

/** Cara de una piedra: grabado sobre sal. Con `glow`, solo la luz del grabado. */
function face(id: StoneId, glow: boolean): THREE.CanvasTexture {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!, [base, light] = TINT[id] ?? ['#d3cabb', '#c4b49c'];
  g.fillStyle = glow ? '#000' : base; g.fillRect(0, 0, S, S);
  if (!glow) for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? 'rgba(255,252,244,.10)' : 'rgba(60,50,40,.08)'; g.fillRect(Math.random() * S, Math.random() * S, 2 + Math.random() * 16, 1 + Math.random() * 4); }
  g.translate(S / 2, S / 2); g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = g.fillStyle = glow ? light : id === 'hondo' ? '#0a1213' : '#24150c'; g.lineWidth = 11;
  const path = (f: () => void) => { g.beginPath(); f(); g.stroke(); };
  if (id === 'ojo') { path(() => { g.moveTo(-62, 0); g.quadraticCurveTo(0, -62, 62, 0); g.quadraticCurveTo(0, 62, -62, 0); }); g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); }
  else if (id === 'campana') { path(() => { g.moveTo(-50, 36); g.quadraticCurveTo(-34, 14, -32, -14); g.quadraticCurveTo(-26, -52, 0, -54); g.quadraticCurveTo(26, -52, 32, -14); g.quadraticCurveTo(34, 14, 50, 36); g.closePath(); }); g.beginPath(); g.arc(0, 52, 10, 0, 7); g.fill(); }
  else if (id === 'ancla') { path(() => g.arc(0, -46, 14, 0, 7)); path(() => { g.moveTo(0, -32); g.lineTo(0, 56); g.moveTo(-26, -12); g.lineTo(26, -12); g.moveTo(-54, 18); g.quadraticCurveTo(-46, 54, 0, 56); g.quadraticCurveTo(46, 54, 54, 18); }); }
  else if (id === 'hondo') path(() => { for (let a = 0; a < 19; a += 0.15) g.lineTo(Math.cos(a) * a * 3.4, Math.sin(a) * a * 3.4); });
  else { g.font = '700 118px Texturina, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(STONES[id].mark, -4, 10); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const wobble = (x: number, y: number, z: number) => Math.sin(x * 2.1 + y * 1.3) * 0.05 + Math.sin(y * 3.7 + z * 2.2) * 0.035 + Math.sin(z * 4.3 + x * 3.1) * 0.03;

/** La bolsa y su piedra. El resultado lo decide el motor; aquí solo se saca con peso. */
export class BagTray {
  readonly scene = new THREE.Scene();
  readonly cam = new THREE.PerspectiveCamera(26, 2, 0.1, 40);
  private readonly bag = new THREE.Group();
  private readonly sack: THREE.Mesh;
  private readonly stone: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  private readonly mats = new Map<StoneId, THREE.MeshStandardMaterial>();
  private readonly glow = new THREE.PointLight(0xffb060, 0, 9);
  visible = false;

  constructor(private readonly tw: Tweens) {
    this.cam.position.set(0, 0, 17);
    this.scene.add(new THREE.HemisphereLight(0xa8ccc8, 0x4a3020, 1.5));
    const key = new THREE.DirectionalLight(0xffd2a0, 3); key.position.set(-3, 5, 6); this.scene.add(key, this.glow);
    // Bolsa de cuero: un perfil torneado con pliegues que se cierran en el cuello.
    const pts = [[0.02, -1], [0.55, -0.98], [0.95, -0.7], [1.08, -0.25], [0.98, 0.2], [0.68, 0.56], [0.42, 0.74], [0.4, 0.84], [0.62, 1.06], [0.72, 1.16]].map(([x, y]) => new THREE.Vector2(x, y));
    const geo = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(36), 64), p = geo.attributes.position!;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), fold = 1 + Math.sin(a * 11 + y) * 0.075 * Math.max(0, (y + 0.3) / 1.4) + wobble(x * 1.4, y * 1.4, z * 1.4);
      p.setXYZ(i, x * fold, y, z * fold * 0.9);
    }
    geo.computeVertexNormals();
    this.sack = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.78, side: THREE.DoubleSide }));
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.055, 8, 40), new THREE.MeshStandardMaterial({ color: 0xc9b184, roughness: 0.9 })); rope.rotation.x = Math.PI / 2; rope.position.y = 0.79; rope.scale.y = 0.9;
    const dark = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), new THREE.MeshBasicMaterial({ color: 0x080504 })); dark.rotation.x = -Math.PI / 2; dark.position.y = 0.9;
    this.bag.add(this.sack, rope, dark); this.bag.rotation.x = 0.16; this.scene.add(this.bag);
    const sg = new THREE.IcosahedronGeometry(1, 12), sp = sg.attributes.position!, uv = sg.attributes.uv!;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), k = 1 + wobble(x, y, z) * 0.55;
      // Canto rodado: aplastado por delante y por detrás.
      const zz = Math.sign(z) * Math.min(Math.abs(z), 0.62) * 0.62;
      sp.setXYZ(i, x * k * 1.04, y * k * 0.94, zz * k); uv.setXY(i, 0.5 + x * 0.5, 0.5 + y * 0.5);
    }
    sg.computeVertexNormals();
    this.stone = new THREE.Mesh(sg); this.stone.visible = false; this.scene.add(this.stone);
  }
  private material(id: StoneId) {
    let m = this.mats.get(id);
    if (!m) { m = new THREE.MeshStandardMaterial({ map: face(id, false), ...(id === 'hondo' ? { emissiveMap: face(id, true), emissive: 0xffffff, emissiveIntensity: 1.7 } : {}), roughness: id === 'hondo' ? 0.25 : 0.5 }); this.mats.set(id, m); }
    return m;
  }
  /** Graba y sube todas las piedras durante la carga, para que la primera prueba no dé tirones. */
  async prepare(r: THREE.WebGLRenderer) {
    await document.fonts.load('700 118px Texturina', '−1').catch(() => {});
    for (const id of STONE_IDS) { const m = this.material(id); r.initTexture(m.map!); if (m.emissiveMap) r.initTexture(m.emissiveMap); }
    this.stone.visible = true; this.stone.material = this.material('hondo'); await r.compileAsync(this.scene, this.cam);
    this.stone.material = this.material('cero'); await r.compileAsync(this.scene, this.cam); this.stone.visible = false;
  }
  /** La bolsa entra en escena y espera. */
  async open() {
    if (this.visible) return;
    this.visible = true; this.stone.visible = false; this.glow.intensity = 0;
    await this.tw.run(0.32, (k) => { this.bag.position.set(0, -4.6 + 3.3 * k, 0); this.bag.scale.setScalar(0.8 + 0.2 * k); }, ease.out);
  }
  async draw(id: StoneId, again: boolean, sound: { stir: () => void; land: () => void }) {
    await this.open();
    const st = this.stone, top = new THREE.Vector3(0, 0.75, 1.6), mouth = new THREE.Vector3(0, -0.6, 0), glow = this.glow;
    if (again && st.visible) await this.tw.run(0.26, (k) => { st.position.lerpVectors(top, mouth, k); st.scale.setScalar(1 - 0.75 * k); st.rotation.x = k * 3; glow.intensity *= 1 - k; }, ease.in);
    st.visible = false; sound.stir();
    await this.tw.run(0.46, (k) => { const a = Math.sin(k * 26) * (1 - k); this.bag.rotation.z = a * 0.13; this.sack.scale.set(1 + a * 0.07, 1 - Math.abs(a) * 0.07, 1 - a * 0.05); }, ease.lin);
    st.material = this.material(id); st.visible = true; glow.color.set(TINT[id]?.[1] ?? '#ffe2b8');
    let landed = false;
    await this.tw.run(0.62, (k) => {
      const e = ease.out(k); st.position.lerpVectors(mouth, top, e); st.position.y += Math.sin(k * Math.PI) * 0.45; st.scale.setScalar(0.3 + 0.7 * e);
      st.rotation.set((1 - e) * -5, (1 - e) * 7, (1 - e) * 1.2 - 0.06); glow.position.copy(st.position).setZ(3.4); glow.intensity = e * (GOOD.includes(id) || id in TINT ? 5 : 2);
      if (!landed && k > 0.62) { landed = true; sound.land(); }
    }, ease.lin);
  }
  async clear() {
    if (!this.visible) return;
    const y = this.bag.position.y, sy = this.stone.position.y;
    await this.tw.run(0.24, (k) => { this.bag.position.y = y - k * 4; this.stone.position.y = sy - k * 5; this.stone.scale.setScalar(Math.max(0.01, 1 - k)); this.glow.intensity *= 1 - k; }, ease.in);
    this.visible = false; this.stone.visible = false;
  }
}
