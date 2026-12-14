import { NOISE } from './noise.js';

// Pass 2 — the continuous tone/height field, evaluated ONCE PER DITHER CELL
// (render target is outRes / cellSize). This keeps all the expensive noise
// work at a tiny resolution; the full-res pass only does lookups.
//
// Coordinates: p is height-normalised and centred (y in [-0.5, 0.5]) so a
// composition is identical at any output size; wider frames just see more.
export const FIELD_FRAG = /* glsl */ `precision highp float;
precision highp int;
uniform vec2 uOutRes;
uniform float uCellOut;
uniform float uPhase, uLoop, uLoopLen;
uniform float uAmp, uFreq, uNoiseScale, uWarp, uWaveMix, uEvolve;
uniform int uOctaves, uLayers;
uniform vec2 uWaveDir[4];
uniform float uWavePhase[4];
uniform vec3 uSeedA, uSeedB, uSeedC;
uniform float uTilt, uFocal, uFog;
uniform float uLevel, uGradient, uCurve, uHorizon;
uniform sampler2D uSim;
uniform vec2 uSimScale;
uniform float uRipple;
uniform vec2 uPointer;
uniform float uPStrength, uPRadius, uPFalloff, uPCore, uPRim;
out vec4 fragColor;
${NOISE}
vec3 project(vec2 p) {
float ca = cos(uTilt), sa = sin(uTilt);
vec3 fwd = vec3(0.0, sa, -ca);
vec3 up = vec3(0.0, ca, sa);
vec3 rd = normalize(vec3(p.x, 0.0, 0.0) + p.y * up + uFocal * fwd);
if (rd.z > -0.02) return vec3(0.0);
float t = uFocal / -rd.z;
vec2 q = rd.xy * t - vec2(0.0, uFocal * sa / ca);
float fog = exp(-max(t - uFocal / ca, 0.0) * uFog);
return vec3(q, fog);
}
float surface(vec2 q, float t) {
vec2 b = q * uNoiseScale;
float tz = t * uEvolve;
vec2 w = vec2(
fbm(vec3(b + uSeedA.xy, tz + uSeedA.z)),
fbm(vec3(b + uSeedB.xy, tz * 1.13 + uSeedB.z)));
float n = fbm(vec3(b + uWarp * w + vec2(0.0, -t * 0.12) + uSeedC.xy, tz * 0.8 + uSeedC.z));
float wv = 0.0;
for (int i = 0; i < 4; i++) {
if (i >= uLayers) break;
float fi = float(i);
wv += sin(dot(q, uWaveDir[i]) * uFreq + uWarp * 2.2 * (w.x + w.y) - t * (1.4 + fi * 0.45) + uWavePhase[i]);
}
wv /= float(max(uLayers, 1));
return mix(n * 1.4, wv * 0.8, uWaveMix);
}
void main() {
vec2 cell = floor(gl_FragCoord.xy);
vec2 px = (cell + 0.5) * uCellOut;
vec2 p = (px - 0.5 * uOutRes) / uOutRes.y;
vec3 pr = project(p);
float h = 0.0;
if (pr.z > 0.0) {
float s;
if (uLoop > 0.5) {
float tl = mod(uPhase, uLoopLen);
s = mix(surface(pr.xy, tl), surface(pr.xy, tl - uLoopLen), tl / uLoopLen);
} else {
s = surface(pr.xy, uPhase);
}
h = s * uAmp;
}
vec2 suv = p * uSimScale + 0.5;
float inside = step(0.0, suv.x) * step(suv.x, 1.0) * step(0.0, suv.y) * step(suv.y, 1.0);
h += texture(uSim, suv).r * uRipple * inside;
float d = length(p - uPointer) / max(uPRadius, 1e-4);
float core = exp(-d * d * uPFalloff * 1.5);
float rk = (d - 1.0) * uPFalloff * 1.8;
float rim = exp(-rk * rk);
h += uPStrength * (uPCore * core + uPRim * rim);
float v = pow(clamp(0.5 - p.y, 0.0, 1.0), uCurve);
float base = uLevel + uGradient * (v - uHorizon);
float tone = (base + h) * pr.z;
fragColor = vec4(tone, h, 0.0, 1.0);
}
`;
