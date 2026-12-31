/** Visor de esculturas para desarrollo: dev/viewer.html?f=ines,mateo&yaw=0.4 */
import * as THREE from 'three';
import { makeReliefs } from '../src/render/textures.ts';
import { shared, uber } from '../src/render/materials.ts';
import { buildFigure, parseFigure } from '../src/render/figure.ts';

const files = import.meta.glob('../src/assets/*.bin', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const q = new URLSearchParams(location.search), names = (q.get('f') ?? 'ines').split(',');
const r = new THREE.WebGLRenderer({ antialias: true });
r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.2;
document.body.append(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color(0x14262a);
const lm = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); lm.needsUpdate = true; shared.uLamps.value = lm;
shared.uFogNear.value = 500; shared.uFogFar.value = 900; shared.uFogAmount.value = 0;
const h = Number(q.get('h') ?? 1.1), gap = Number(q.get('gap') ?? 0.8);
const cam = new THREE.PerspectiveCamera(24, innerWidth / innerHeight, 0.1, 200);
const d = Math.max(h * 2.7, (gap * names.length) / (2 * Math.tan(0.21) * cam.aspect));
cam.position.set(0, h * 0.75, d); cam.lookAt(0, h * 0.5, 0);
s.add(new THREE.HemisphereLight(0x9cc4c8, 0x3a2a20, 1.1));
const key = new THREE.DirectionalLight(0xffd9a8, 3.2); key.position.set(-2, 2.5, 3); s.add(key);
const back = new THREE.DirectionalLight(0x8fd0d8, 3); back.position.set(2, 2, -3); s.add(back);
const mat = uber({ surface: 'figure', relief: makeReliefs(r, 512).figure, rim: 0.4 });
await Promise.all(names.map(async (n, i) => {
  const a = parseFigure(await (await fetch(files[`../src/assets/${n}.bin`]!)).arrayBuffer());
  const f = buildFigure(a, mat);
  f.mesh.position.x = (i - (names.length - 1) / 2) * gap; f.mesh.rotation.y = Number(q.get('yaw') ?? 0.4);
  s.add(f.mesh);
}));
r.render(s, cam);
document.title = 'listo';
