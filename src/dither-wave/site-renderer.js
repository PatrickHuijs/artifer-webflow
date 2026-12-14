import * as THREE from 'three';
import { FullscreenPass, makeMaterial } from './pass.js';
import { RippleSim } from './simulation.js';
import { FIELD_FRAG } from './shaders/field.js';
import { DITHER_FRAG } from './shaders/dither.js';
import { mulberry32 } from './site-config.js';

const PATTERNS = { bayer8: 0, bayer4: 1, bayer2: 2, halftone: 3, noise: 4, lines: 5 };
const NO_POINTER = { x: 0, y: 0, strength: 0, core: 0, rim: 0 };
const FIELD_RT = {
  type: THREE.HalfFloatType, format: THREE.RGBAFormat,
  minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
  depthBuffer: false, stencilBuffer: false,
};

function hexToVec3(hex, v) {
  const n = parseInt(hex.slice(1), 16);
  return v.set(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

// Renderer / scene setup. Three passes per frame:
//   1. ripple sim (ping-pong, ~256px tall)
//   2. tone field (one texel per dither cell)
//   3. dither (full resolution, to canvas or export target)
// The same _renderFrame() drives both the live preview and offscreen export,
// so exports are the preview composition at any resolution.
export class DitherWaveRenderer {
  constructor(canvas) {
    const gl = new THREE.WebGLRenderer({
      canvas, antialias: false, alpha: true, premultipliedAlpha: true,
      powerPreference: 'high-performance', preserveDrawingBuffer: false,
    });
    if (!gl.capabilities.isWebGL2) throw new Error('WebGL 2 required');
    gl.autoClear = false;
    this.gl = gl;
    this.pass = new FullscreenPass();
    this.sim = new RippleSim(gl, this.pass);
    this.phase = 0;
    this.paused = false;
    this.viewW = 1;
    this.viewH = 1;
    this.cellOut = 1;
    this.pointerState = { ...NO_POINTER };
    this._size = new THREE.Vector2();
    this.fieldRT = new THREE.WebGLRenderTarget(1, 1, FIELD_RT);
    this.exportFieldRT = null;
    this.exportRT = null;

    const v2 = () => ({ value: new THREE.Vector2() });
    const v3 = () => ({ value: new THREE.Vector3() });
    const f = (x = 0) => ({ value: x });
    this.fieldMat = makeMaterial(FIELD_FRAG, {
      uOutRes: v2(), uCellOut: f(1), uPhase: f(), uLoop: f(), uLoopLen: f(1),
      uAmp: f(), uFreq: f(), uNoiseScale: f(), uWarp: f(), uWaveMix: f(), uEvolve: f(),
      uOctaves: f(4), uLayers: f(2),
      uWaveDir: { value: [0, 1, 2, 3].map(() => new THREE.Vector2(0, 1)) },
      uWavePhase: { value: [0, 0, 0, 0] },
      uSeedA: v3(), uSeedB: v3(), uSeedC: v3(),
      uTilt: f(), uFocal: f(1.6), uFog: f(),
      uLevel: f(), uGradient: f(), uCurve: f(1), uHorizon: f(),
      uSim: { value: null }, uSimScale: v2(), uRipple: f(),
      uPointer: v2(), uPStrength: f(), uPRadius: f(0.1), uPFalloff: f(1), uPCore: f(), uPRim: f(),
    });
    this.ditherMat = makeMaterial(DITHER_FRAG, {
      uField: { value: null }, uFieldSize: v2(), uCellOut: f(1), uCellNorm: f(0.01),
      uContrast: f(1), uThreshold: f(), uRelief: f(), uLight: v2(),
      uPattern: f(0), uDotSize: f(1), uRound: f(),
      uFg: v3(), uBg: v3(), uAccent: v3(),
      uUseAccent: f(), uAccentMode: f(), uAccentAmount: f(0.35), uAccentDir: v2(), uOutRes: v2(),
      uTransparent: f(), uPremul: f(1),
    });
  }

  applyConfig(cfg) {
    this.cfg = cfg;
    const f = this.fieldMat.uniforms;
    const d = this.ditherMat.uniforms;
    const s = cfg.surface;
    f.uAmp.value = s.amplitude;
    f.uFreq.value = s.frequency;
    f.uNoiseScale.value = s.noiseScale;
    f.uWarp.value = s.distortion;
    f.uWaveMix.value = s.waveMix;
    f.uOctaves.value = s.complexity | 0;
    f.uLayers.value = s.density | 0;
    f.uEvolve.value = cfg.motion.evolve;
    f.uTilt.value = (cfg.camera.tilt * Math.PI) / 180;
    f.uFocal.value = cfg.camera.focal;
    f.uFog.value = cfg.camera.fog;
    f.uLevel.value = cfg.tone.level;
    f.uGradient.value = cfg.tone.gradient;
    f.uCurve.value = cfg.tone.curve;
    f.uHorizon.value = cfg.tone.horizon;

    // Seed -> deterministic noise offsets and wave directions.
    const rnd = mulberry32(cfg.seed | 0);
    for (const u of [f.uSeedA, f.uSeedB, f.uSeedC]) u.value.set(rnd() * 200 - 100, rnd() * 200 - 100, rnd() * 50);
    const base = Math.PI / 2 + (rnd() - 0.5) * 1.2;
    for (let i = 0; i < 4; i++) {
      const a = base + i * 2.39996 + (rnd() - 0.5) * 0.5;
      f.uWaveDir.value[i].set(Math.cos(a), Math.sin(a));
      f.uWavePhase.value[i] = rnd() * Math.PI * 2;
    }

    d.uContrast.value = cfg.tone.contrast;
    d.uThreshold.value = cfg.tone.threshold;
    d.uRelief.value = cfg.tone.relief;
    const la = (cfg.tone.lightAngle * Math.PI) / 180;
    d.uLight.value.set(Math.cos(la), Math.sin(la));
    d.uPattern.value = PATTERNS[cfg.dither.pattern] ?? 0;
    d.uDotSize.value = cfg.dither.dotSize;
    d.uRound.value = cfg.dither.shape === 'round' ? 1 : 0;
    hexToVec3(cfg.color.fg, d.uFg.value);
    hexToVec3(cfg.color.bg, d.uBg.value);
    hexToVec3(cfg.color.accent, d.uAccent.value);
    d.uUseAccent.value = cfg.color.useAccent ? 1 : 0;
    d.uAccentMode.value = cfg.color.accentMode === 'gradient' ? 1 : 0;
    d.uAccentAmount.value = cfg.color.accentAmount;
    const aa = (cfg.color.accentAngle * Math.PI) / 180;
    d.uAccentDir.value.set(Math.cos(aa), Math.sin(aa));
  }

  resize(cssW, cssH, dpr) {
    this.viewW = Math.max(1, cssW);
    this.viewH = Math.max(1, cssH);
    this.gl.setPixelRatio(dpr);
    this.gl.setSize(this.viewW, this.viewH, false);
    this.sim.resize(this.viewW / this.viewH);
  }

  loopLength() {
    return this.cfg.motion.loopDuration * Math.max(this.cfg.motion.speed, 0.01);
  }

  // Advance time, ease the pointer, feed and step the ripple sim.
  update(dt, pointer) {
    const pc = this.cfg.pointer;
    if (!this.paused) this.phase += dt * this.cfg.motion.speed;
    pointer.update(dt, pc.inertia);

    const ps = this.pointerState;
    ps.x = pointer.pos.x;
    ps.y = pointer.pos.y;
    ps.core = pc.mode === 'press' ? -1 : pc.mode === 'lift' ? 1 : 0;
    ps.rim = pc.mode === 'press' ? 0.5 : pc.mode === 'lift' ? -0.3 : 0;
    ps.strength = pc.strength * pointer.presence * (1 + pointer.press * 0.7);

    const splash = pointer.takeSplash();
    const drive = Math.min(pointer.speed * 0.9, 2) * pointer.presence + splash * 5;
    if (drive > 0.002) {
      const k = this.viewH / this.viewW;
      const sign = pc.mode === 'lift' ? 1 : -1;
      this.sim.queueImpulse(
        pointer.prev.x * k + 0.5, pointer.prev.y + 0.5,
        pointer.pos.x * k + 0.5, pointer.pos.y + 0.5,
        sign * drive * 0.022,
      );
    }
    this.sim.step(dt, { c2: pc.rippleSpeed, damp: pc.damping, radius: pc.radius * 0.3 });
  }

  _renderFrame(target, outW, outH, o) {
    const cfg = this.cfg;
    const cellOut = Math.max(1, Math.round((cfg.dither.cell * outH) / 1080));
    const fw = Math.ceil(outW / cellOut);
    const fh = Math.ceil(outH / cellOut);
    if (o.fieldRT.width !== fw || o.fieldRT.height !== fh) o.fieldRT.setSize(fw, fh);

    const f = this.fieldMat.uniforms;
    f.uOutRes.value.set(outW, outH);
    f.uCellOut.value = cellOut;
    f.uPhase.value = o.phase;
    f.uLoop.value = o.loop ? 1 : 0;
    f.uLoopLen.value = Math.max(1e-3, this.loopLength());
    f.uSim.value = this.sim.texture;
    f.uSimScale.value.set(this.viewH / this.viewW, 1);
    f.uRipple.value = o.interaction ? cfg.pointer.ripple : 0;
    const ps = o.interaction ? this.pointerState : NO_POINTER;
    f.uPointer.value.set(ps.x, ps.y);
    f.uPStrength.value = ps.strength;
    f.uPCore.value = ps.core;
    f.uPRim.value = ps.rim;
    f.uPRadius.value = cfg.pointer.radius;
    f.uPFalloff.value = cfg.pointer.falloff;
    this.pass.render(this.gl, this.fieldMat, o.fieldRT);

    const d = this.ditherMat.uniforms;
    d.uField.value = o.fieldRT.texture;
    d.uFieldSize.value.set(fw, fh);
    d.uCellOut.value = cellOut;
    d.uCellNorm.value = cellOut / outH;
    d.uOutRes.value.set(outW, outH);
    d.uTransparent.value = o.transparent ? 1 : 0;
    d.uPremul.value = o.premul ? 1 : 0;
    this.pass.render(this.gl, this.ditherMat, target);
    return cellOut;
  }

  renderPreview() {
    this.gl.getDrawingBufferSize(this._size);
    this.cellOut = this._renderFrame(null, this._size.x, this._size.y, {
      fieldRT: this.fieldRT, phase: this.phase, loop: this.cfg.motion.loop,
      interaction: true, transparent: this.cfg.color.transparent, premul: true,
    });
  }

}
