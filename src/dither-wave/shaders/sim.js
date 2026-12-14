// Pass 1 — damped 2D wave equation on a ping-pong height field.
// R = height(t), G = height(t-1). The pointer injects a Gaussian along the
// segment it travelled this frame, so fast strokes leave continuous wakes.
export const SIM_FRAG = /* glsl */ `precision highp float;
uniform sampler2D uState;
uniform vec2 uTexel;
uniform float uC2, uDamp, uAspect, uRadius, uImpulse;
uniform vec2 uA, uB;
out vec4 fragColor;
float segDist(vec2 p, vec2 a, vec2 b) {
vec2 pa = p - a, ba = b - a;
float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);
return length(pa - ba * h);
}
void main() {
vec2 uv = gl_FragCoord.xy * uTexel;
vec2 s = texture(uState, uv).rg;
float l = texture(uState, uv - vec2(uTexel.x, 0.0)).r;
float r = texture(uState, uv + vec2(uTexel.x, 0.0)).r;
float d = texture(uState, uv - vec2(0.0, uTexel.y)).r;
float u = texture(uState, uv + vec2(0.0, uTexel.y)).r;
float hn = 2.0 * s.r - s.g + uC2 * (l + r + d + u - 4.0 * s.r);
hn *= uDamp;
vec2 asp = vec2(uAspect, 1.0);
float dist = segDist(uv * asp, uA * asp, uB * asp);
hn += uImpulse * exp(-dist * dist / (uRadius * uRadius));
fragColor = vec4(clamp(hn, -3.0, 3.0), s.r, 0.0, 1.0);
}
`;
