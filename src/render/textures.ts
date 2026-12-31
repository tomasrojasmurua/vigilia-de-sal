import * as THREE from 'three';

/**
 * Relieves generados en la GPU al arrancar: una sola textura RGBA guarda la altura de
 * cuatro materiales, así que el sombreador resuelve cuatro superficies con una lectura.
 */
const COMMON = /* glsl */ `
precision highp float;
varying vec2 vUv;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p,float per){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  #define H(o) h21(mod(i+o,per)+.37)
  return mix(mix(H(vec2(0,0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1,1)),f.x),f.y); }
float fb(vec2 uv,float per){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(uv*per,per); per*=2.; a*=.5; } return s; }
vec3 vor(vec2 uv,float per){ vec2 p=uv*per,i=floor(p); float a=9.,b=9.,id=0.;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 c=i+vec2(x,y),w=mod(c,per); vec2 o=vec2(h21(w+.1),h21(w+7.7));
    float d=length(c+o-p); if(d<a){b=a;a=d;id=h21(w+3.3);} else if(d<b) b=d; } return vec3(a,b,id); }
`;
const FIGURE = /* glsl */ `
void main(){ vec2 u=vUv;
  vec3 pore=vor(u,26.); float skin=.55*fb(u,8.)+.45*smoothstep(0.,.35,pore.y-pore.x);
  float th=sin(u.x*402.)*sin(u.y*402.); float cloth=.5+.18*th+.4*(fb(u+3.,6.)-.5);
  vec3 g=vor(u+.05*fb(u,6.),14.); float salt=.75*g.z+.35*smoothstep(0.,.12,g.y-g.x)-.15;
  float metal=.62+.3*(fb(u*vec2(1.,1.),10.)-.5)-.35*smoothstep(.58,.72,fb(u+9.,12.));
  gl_FragColor=vec4(skin,cloth,salt,metal); }`;
const BUILT = /* glsl */ `
void main(){ vec2 u=vUv;
  float row=floor(u.y*8.),e=abs(fract(u.y*8.)-.5); float grain=fb(vec2(u.x*1.+h21(vec2(row,3.)),u.y*6.),8.);
  float wood=(.45+.45*grain+.22*h21(vec2(row,9.)))*smoothstep(.5,.44,e);
  float corr=.5+.4*sin(u.x*6.2832*16.); float iron=corr*.8+.3*(fb(u,10.)-.5)-.2*smoothstep(.6,.75,fb(u+4.,7.));
  vec2 q=u*vec2(6.,10.); float r2=floor(q.y); q.x+=.5*mod(r2,2.); vec2 f=abs(fract(q)-.5); float br=smoothstep(.5,.43,max(f.x,f.y*1.05));
  float stone=br*(.55+.3*h21(mod(floor(q),vec2(6.,10.))))+.35*(fb(u,14.)-.4);
  vec3 g=vor(u,12.); float salt=.7*g.z+.35*smoothstep(0.,.14,g.y-g.x)-.1;
  gl_FragColor=vec4(wood,iron,stone,salt); }`;
const GROUND = /* glsl */ `
void main(){ vec2 u=vUv;
  vec3 a=vor(u+.06*fb(u,5.),7.); float rock=.55*fb(u,6.)+.4*smoothstep(0.,.5,a.y-a.x);
  float sand=.5+.08*sin((u.y+.05*fb(u,4.))*6.2832*12.)+.3*(fb(u,20.)-.5);
  vec3 c=vor(u+.02*fb(u,8.),6.); float edge=c.y-c.x; float salt=.35+.5*smoothstep(.16,.0,edge)+.12*(fb(u,24.)-.5);
  vec3 p=vor(u,18.); float gravel=smoothstep(.6,.05,p.x)*(.5+.5*p.z);
  gl_FragColor=vec4(rock,sand,salt,gravel); }`;

export type Surface = 'figure' | 'built' | 'ground';

export function makeReliefs(renderer: THREE.WebGLRenderer, size: number): Record<Surface, THREE.Texture> {
  const scene = new THREE.Scene(), cam = new THREE.Camera();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  scene.add(quad);
  const bake = (body: string) => {
    const rt = new THREE.WebGLRenderTarget(size, size, {
      wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, anisotropy: 4,
    });
    const mat = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: COMMON + body, depthTest: false, blending: THREE.NoBlending,
    });
    quad.material = mat;
    renderer.setRenderTarget(rt);
    renderer.render(scene, cam);
    mat.dispose();
    return rt.texture;
  };
  const out = { figure: bake(FIGURE), built: bake(BUILT), ground: bake(GROUND) };
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  return out;
}
