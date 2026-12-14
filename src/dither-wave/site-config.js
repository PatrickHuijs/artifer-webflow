export const DEFAULTS = {
  version: 1,
  name: 'Artifer',
  seed: 7,
  time: 0,
  surface: { amplitude: 0.2, frequency: 6, density: 2, waveMix: 0.3, noiseScale: 1.3, complexity: 4, distortion: 0.9 },
  motion: { speed: 0.35, evolve: 0.35, loop: false, loopDuration: 8 },
  pointer: { mode: 'press', radius: 0.16, strength: 0.36, falloff: 1.1, inertia: 0.8, ripple: 0.7, rippleSpeed: 0.35, damping: 0.992 },
  tone: { level: 0.3, gradient: 0.7, curve: 1.6, horizon: 0.4, contrast: 1.05, threshold: 0, relief: 0.2, lightAngle: 120 },
  dither: { pattern: 'bayer8', cell: 3.75, dotSize: 1, shape: 'square' },
  color: {
    fg: '#edebe3', bg: '#272626', transparent: false,
    useAccent: false, accent: '#f4f7ee', accentMode: 'tones', accentAmount: 0.35, accentAngle: 90,
  },
  camera: { tilt: 18, focal: 1.6, fog: 0.1 },
  export: { width: 1920, height: 1080, transparent: false, interaction: true, fps: 30 },
};


export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

