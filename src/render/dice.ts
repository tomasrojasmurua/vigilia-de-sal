import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Face } from '../core/types.ts';
import { ease, type Tweens } from './tween.ts';

const ORDER: Face[] = ['luz', 'luz', 'luz', 'sal', 'sal', 'ojo'];
/** Giros que ponen cada cara (+x −x +y −y +z −z) mirando a la cámara. */
const TURN = [[0, -Math.PI / 2, 0], [0, Math.PI / 2, 0], [Math.PI / 2, 0, 0], [-Math.PI / 2, 0, 0], [0, 0, 0], [0, Math.PI, 0]].map(([x, y, z]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)));

function draw(face: Face, glow: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = glow ? '#000' : '#d9d0c0'; g.fillRect(0, 0, 128, 128);
  if (!glow) for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${i % 2 ? '255,250,240' : '120,105,90'},.10)`; g.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 14, 1 + Math.random() * 3); }
  g.translate(64, 64); g.lineCap = 'round'; g.lineJoin = 'round';
  const ink = (a: string, b: string) => { g.strokeStyle = g.fillStyle = glow ? b : a; };
  if (face === 'luz') {
    ink('#7a3d10', '#ff9a3c'); g.beginPath(); g.moveTo(0, -34); g.bezierCurveTo(30, -4, 24, 32, 0, 34); g.bezierCurveTo(-24, 32, -28, 0, -8, -10); g.bezierCurveTo(-4, -18, -4, -26, 0, -34); g.fill();
    g.fillStyle = glow ? '#fff0c0' : '#e8b070'; g.beginPath(); g.ellipse(1, 17, 8, 12, 0, 0, 7); g.fill();
  } else if (face === 'ojo') {
    ink('#0d3b3a', '#46ffe0'); g.lineWidth = 7; g.beginPath(); g.moveTo(-42, 0); g.quadraticCurveTo(0, -40, 42, 0); g.quadraticCurveTo(0, 40, -42, 0); g.stroke(); g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill();
  } else if (!glow) {
    g.strokeStyle = 'rgba(110,98,84,.55)'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 1.047; g.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); } g.closePath(); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** Dados de sal. El resultado lo decide el motor; aquí solo caen con peso. */
export class DiceTray {
  readonly scene = new THREE.Scene();
  readonly cam = new THREE.PerspectiveCamera(26, 2, 0.1, 40);
  private readonly dice: THREE.Mesh[] = [];
  private readonly mats: THREE.Material[];
  private readonly geo = new RoundedBoxGeometry(1, 1, 1, 3, 0.13);
  visible = false;

  constructor(private readonly tw: Tweens) {
    const mk = (f: Face) => new THREE.MeshStandardMaterial({ map: draw(f, false), emissiveMap: draw(f, true), emissive: 0xffffff, emissiveIntensity: 1.6, roughness: 0.42 });
    const by = { luz: mk('luz'), sal: mk('sal'), ojo: mk('ojo') };
    this.mats = ORDER.map((f) => by[f]);
    this.cam.position.set(0, 0, 17);
    this.scene.add(new THREE.HemisphereLight(0xa8ccc8, 0x4a3020, 1.6));
    const k = new THREE.DirectionalLight(0xffd2a0, 3); k.position.set(-3, 5, 6); this.scene.add(k);
  }
  private slot(i: number, n: number) {
    const gap = Math.min(1.35, (this.cam.aspect * 4.2) / n);
    return new THREE.Vector3((i - (n - 1) / 2) * gap, -1.6, 0);
  }
  private settle(face: Face, seed: number) {
    const opts = ORDER.flatMap((f, i) => (f === face ? [i] : []));
    const q = TURN[opts[seed % opts.length]!]!.clone();
    return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (Math.random() - 0.5) * 0.24).multiply(q);
  }
  private throwOne(m: THREE.Mesh, to: THREE.Vector3, face: Face, i: number, onLand: () => void) {
    const end = this.settle(face, i), from = new THREE.Vector3(6 + Math.random() * 2, 3 + Math.random() * 2, 3), ax = new THREE.Vector3(Math.random() - 0.3, 1, Math.random() - 0.5).normalize(), turns = 9 + Math.random() * 5, q = new THREE.Quaternion();
    let landed = false;
    return this.tw.run(0.72 + i * 0.055, (k) => {
      const e = ease.out(k), hop = Math.abs(Math.sin(Math.min(1, k * 1.02) * Math.PI * 2.5)) * (1 - k) * 1.7;
      m.position.lerpVectors(from, to, e); m.position.y += hop;
      m.quaternion.copy(q.setFromAxisAngle(ax, turns * (1 - e))).multiply(end);
      if (!landed && k > 0.4) { landed = true; onLand(); }
    }, ease.lin);
  }
  async roll(faces: Face[], onLand: () => void) {
    this.visible = true;
    while (this.dice.length < faces.length) { const m = new THREE.Mesh(this.geo, this.mats); this.dice.push(m); this.scene.add(m); }
    this.dice.forEach((d, i) => { d.visible = i < faces.length; d.scale.setScalar(1); });
    await Promise.all(faces.map((f, i) => this.throwOne(this.dice[i]!, this.slot(i, faces.length), f, i, onLand)));
    this.show(faces);
  }
  async reroll(faces: Face[], changed: number[], onLand: () => void) {
    await Promise.all(changed.map((i, k) => this.throwOne(this.dice[i]!, this.slot(i, faces.length), faces[i]!, k, onLand)));
    this.show(faces);
  }
  /** Entran dados nuevos y los que ya estaban les hacen sitio. */
  async extend(faces: Face[], added: number, onLand: () => void) {
    const n = faces.length, old = n - added;
    while (this.dice.length < n) { const m = new THREE.Mesh(this.geo, this.mats); this.dice.push(m); this.scene.add(m); }
    const from = this.dice.slice(0, old).map((d) => d.position.clone());
    void this.tw.run(0.25, (k) => from.forEach((p, i) => this.dice[i]!.position.lerpVectors(p, this.slot(i, n), k)));
    const fresh = faces.slice(old);
    fresh.forEach((_, i) => { const d = this.dice[old + i]!; d.visible = true; d.scale.setScalar(1); });
    await Promise.all(fresh.map((f, i) => this.throwOne(this.dice[old + i]!, this.slot(old + i, n), f, i, onLand)));
    this.show(faces);
  }
  /** Los éxitos se adelantan; el resto queda atrás. */
  private show(faces: Face[]) {
    faces.forEach((f, i) => { const m = this.dice[i]!, a = m.scale.x, b = f === 'luz' ? 1.14 : 0.9; void this.tw.run(0.18, (k) => m.scale.setScalar(a + (b - a) * k)); });
  }
  async clear() {
    if (!this.visible) return;
    const ds = this.dice.filter((d) => d.visible), y = ds.map((d) => d.position.y);
    await this.tw.run(0.24, (k) => ds.forEach((d, i) => { d.position.y = y[i]! - k * 4; d.scale.setScalar(Math.max(0.01, 1 - k)); }), ease.in);
    this.visible = false;
  }
}
