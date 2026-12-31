import * as THREE from 'three';
import { LOC_IDS } from '../content/locations.ts';
import type { LocId } from '../core/types.ts';
import { shared } from './materials.ts';
import type { WorldInfo } from './world.ts';

export interface NodeMark { reach: number; noise: number; goal: number; aim: number }

/** Marcas sobre el suelo: a dónde puedes ir, dónde hay ruido y dónde está el objetivo. Una sola llamada de dibujo. */
export class Marks {
  readonly mesh: THREE.InstancedMesh;
  private readonly now = new Float32Array(LOC_IDS.length * 4);
  private readonly goal = new Float32Array(LOC_IDS.length * 4);
  private readonly attr = new THREE.InstancedBufferAttribute(this.now, 4);

  constructor(w: WorldInfo) {
    const g = new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2);
    this.attr.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aState', this.attr);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime }, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      vertexShader: 'attribute vec4 aState; varying vec4 s; varying vec2 p; void main(){ s=aState; p=position.xz; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }',
      fragmentShader: /* glsl */ `precision highp float; varying vec4 s; varying vec2 p; uniform float uTime;
        float ring(float r,float c,float w){ return smoothstep(w,0.,abs(r-c)); }
        void main(){ float r=length(p), a=atan(p.y,p.x); vec3 c=vec3(0.);
          float dash=smoothstep(-.1,.25,sin(a*18.+uTime*.7));
          c+=vec3(.75,.95,.88)*s.x*(ring(r,1.22,.035)*dash*.9+.10*smoothstep(1.2,.4,r)+.05*smoothstep(1.3,1.1,r)*(.5+.5*sin(uTime*2.2)));
          c+=vec3(1.,.62,.24)*s.z*(ring(r,1.38,.03)+ring(r,1.48,.015)*.7+ring(mod(a+uTime*.25,.7854),.39,.035)*ring(r,1.6,.1))*(.75+.25*sin(uTime*2.));
          c+=vec3(.6,.9,1.)*s.w*(ring(r,1.22+.1*sin(uTime*5.),.05)*1.2+.16*smoothstep(1.3,.2,r));
          float n=min(s.y,5.)/5.; if(s.y>.01){ float R=1.4+2.4*n; for(int i=0;i<4;i++){ float k=fract(uTime*.32+float(i)*.25);
              float wob=.05*sin(a*9.+uTime*4.+float(i)*2.); c+=mix(vec3(.35,.85,.8),vec3(1.,.28,.2),n)*ring(r+wob,k*R,.03+.06*k)*(1.-k)*(.45+1.1*n); } }
          c*=smoothstep(4.,3.,r); gl_FragColor=vec4(c,1.); }`,
    });
    this.mesh = new THREE.InstancedMesh(g, m, LOC_IDS.length);
    const M = new THREE.Matrix4();
    LOC_IDS.forEach((l, i) => { const [x, y, z] = w.nodes[l]; this.mesh.setMatrixAt(i, M.makeTranslation(x, y + 0.07, z)); });
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
  set(l: LocId, m: Partial<NodeMark>) {
    const i = LOC_IDS.indexOf(l) * 4;
    if (m.reach !== undefined) this.goal[i] = m.reach;
    if (m.noise !== undefined) this.goal[i + 1] = m.noise;
    if (m.goal !== undefined) this.goal[i + 2] = m.goal;
    if (m.aim !== undefined) this.goal[i + 3] = m.aim;
  }
  step(dt: number) {
    let moved = false; const k = 1 - Math.exp(-dt * 6);
    for (let i = 0; i < this.now.length; i++) { const d = this.goal[i]! - this.now[i]!; if (Math.abs(d) > 1e-3) { this.now[i]! += d * k; moved = true; } }
    if (moved) this.attr.needsUpdate = true;
  }
}

