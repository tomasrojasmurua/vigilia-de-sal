import type { CreatureId, HeroId } from '../core/types.ts';
import type { Figure } from './figure.ts';

/** Estado de animación; los valores van de 0 a 1 y los mueve quien dirige la escena. */
export interface Pose { walk: number; strike: number; hit: number; phase: number; stun: number }
export type Species = HeroId | CreatureId | 'oyente';
const S = Math.sin, C = Math.cos;

function humanoid(f: Figure, p: Pose, t: number, heavy: number) {
  const b = f.bones, w = p.walk, g = p.phase, br = S(t * 1.6) * 0.012;
  b.root!.position.y = f.rest.get(b.root!)!.y + Math.abs(S(g)) * 0.025 * w - 0.02 * w * heavy + br * 0.4;
  b.root!.rotation.set(0.06 * w, 0, S(g) * 0.04 * w * (1 + heavy));
  b.spine!.rotation.set(0.05 * w + br * 2 + p.strike * 0.5 - p.hit * 0.45, S(g) * 0.12 * w - p.strike * 0.5, S(t * 0.7) * 0.015);
  b.legL!.rotation.x = S(g) * 0.6 * w; b.legR!.rotation.x = -S(g) * 0.6 * w;
  b.armL!.rotation.set(-S(g) * 0.35 * w - 0.12 - p.hit * 0.8, 0, 0.05 + S(t * 1.1) * 0.02);
  b.foreL!.rotation.x = -0.25 - 0.15 * w + S(t * 1.3) * 0.03;
}
export function animate(kind: Species, f: Figure, p: Pose, t: number) {
  const b = f.bones, g = p.phase, w = p.walk;
  switch (kind) {
    case 'ines': case 'mateo': case 'elvira': case 'bautista': {
      humanoid(f, p, t, 0);
      const up = S(Math.min(1, p.strike * 1.4) * Math.PI);
      b.armR!.rotation.set(S(g) * 0.3 * w - 0.1 - up * 2.1, 0, -0.05); b.foreR!.rotation.x = -0.25 - up * 0.5;
      b.head!.rotation.set(-p.strike * 0.2 + 0.05 * S(t * 0.9), 0.22 * S(t * 0.37) * (1 - w), 0);
      break;
    }
    case 'salobre': {
      humanoid(f, p, t, 1);
      const tw = Math.max(0, S(t * 0.9) * S(t * 2.3) - 0.72) * 3;
      b.spine!.rotation.x += 0.28; b.head!.rotation.set(0.12 + tw * 0.3 * S(t * 40), 0.25 * S(t * 0.5) + tw * 0.4, 0.2 * S(t * 0.6));
      b.armL!.rotation.x -= p.strike * 1.9; b.armR!.rotation.set(-0.45 - 0.2 * w * S(g) - p.strike * 1.5, 0, -0.15); b.foreR!.rotation.x = -0.35 + 0.1 * S(t * 1.7);
      break;
    }
    case 'zancuda': {
      b.root!.position.y = f.rest.get(b.root!)!.y + 0.05 * S(t * 1.1) + 0.07 * S(g * 2) * w - 0.35 * p.strike + p.hit * 0.1;
      b.root!.rotation.set(0.05 * S(t * 0.8) + p.strike * 0.35, 0.05 * S(t * 0.6), 0.04 * S(t * 0.9));
      b.horn!.rotation.set(0.12 * S(t * 0.7) + p.strike * 0.5, 0.5 * S(t * 0.43) * (1 - w), 0.08 * S(t * 1.3)); b.horn!.scale.setScalar(1 + 0.05 * S(t * 3.1) + 0.3 * p.strike);
      for (let i = 0; i < 5; i++) {
        const q = g + i * 2.513, lift = Math.max(0, S(q)) * w, a = (i / 5) * Math.PI * 2 + 0.95, front = p.strike * (S(a) > 0.3 ? 1 : 0);
        b[`hip${i}`]!.rotation.set(-lift * 0.3 + C(q) * 0.16 * w - front * 0.7, 0, 0.03 * S(t * 1.2 + i) + lift * 0.12 * C(a));
        b[`knee${i}`]!.rotation.set(lift * 0.35 * S(a) + front * 0.5, 0, -lift * 0.35 * C(a)); b[`shin${i}`]!.rotation.x = lift * 0.3 - front * 0.5;
      }
      break;
    }
    case 'velo': {
      b.root!.position.y = f.rest.get(b.root!)!.y + 0.12 + 0.07 * S(t * 1.2); b.root!.rotation.set(0.2 * w + p.strike * 0.5 - p.hit * 0.4, 0.15 * S(t * 0.5), 0.07 * S(t * 0.9));
      b.head!.rotation.set(-0.15 * p.strike + 0.08 * S(t * 0.8), 0, 0.22 * S(t * 0.55));
      for (let i = 0; i < 4; i++) b[`hem${i}`]!.rotation.set(0.12 + 0.12 * w + 0.16 * S(t * 1.7 - i * 0.9), 0, 0.12 * S(t * 1.3 - i * 1.1));
      break;
    }
    case 'doblador': {
      humanoid(f, p, t * 0.7, 2);
      b.spine!.rotation.x = 0.12 + 0.03 * S(t) + p.strike * 0.55 - p.hit * 0.2; const sw = S(t * 1.5) * 0.5 + S(g) * 0.4 * w;
      b.bell!.rotation.set(0.05 * S(t * 0.75), 0.1 * S(t * 0.4), 0.09 * S(t * 1.5) + 0.35 * p.strike * S(t * 22)); b.clapper!.rotation.set(sw * 0.3, 0, sw);
      b.armR!.rotation.set(S(g) * 0.3 * w - p.strike * 2.0, 0, -0.06); b.armL!.rotation.x -= p.strike * 1.6; b.foreR!.rotation.x = -0.2 - p.strike * 0.4;
      break;
    }
    case 'vidal': {
      humanoid(f, p, t * 0.8, 0.6);
      // Barre el suelo con el telescopio, se detiene, y vuelve a empezar.
      const sweep = S(t * 0.55) * 0.75, tic = Math.max(0, S(t * 1.7) - 0.93) * 8;
      b.spine!.rotation.x += 0.16; b.head!.rotation.set(0.1 + 0.08 * S(t * 0.8) - p.strike * 0.5 + tic * 0.06 * S(t * 50), sweep * (1 - w * 0.6), 0.1 * S(t * 0.4));
      b.armR!.rotation.set(-0.12 + 0.06 * S(t * 1.4) - p.strike * 0.7, sweep * 0.4, 0); b.armL!.rotation.x = -0.1 - p.strike * 1.9 + S(g) * 0.3 * w;
      break;
    }
    case 'ulloa': {
      humanoid(f, p, t * 0.6, 2.2);
      const load = 0.05 * S(t * 0.9) + 0.025 * S(t * 7);
      b.root!.position.y -= 0.02 + 0.02 * S(t * 0.9); b.spine!.rotation.set(0.1 + load + p.strike * 0.75 - p.hit * 0.25, S(g) * 0.08 * w, load * 0.8 + p.strike * 0.25 * S(t * 9));
      b.head!.rotation.set(0.1 + 0.05 * S(t * 0.7), 0.3 * S(t * 0.33), 0); b.armL!.rotation.set(load * 0.5, 0, 0); b.foreL!.rotation.x = 0; b.armR!.rotation.set(load * 0.5, 0, 0); b.foreR!.rotation.x = 0;
      break;
    }
    case 'constanza': {
      const heave = 0.5 + 0.5 * S(g * 1.0); b.root!.position.y = f.rest.get(b.root!)!.y + 0.02 * S(t * 1.1) - 0.05 * w * heave; b.root!.rotation.set(0.1 * w * heave + p.strike * 0.2 - p.hit * 0.15, 0.05 * S(t * 0.4), 0.05 * S(t * 0.6) * (1 + w));
      for (let i = 0; i < 5; i++) b[`t${i}`]!.rotation.set(0.14 * S(t * (0.7 + i * 0.13) + i * 1.9) + p.strike * 0.7 + 0.22 * w * S(g + i * 1.3) - p.hit * 0.4, 0.2 * S(t * 0.45 + i * 2.2), 0.14 * S(t * 0.62 + i * 1.4));
      b.anchor!.rotation.y = 0.08 * S(t * 0.5) + 0.12 * w * S(g);
      break;
    }
    case 'amalia': {
      // Se mueve como algo que cuelga: primero tira el tallo, después la sigue el cuerpo.
      const pull = S(t * 0.8), jerk = Math.max(0, S(t * 0.61) * S(t * 1.9) - 0.6) * 2.2;
      b.root!.position.y = f.rest.get(b.root!)!.y + 0.03 * S(t * 0.8) + 0.05 * w; b.root!.rotation.set(0.1 * w, 0.1 * S(t * 0.4), 0.04 * pull);
      b.spine!.rotation.set(0.05 * pull + p.strike * 0.55 - p.hit * 0.4, 0.14 * S(t * 0.5), 0.06 * S(t * 0.8 - 0.6)); b.head!.rotation.set(0.12 + 0.1 * S(t * 0.8 - 1) - p.strike * 0.7, 0.2 * S(t * 0.37), 0.34 * S(t * 0.43) + jerk * 0.3);
      b.armR!.rotation.set(-0.1 + 0.14 * S(t * 0.7) - p.strike * 0.9, 0.12 * S(t * 0.5), 0); b.foreR!.rotation.set(0, 0, 0.14 * S(t * 1.1)); b.armL!.rotation.set(0.06 * S(t * 0.9) - p.strike * 1.7, 0, 0.05 * S(t * 0.6)); b.stalk!.rotation.set(0.03 * pull, 0.05 * S(t * 0.6), 0.05 * pull);
      break;
    }
    case 'oyente': {
      b.core!.rotation.set(0.05 * S(t * 0.5) + p.strike * 0.2, 0.08 * S(t * 0.33), 0.05 * S(t * 0.4)); b.core!.scale.setScalar(1 + 0.018 * S(t * 1.1) + 0.07 * p.strike - 0.05 * p.hit);
      for (let i = 0; i < 9; i++) b[`petal${i}`]!.rotation.set(0.22 * S(t * 0.8 - i * 0.6) - 0.5 * p.strike + 0.6 * p.hit, 0.2 * C(t * 0.7 - i * 0.7), 0.06 * S(t + i));
      for (let i = 0; i < 6; i++) { b[`arm${i}`]!.rotation.set(0.05 * S(t * 0.6 + i * 1.9) - 0.12 * p.strike, 0, 0.05 * S(t * 0.5 + i)); b[`fore${i}`]!.rotation.set(0.1 * S(t * 0.7 + i * 2.3), 0, 0.06 * C(t * 0.6 + i)); }
      break;
    }
  }
  if (p.stun > 0) { const k = S(t * 18) * 0.05 * p.stun; f.mesh.rotation.z = k; } else f.mesh.rotation.z = 0;
}
export const newPose = (): Pose => ({ walk: 0, strike: 0, hit: 0, phase: Math.random() * 6, stun: 0 });
