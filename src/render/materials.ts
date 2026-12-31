import * as THREE from 'three';
import type { Surface } from './textures.ts';

/** Uniformes compartidos: se escriben una vez por cuadro y los leen todos los materiales. */
export const shared = {
  uTime: { value: 0 },
  /** Mapa cenital de luces cálidas (ver lightmap.ts). */
  uLamps: { value: null as THREE.Texture | null },
  uLampRect: { value: new THREE.Vector4(-20, -20, 40, 40) },
  uFogColor: { value: new THREE.Color(0x0a1519) },
  uFogGlow: { value: new THREE.Color(0x25444a) },
  uFogNear: { value: 17 },
  uFogFar: { value: 46 },
  uFogFloor: { value: -0.4 },
  uFogHeight: { value: 1.6 },
  uFogAmount: { value: 0.78 },
};

const SCALE: Record<Surface, number> = { figure: 1.7, built: 0.42, ground: 0.24 };
const BUMP: Record<Surface, number> = { figure: 0.0022, built: 0.05, ground: 0.07 };

const VERT_HEAD = /* glsl */ `
attribute vec4 aColor; attribute vec4 aMat; attribute vec4 aLayers;
varying vec4 vCol; varying vec4 vMat; varying vec4 vLay; varying vec3 vRest; varying vec3 vRestN; varying vec3 vW;
`;
const FRAG_HEAD = /* glsl */ `
varying vec4 vCol; varying vec4 vMat; varying vec4 vLay; varying vec3 vRest; varying vec3 vRestN; varying vec3 vW;
uniform sampler2D uRelief, uLamps; uniform vec4 uLampRect; uniform vec2 uTone; uniform float uScale, uBump, uTime, uFlash, uDissolve, uGhost;
uniform vec3 uFogColor, uFogGlow, uRim; uniform float uFogNear, uFogFar, uFogFloor, uFogHeight, uFogAmount;
float gHeight;
float reliefAt(vec3 p, vec3 w){
  vec4 a=texture2D(uRelief,p.zy)*w.x+texture2D(uRelief,p.xz)*w.y+texture2D(uRelief,p.xy)*w.z;
  float k=dot(vLay,vec4(1.)); return mix(.5,dot(a,vLay)/max(.001,k),smoothstep(0.,.5,k));
}
float vnoise(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 u=i.xy+i.z*vec2(37.,17.)+f.xy;
  vec4 h=fract(sin(vec4(dot(i,vec3(1.,57.,113.)),dot(i,vec3(1.,57.,113.))+1.,dot(i,vec3(1.,57.,113.))+57.,dot(i,vec3(1.,57.,113.))+58.))*43758.5453);
  vec4 k=fract(sin(vec4(dot(i,vec3(1.,57.,113.)),dot(i,vec3(1.,57.,113.))+1.,dot(i,vec3(1.,57.,113.))+57.,dot(i,vec3(1.,57.,113.))+58.)+113.)*43758.5453);
  vec4 m=mix(h,k,f.z); return mix(mix(m.x,m.y,f.x),mix(m.z,m.w,f.x),f.y); }
`;

export interface UberOptions { surface: Surface; relief: THREE.Texture; rim?: number }
export type UberMaterial = THREE.MeshStandardMaterial & {
  fx: { uFlash: { value: number }; uDissolve: { value: number }; uGhost: { value: number }; uRim: { value: THREE.Color } };
};

/**
 * Un único material para todo lo sólido. Sobre MeshStandardMaterial añade relieve triplanar,
 * oclusión horneada, luz de lámparas por mapa cenital, contraluz y niebla con altura.
 */
