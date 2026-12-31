import * as THREE from 'three';

const damp = (a: number, b: number, l: number, dt: number) => a + (b - a) * (1 - Math.exp(-l * dt));

/** Cámara de diorama: sigue un foco, admite arrastre y pellizco, y tiembla cuando toca. */
export class CameraRig {
  readonly cam = new THREE.PerspectiveCamera(30, 2, 0.5, 120);
  readonly target = new THREE.Vector3();
  dist = 15; pitch = 0.82; yaw = 0;
  private readonly cur = { x: 0, y: 0, z: 0, d: 26, p: 0.5, w: 0 };
  private shakeT = 0; private shakeA = 0;
  lag = 3.2;
  readonly bounds = new THREE.Box2(new THREE.Vector2(-15, -7), new THREE.Vector2(15, 9));

  look(x: number, y: number, z: number, o: { dist?: number; pitch?: number; yaw?: number; lag?: number } = {}) {
    this.target.set(x, y, z);
    this.dist = o.dist ?? this.dist; this.pitch = o.pitch ?? this.pitch; this.yaw = o.yaw ?? this.yaw; this.lag = o.lag ?? 3.2;
  }
  snap() { Object.assign(this.cur, { x: this.target.x, y: this.target.y, z: this.target.z, d: this.dist, p: this.pitch, w: this.yaw }); }
  pan(dx: number, dy: number, h: number) {
    const k = (2 * this.dist * Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2))) / h;
    this.target.x = THREE.MathUtils.clamp(this.target.x - dx * k, this.bounds.min.x, this.bounds.max.x);
    this.target.z = THREE.MathUtils.clamp(this.target.z - (dy * k) / Math.sin(this.pitch), this.bounds.min.y, this.bounds.max.y);
    this.lag = 14;
  }
  zoom(f: number) { this.dist = THREE.MathUtils.clamp(this.dist * f, 8, 34); this.lag = 10; }
  shake(a: number) { this.shakeA = Math.max(this.shakeA, a); this.shakeT = 0; }

  update(dt: number, time: number) {
    const c = this.cur, l = this.lag;
    c.x = damp(c.x, this.target.x, l, dt); c.y = damp(c.y, this.target.y, l, dt); c.z = damp(c.z, this.target.z, l, dt);
    c.d = damp(c.d, this.dist, l * 0.8, dt); c.p = damp(c.p, this.pitch, l * 0.8, dt); c.w = damp(c.w, this.yaw, l * 0.8, dt);
    this.shakeT += dt; this.shakeA *= Math.exp(-dt * 4.5);
    const s = this.shakeA, sx = Math.sin(time * 47) * s, sy = Math.sin(time * 39 + 1) * s;
    const sway = Math.sin(time * 0.23) * 0.012, h = Math.cos(c.p) * c.d;
    this.cam.position.set(c.x + Math.sin(c.w + sway) * h + sx, c.y + Math.sin(c.p) * c.d + sy, c.z + Math.cos(c.w + sway) * h);
    this.cam.lookAt(c.x + sx * 0.6, c.y + sy * 0.6, c.z);
    this.cam.updateMatrixWorld();
  }
}
