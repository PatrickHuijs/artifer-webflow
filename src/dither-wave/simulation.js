import * as THREE from 'three';
import { makeMaterial } from './pass.js';
import { SIM_FRAG } from './shaders/sim.js';

const STEP = 1 / 60;
const SUBSTEPS = 2;
const SIM_HEIGHT = 256;

// GPU ripple simulation. Runs at a fixed 60 Hz regardless of display rate,
// so ripple behaviour is identical on 60/120/144 Hz screens.
export class RippleSim {
  constructor(gl, pass) {
    this.gl = gl;
    this.pass = pass;
    this.w = 0;
    this.h = 0;
    this.acc = 0;
    this.targets = [];
    this.pending = { has: false, ax: 0, ay: 0, bx: 0, by: 0, imp: 0 };
    this.mat = makeMaterial(SIM_FRAG, {
      uState: { value: null },
      uTexel: { value: new THREE.Vector2() },
      uC2: { value: 0.3 },
      uDamp: { value: 0.99 },
      uAspect: { value: 1 },
      uRadius: { value: 0.05 },
      uImpulse: { value: 0 },
      uA: { value: new THREE.Vector2() },
      uB: { value: new THREE.Vector2() },
    });
  }

  resize(aspect) {
    const h = SIM_HEIGHT;
    const w = Math.max(16, Math.min(768, Math.round(h * aspect)));
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.targets.forEach((t) => t.dispose());
    const opts = {
      type: THREE.HalfFloatType, format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      depthBuffer: false, stencilBuffer: false,
    };
    this.targets = [new THREE.WebGLRenderTarget(w, h, opts), new THREE.WebGLRenderTarget(w, h, opts)];
    this.clear();
  }

  clear() {
    this.gl.setClearColor(0x000000, 0);
    for (const t of this.targets) {
      this.gl.setRenderTarget(t);
      this.gl.clear(true, false, false);
    }
    this.gl.setRenderTarget(null);
  }

  get texture() {
    return this.targets[0].texture;
  }

  // Impulses are queued and consumed by the next sim step, so nothing is lost
  // on frames where no fixed step happens (high refresh rates).
  queueImpulse(ax, ay, bx, by, imp) {
    const p = this.pending;
    if (!p.has) { p.ax = ax; p.ay = ay; p.imp = 0; p.has = true; }
    p.bx = bx;
    p.by = by;
    if (Math.abs(imp) > Math.abs(p.imp)) p.imp = imp;
  }

  step(dt, prm) {
    const u = this.mat.uniforms;
    u.uTexel.value.set(1 / this.w, 1 / this.h);
    u.uC2.value = prm.c2;
    u.uDamp.value = prm.damp;
    u.uAspect.value = this.w / this.h;
    u.uRadius.value = prm.radius;

    this.acc = Math.min(this.acc + dt, STEP * 4);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      for (let k = 0; k < SUBSTEPS; k++) {
        const p = this.pending;
        if (p.has) {
          u.uA.value.set(p.ax, p.ay);
          u.uB.value.set(p.bx, p.by);
          u.uImpulse.value = p.imp;
          p.has = false;
        } else {
          u.uImpulse.value = 0;
        }
        u.uState.value = this.targets[0].texture;
        this.pass.render(this.gl, this.mat, this.targets[1]);
        this.targets.reverse();
      }
    }
  }
}
