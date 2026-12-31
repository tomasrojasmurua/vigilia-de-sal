import * as THREE from 'three';

/** Lee el formato que escribe tools/bake.ts. Los bloques se usan sin copiar. */
export interface FigureAsset { geometry: THREE.BufferGeometry; bones: { name: string; parent: number; pos: [number, number, number] }[] }

export function parseFigure(buf: ArrayBuffer): FigureAsset {
  const len = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))) as { n: number; i: number; scale: number; big: boolean; bones: FigureAsset['bones'] };
  let at = 4 + len;
  const N = head.n;
  const g = new THREE.BufferGeometry();
  // Posición normalizada a la escala real: se expande a flotante para no tocar las matrices de huesos.
  const q = new Int16Array(buf, at, N * 4); at += N * 8;
  const pos = new Float32Array(N * 3), k = head.scale / 32767;
  for (let i = 0; i < N; i++) { pos[i * 3] = q[i * 4]! * k; pos[i * 3 + 1] = q[i * 4 + 1]! * k; pos[i * 3 + 2] = q[i * 4 + 2]! * k; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const four = (C: typeof Int8Array | typeof Uint8Array) => { const a = new C(buf, at, N * 4); at += N * 4; return a; };
  const nor = new THREE.InterleavedBuffer(four(Int8Array), 4);
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(nor, 3, 0, true));
  g.setAttribute('aColor', new THREE.BufferAttribute(four(Uint8Array), 4, true));
  g.setAttribute('aMat', new THREE.BufferAttribute(four(Uint8Array), 4, true));
  g.setAttribute('aLayers', new THREE.BufferAttribute(four(Uint8Array), 4, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(four(Uint8Array), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(four(Uint8Array), 4, true));
  g.setIndex(new THREE.BufferAttribute(head.big ? new Uint32Array(buf, at, head.i) : new Uint16Array(buf, at, head.i), 1));
  g.computeBoundingSphere();
  return { geometry: g, bones: head.bones };
}

export interface Figure { mesh: THREE.SkinnedMesh; bones: Record<string, THREE.Bone>; rest: Map<THREE.Bone, THREE.Vector3> }

export function buildFigure(a: FigureAsset, material: THREE.Material): Figure {
  const bones = a.bones.map((b) => { const o = new THREE.Bone(); o.name = b.name; return o; });
  a.bones.forEach((b, i) => {
    const p = b.parent >= 0 ? a.bones[b.parent]!.pos : [0, 0, 0];
    bones[i]!.position.set(b.pos[0] - p[0]!, b.pos[1] - p[1]!, b.pos[2] - p[2]!);
    if (b.parent >= 0) bones[b.parent]!.add(bones[i]!);
  });
  const mesh = new THREE.SkinnedMesh(a.geometry, material);
  mesh.add(bones[0]!);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  // La animación nunca aleja la malla más de esto de su reposo.
  mesh.frustumCulled = false;
  return {
    mesh, bones: Object.fromEntries(bones.map((b) => [b.name, b])),
    rest: new Map(bones.map((b) => [b, b.position.clone()])),
  };
}
