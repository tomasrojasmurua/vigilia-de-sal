import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const DOWN = /* glsl */ `precision highp float; varying vec2 vUv; uniform sampler2D t; uniform vec2 px;
void main(){ vec3 c=texture2D(t,vUv).rgb*.5; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=texture2D(t,vUv+o*px).rgb*.125; } gl_FragColor=vec4(min(c,vec3(24.)),1.); }`;
const UP = /* glsl */ `precision highp float; varying vec2 vUv; uniform sampler2D t; uniform vec2 px;
void main(){ vec3 c=vec3(0.); c+=texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px*vec2(1.,1.)).rgb+texture2D(t,vUv+px*vec2(-1.,-1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb;
  c+=2.*(texture2D(t,vUv+px*vec2(0.,1.4)).rgb+texture2D(t,vUv-px*vec2(0.,1.4)).rgb+texture2D(t,vUv+px*vec2(1.4,0.)).rgb+texture2D(t,vUv-px*vec2(1.4,0.)).rgb); gl_FragColor=vec4(c/12.,1.); }`;
/** Tono, foco de miniatura, halo, viñeta y grano en una sola pasada. */
const FINAL = /* glsl */ `precision highp float; varying vec2 vUv; uniform sampler2D tScene,tSoft,tBloom; uniform float uTime,uFocus,uTilt,uDread,uFade,uExposure; uniform vec2 uRes;
vec3 agx(vec3 v){ const mat3 m=mat3(.842479,.0423283,.0423756,.0784336,.878469,.0784336,.0792237,.0791661,.879143);
  v=m*v; v=clamp((log2(max(v,1e-6))+12.47393)/16.5,0.,1.); vec3 x2=v*v,x4=x2*x2;
  v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
  float l=dot(v,vec3(.2126,.7152,.0722)); v=pow(max(v,0.),vec3(1.38)); v=l+(v-l)*1.22;
  const mat3 n=mat3(1.19688,-.0528969,-.0529716,-.0980209,1.1519,-.0980435,-.0990297,-.0989612,1.15107); return n*v; }
void main(){ vec2 q=vUv-.5; float r=dot(q,q);
  vec2 uv=vUv; vec2 ca=q*r*(.004+.02*uDread);
  float blur=smoothstep(.16,.5,abs(vUv.y-uFocus))*uTilt;
  vec3 sharp=vec3(texture2D(tScene,uv+ca).r,texture2D(tScene,uv).g,texture2D(tScene,uv-ca).b);
  vec3 c=mix(sharp,texture2D(tSoft,uv).rgb,blur);
  c+=(texture2D(tBloom,uv).rgb)*.14;
  c*=uExposure*mix(1.,smoothstep(.62,.08,r*(1.15+.5*uDread)),.72);
  c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(.75,1.02,1.),.45*uDread);
  c=agx(c);
  // Tinta fría en las sombras; solo lo cálido conserva su color.
  float lum=dot(c,vec3(.3,.6,.1)), warm=smoothstep(.02,.22,c.r-c.b); c=mix(mix(vec3(lum)*vec3(.88,1.,1.05),c,.52),c,warm);
  c=mix(c,c*vec3(.86,1.,1.05)+vec3(-.006,.001,.005),1.-smoothstep(0.,.4,c.g));
  float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;
  gl_FragColor=vec4(clamp(c+g*.028,0.,1.)*uFade,1.); }`;

export class Post {
  readonly uniforms = {
    tScene: { value: null as THREE.Texture | null }, tSoft: { value: null as THREE.Texture | null }, tBloom: { value: null as THREE.Texture | null },
    uTime: { value: 0 }, uFocus: { value: 0.5 }, uTilt: { value: 1 }, uDread: { value: 0 }, uFade: { value: 0 }, uExposure: { value: 1.42 }, uRes: { value: new THREE.Vector2() },
  };
  target: THREE.WebGLRenderTarget;
  private mips: THREE.WebGLRenderTarget[] = [];
  private ups: THREE.WebGLRenderTarget[] = [];
  private readonly scene = new THREE.Scene();
  private readonly cam = new THREE.Camera();
  private readonly quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private readonly down = Post.pass(DOWN);
  private readonly up = Post.pass(UP);
  private readonly final = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FINAL, uniforms: this.uniforms, depthTest: false, depthWrite: false });

  constructor(private readonly renderer: THREE.WebGLRenderer, samples: number) {
    this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples });
    const small = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.mips = [0, 1, 2, 3, 4].map(small);
    this.ups = [0, 1, 2].map(small);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }
  private static pass(f: string) {
    return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false });
  }
  resize(w: number, h: number) {
    this.target.setSize(w, h);
    this.mips.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    this.ups.forEach((m, i) => m.setSize(this.mips[i + 1]!.width, this.mips[i + 1]!.height));
    this.uniforms.uRes.value.set(w, h);
  }
  private blit(mat: THREE.ShaderMaterial, src: THREE.WebGLRenderTarget, dst: THREE.WebGLRenderTarget) {
    mat.uniforms.t!.value = src.texture;
    (mat.uniforms.px!.value as THREE.Vector2).set(1 / src.width, 1 / src.height);
    this.quad.material = mat;
    this.renderer.setRenderTarget(dst);
    this.renderer.render(this.scene, this.cam);
  }
  render() {
    let src = this.target;
    for (const m of this.mips) { this.blit(this.down, src, m); src = m; }
    for (let i = this.ups.length - 1; i >= 0; i--) { this.blit(this.up, src, this.ups[i]!); src = this.ups[i]!; }
    this.uniforms.tScene.value = this.target.texture;
    this.uniforms.tSoft.value = this.mips[1]!.texture;
    this.uniforms.tBloom.value = this.ups[0]!.texture;
    this.quad.material = this.final;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.cam);
  }
}