/** Ecos por recoger: esquirlas de luz que orbitan cada lugar. */
export class Echoes {
  private static readonly MAX = 48;
  readonly mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09, 0).scale(0.6, 1.5, 0.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 3.2, 2.7) }), Echoes.MAX);
  private readonly count: Partial<Record<LocId, number>> = {};
  private readonly M = new THREE.Matrix4();
  private readonly Q = new THREE.Quaternion();
  private readonly E = new THREE.Euler();
  constructor(private readonly w: WorldInfo) { this.mesh.frustumCulled = false; }
  set(l: LocId, n: number) { this.count[l] = n; }
  step(t: number) {
    let k = 0;
    for (const l of LOC_IDS) {
      const n = this.count[l] ?? 0, [x, y, z] = this.w.nodes[l];
      for (let i = 0; i < n && k < Echoes.MAX; i++, k++) {
        const a = t * 0.35 + (i / n) * Math.PI * 2;
        this.Q.setFromEuler(this.E.set(0.3 * Math.sin(t + i), t * 1.2 + i, 0.25));
        this.M.compose(new THREE.Vector3(x + Math.cos(a) * 1.5, y + 0.75 + 0.14 * Math.sin(t * 1.4 + i * 2), z + Math.sin(a) * 1.2), this.Q, new THREE.Vector3(1, 1, 1));
        this.mesh.setMatrixAt(k, this.M);
      }
    }
    this.mesh.count = k; this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Polvo suspendido (GPU) y chispas de impacto (reserva fija, sin crear objetos en juego). */
export class Dust {
  readonly points: THREE.Points;
  private readonly center = { value: new THREE.Vector3() };
  constructor(n: number, dpr: { value: number }) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3).map(() => Math.random());
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime, uC: this.center, uP: dpr },
      vertexShader: `uniform float uTime,uP; uniform vec3 uC; varying float a; void main(){ vec3 b=vec3(22.,6.,16.);
        vec3 q=position*b+vec3(uTime*.35,sin(uTime*.3+position.x*40.)*.4,uTime*.12); q=mod(q-uC,b)-b*.5+uC; q.y=position.y*b.y+uC.y-.5;
        vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; a=(.25+.75*fract(position.x*91.))*(.6+.4*sin(uTime+position.z*50.)); gl_PointSize=uP*(14.+22.*fract(position.z*37.))/-v.z; }`,
      fragmentShader: 'precision mediump float; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.55,.72,.68)*a*smoothstep(.5,.1,d)*.5,1.); }',
    }));
    this.points.frustumCulled = false; this.points.renderOrder = 4;
  }
  follow(v: THREE.Vector3) { this.center.value.copy(v); }
}
export class Sparks {
  private static readonly N = 220;
  readonly points: THREE.Points;
  private readonly pos = new Float32Array(Sparks.N * 3);
  private readonly col = new Float32Array(Sparks.N * 4);
  private readonly vel = new Float32Array(Sparks.N * 3);
  private readonly life = new Float32Array(Sparks.N);
  private next = 0; private alive = false;
  constructor(dpr: { value: number }) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.col, 4));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uP: dpr },
      vertexShader: 'attribute vec4 aC; varying vec4 c; uniform float uP; void main(){ c=aC; vec4 v=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=uP*(30.+90.*aC.a)/-v.z*step(.001,aC.a); }',
      fragmentShader: 'precision mediump float; varying vec4 c; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c.rgb*c.a*smoothstep(.5,0.,d)*2.,1.); }',
    }));
    this.points.frustumCulled = false; this.points.renderOrder = 5;
  }
  burst(at: THREE.Vector3, color: number, n = 40, speed = 2.6, up = 1.6) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      const k = this.next; this.next = (this.next + 1) % Sparks.N;
      const a = Math.random() * 6.283, r = Math.random() * speed;
      this.pos.set([at.x, at.y, at.z], k * 3); this.vel.set([Math.cos(a) * r, Math.random() * speed * 0.6 + up * Math.random(), Math.sin(a) * r], k * 3);
      this.col.set([c.r, c.g, c.b, 1], k * 4); this.life[k] = 0.5 + Math.random() * 0.8;
    }
    this.alive = true;
  }
  step(dt: number) {
    if (!this.alive) return;
    this.alive = false;
    for (let i = 0; i < Sparks.N; i++) {
      if (this.life[i]! <= 0) continue;
      this.alive = true; this.life[i]! -= dt; this.vel[i * 3 + 1]! -= 3.4 * dt;
      for (let q = 0; q < 3; q++) { this.vel[i * 3 + q]! *= 1 - 1.4 * dt; this.pos[i * 3 + q]! += this.vel[i * 3 + q]! * dt; }
      this.col[i * 4 + 3] = Math.max(0, Math.min(1, this.life[i]! * 1.4));
    }
    this.points.geometry.getAttribute('position').needsUpdate = true; this.points.geometry.getAttribute('aC').needsUpdate = true;
  }
}

/** Haz de una luz encendida. El del faro gira. */
export function beacon(color: number, spin: boolean): THREE.Mesh {
  const g = spin ? new THREE.ConeGeometry(1.7, 17, 20, 1, true).translate(0, -8.5, 0).rotateZ(Math.PI / 2) : new THREE.CylinderGeometry(0.95, 0.3, 13, 20, 1, true).translate(0, 6.5, 0);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uC: { value: new THREE.Color(color) }, uK: { value: 0 }, uTime: shared.uTime },
    vertexShader: 'varying vec2 vUv; varying vec3 n,v; void main(){ vUv=uv; vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*p; }',
    fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 n,v; uniform vec3 uC; uniform float uK,uTime; void main(){ float e=pow(abs(dot(normalize(n),normalize(v))),1.6);
      float l=${spin ? 'pow(vUv.y,2.2)' : 'pow(1.-vUv.y,1.6)'}; gl_FragColor=vec4(uC*e*l*uK*(.9+.1*sin(uTime*7.)),1.); }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 3;
  return mesh;
}
export function sky(): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uTime: shared.uTime, uFog: shared.uFogColor, uGlow: shared.uFogGlow },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `precision highp float; varying vec3 d; uniform float uTime; uniform vec3 uFog,uGlow; float h(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.7)))*43758.54); }
      void main(){ vec3 n=normalize(d); float y=max(0.,n.y); vec3 c=mix(uFog,vec3(.006,.014,.022),smoothstep(0.,.5,y)); c+=uGlow*.35*exp(-y*9.);
        vec3 q=n*110.; float s=h(floor(q)); vec3 f=fract(q)-.5; c+=step(.9965,s)*smoothstep(.35,0.,length(f))*(.5+.5*sin(uTime*1.7+s*900.))*smoothstep(.05,.3,y)*vec3(.8,1.,.95)*1.6;
        vec3 m=normalize(vec3(-.42,.36,-1.)); float a=dot(n,m); c+=vec3(.75,.86,.8)*smoothstep(.9988,.9991,a)*1.5+vec3(.2,.32,.31)*pow(max(0.,a),90.)*.8; gl_FragColor=vec4(c,1.); }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(80, 24, 16), m); mesh.renderOrder = -1; mesh.frustumCulled = false;
  return mesh;
}
