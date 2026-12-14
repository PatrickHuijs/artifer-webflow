// Pass 3 — full-resolution dither. Each output pixel finds its cell, reads the
// cell's tone + neighbouring heights (for relief lighting) and thresholds it.
export const DITHER_FRAG = /* glsl */ `precision highp float;
precision highp int;
uniform sampler2D uField;
uniform vec2 uFieldSize;
uniform float uCellOut, uCellNorm;
uniform float uContrast, uThreshold, uRelief;
uniform vec2 uLight;
uniform int uPattern;
uniform float uDotSize, uRound;
uniform vec3 uFg, uBg, uAccent;
uniform float uUseAccent, uAccentMode, uAccentAmount;
uniform vec2 uAccentDir, uOutRes;
uniform float uTransparent, uPremul;
out vec4 fragColor;
float bayer2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }
float ign(vec2 c) { return fract(52.9829189 * fract(dot(c, vec2(0.06711056, 0.00583715)))); }
void main() {
vec2 pix = gl_FragCoord.xy;
vec2 cf = floor(pix / uCellOut);
ivec2 mx = ivec2(uFieldSize) - 1;
ivec2 c = clamp(ivec2(cf), ivec2(0), mx);
vec4 f = texelFetch(uField, c, 0);
float hl = texelFetch(uField, clamp(c - ivec2(1, 0), ivec2(0), mx), 0).g;
float hr = texelFetch(uField, clamp(c + ivec2(1, 0), ivec2(0), mx), 0).g;
float hd = texelFetch(uField, clamp(c - ivec2(0, 1), ivec2(0), mx), 0).g;
float hu = texelFetch(uField, clamp(c + ivec2(0, 1), ivec2(0), mx), 0).g;
vec2 grad = vec2(hr - hl, hu - hd) / (2.0 * uCellNorm);
vec3 n = normalize(vec3(-grad * 0.08, 1.0));
vec3 L = normalize(vec3(uLight, 0.9));
float shade = dot(n, L) - L.z;
float tone = f.r + uRelief * shade;
tone = (tone - 0.5) * uContrast + 0.5 + uThreshold;
vec2 local = fract(pix / uCellOut) - 0.5;
float aa = 1.0 / uCellOut;
float dist = mix(max(abs(local.x), abs(local.y)), length(local), uRound);
float on, hi;
float split = 1.0 - uAccentAmount;
float ta = (tone - split) / max(1.0 - split, 1e-3);
if (uPattern == 3) {
float rmax = mix(0.5, 0.7072, uRound) * mix(1.0, uDotSize, 0.5);
float r = sqrt(clamp(tone, 0.0, 1.0)) * rmax;
on = (1.0 - smoothstep(r - aa, r + aa, dist)) * step(0.004, tone);
float ra = sqrt(clamp(ta, 0.0, 1.0)) * rmax;
hi = (1.0 - smoothstep(ra - aa, ra + aa, dist)) * step(0.004, ta);
} else {
float thr, levels;
if (uPattern == 0) { thr = bayer8(cf); levels = 64.0; }
else if (uPattern == 1) { thr = bayer4(cf); levels = 16.0; }
else if (uPattern == 2) { thr = bayer2(cf); levels = 4.0; }
else if (uPattern == 4) { thr = ign(cf); levels = 256.0; }
else { thr = fract((cf.x + cf.y) * 0.125); levels = 8.0; }
on = step(thr + 0.5 / levels, tone);
hi = step(thr + 0.5 / levels, ta);
if (uDotSize < 0.999 || uRound > 0.5) {
float hs = 0.5 * uDotSize;
on *= 1.0 - smoothstep(hs - aa, hs + aa, dist);
}
}
vec2 p = (pix - 0.5 * uOutRes) / uOutRes.y;
float ext = 0.5 * (abs(uAccentDir.x) * uOutRes.x / uOutRes.y + abs(uAccentDir.y));
float g = dot(p, uAccentDir) / max(ext, 1e-3) * 0.5 + 0.5 + (uAccentAmount - 0.5);
float ramp = step(bayer8(cf.yx + 3.0) + 1.0 / 128.0, g);
float accent = mix(hi, ramp, uAccentMode) * uUseAccent;
vec3 ink = mix(uFg, uAccent, accent);
vec3 col = mix(uBg, ink, on);
float alpha = mix(1.0, on, uTransparent);
vec3 rgb = mix(col, ink, uTransparent);
if (uPremul > 0.5) rgb *= alpha;
fragColor = vec4(rgb, alpha);
}
`;