export function uber(o: UberOptions): UberMaterial {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }) as UberMaterial;
  mat.fx = {
    uFlash: { value: 0 }, uDissolve: { value: 0 }, uGhost: { value: 0 },
    uRim: { value: new THREE.Color(0x7fb8b0).multiplyScalar(o.rim ?? 0) },
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, mat.fx, {
      uRelief: { value: o.relief }, uScale: { value: SCALE[o.surface] }, uBump: { value: BUMP[o.surface] },
      uTone: { value: o.surface === 'ground' ? new THREE.Vector2(0.55, 1.35) : new THREE.Vector2(0.5, 1.35) },
    });
    sh.vertexShader = VERT_HEAD + sh.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCol=vec4(aColor.rgb*aColor.rgb,aColor.a); vMat=aMat; vLay=aLayers; vRest=position; vRestN=normal;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 uw=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          uw=instanceMatrix*uw;
        #endif
        vW=(modelMatrix*uw).xyz;`);
    sh.fragmentShader = FRAG_HEAD + sh.fragmentShader
      .replace('#include <color_fragment>', /* glsl */ `
        vec3 tw=pow(abs(normalize(vRestN)),vec3(4.)); tw/=tw.x+tw.y+tw.z;
        gHeight=reliefAt(vRest*uScale,tw);
        #ifdef FINE
          // Segunda escala: grano cercano sobre el suelo.
          gHeight=mix(gHeight,dot(texture2D(uRelief,vRest.xz*uScale*4.7+.31),vLay),.42);
        #endif
        float ao=vCol.a;
        diffuseColor.rgb=vCol.rgb*mix(uTone.x,uTone.y,gHeight);
        if(uDissolve>0.){ float n=vnoise(vRest*14.)*.7+gHeight*.3; if(n<uDissolve) discard; diffuseColor.rgb=mix(vec3(.9,.86,.8),diffuseColor.rgb,smoothstep(0.,.12,n-uDissolve)); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMat.r+(.5-gHeight)*.35,.08,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.g*smoothstep(.2,.6,gHeight);')
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        { vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec2 dh=vec2(dFdx(gHeight),dFdy(gHeight))*uBump;
          vec3 r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1);
          vec3 g=sign(det)*(dh.x*r1+dh.y*r2); normal=normalize(abs(det)*normal-g); }`)
      .replace('#include <aomap_fragment>', /* glsl */ `
        reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao*ao;
        reflectedLight.directDiffuse*=mix(.45,1.,ao); reflectedLight.directSpecular*=ao;`)
      .replace('#include <emissivemap_fragment>', /* glsl */ `
        vec3 nW=normalize((vec4(normal,0.)*viewMatrix).xyz);
        vec2 lu=(vW.xz+nW.xz*.35-uLampRect.xy)/uLampRect.zw;
        vec4 lamp=texture2D(uLamps,lu);
        // El canal alfa guarda la altura de la fuente: la luz decae al alejarse de ella.
        float lift=exp(-max(0.,vW.y-(lamp.a*8.-2.))*.75)*(.55+.45*nW.y+.25*abs(nW.z));
        totalEmissiveRadiance+=diffuseColor.rgb*(1.-vMat.g*.6)*lamp.rgb*lamp.rgb*2.7*lift*mix(.35,1.,ao);
        float pulse=.8+.2*sin(uTime*2.3+vRest.y*5.);
        totalEmissiveRadiance+=vCol.rgb*vMat.b*3.4*pulse;
        float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
        totalEmissiveRadiance+=uRim*rim*ao*(.35+.65*saturate(nW.y+.4));
        totalEmissiveRadiance+=vec3(1.,.42,.3)*uFlash;`)
      .replace('#include <fog_fragment>', /* glsl */ `
        { float d=length(vViewPosition);
          float far=smoothstep(uFogNear,uFogFar,d);
          float drift=.5+.5*sin(vW.x*.31+uTime*.13+sin(vW.z*.27-uTime*.09)*1.7);
          float low=uFogAmount*exp(-max(0.,vW.y-uFogFloor)/uFogHeight)*(.45+.55*drift)*smoothstep(7.,19.,d);
          float f=1.-(1.-far)*(1.-low);
          vec3 fc=mix(uFogColor,uFogGlow,low*.55)+lamp.rgb*lamp.rgb*.5*low;
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,f*(1.-uGhost)); }`);
  };
  if (o.surface === 'ground') mat.defines = { ...mat.defines, FINE: '' };
  mat.customProgramCacheKey = () => 'uber';
  return mat;
}
