/*
 * The ice in two programs, with the noise in a picture. As one shader with the noise in formulas it took the graphics
 * driver nine seconds to build, and the whole page stood still meanwhile. The relief of the ice does not change while it
 * grows, so it is drawn once, into a picture of its own: its height in two bytes, the feathers, the distance to a crack.
 */
export const vertex = `#version 300 es
in vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }`
const head = /* glsl */ `#version 300 es
  precision highp float;
  uniform sampler2D grain; uniform vec2 card; uniform vec4 room; uniform float scale; out vec4 result;
  vec4 dice(vec2 p) { return texelFetch(grain, ivec2(p) & 255, 0); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); return texture(grain, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0).r; }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return v; }
  // Where a pixel is on the card, from its middle, in the card's own pixels; y goes down.
  vec2 here() { return vec2(gl_FragCoord.x, (card.y + room.y + room.w) * scale - gl_FragCoord.y) / scale - vec2(room.x, room.y) - card * 0.5; }
`
export const relief = /* glsl */ `${head}
  // Thin crests that fork, like frost on a window.
  float feather(vec2 p) {
    p += 9.0 * vec2(fbm(p * 0.035), fbm(p * 0.035 + 4.7));
    float v = 0.0, a = 0.55;
    vec2 q = p * 0.055;
    for (int i = 0; i < 4; i++) { float r = 1.0 - abs(2.0 * noise(q) - 1.0); v += a * r * r * r; q = mat2(1.5, 1.35, -1.35, 1.5) * q + 3.1; a *= 0.52; }
    return v;
  }
  // Broken plates: x the distance to a crack, yz a tilt of its own for each.
  vec3 plates(vec2 p) {
    vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; vec2 who = vec2(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y); vec2 r = g + dice(i + g).xy - f; float d = dot(r, r);
      if (d < a) { b = a; a = d; who = i + g; } else if (d < b) b = d;
    }
    return vec3(sqrt(b) - sqrt(a), dice(who + 3.0).zw - 0.5);
  }
  void main() {
    vec2 p = here();
    float f = feather(p);
    vec3 c = plates(p * 0.021 + fbm(p * 0.02) * 0.8);
    float h = clamp((dot(c.yz, p) * 0.10 + f * 2.6 + fbm(p * 0.12) * 1.8 + 12.0) / 32.0, 0.0, 1.0) * 255.0;
    result = vec4(floor(h) / 255.0, fract(h), f * 0.6, min(1.0, c.x * 4.0));
  }`
export const sheet = /* glsl */ `${head}
  uniform sampler2D field; uniform float grow; uniform vec2 hand; uniform float corner;
  float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }

  // How far outside the ice a point is (negative inside), for what has grown so far. y goes down.
  float outline(vec2 p) {
    vec2 h = card * 0.5;
    float swell = (2.5 + 7.0 * fbm(p * 0.06 + 2.0)) * smoothstep(0.1, 0.8, grow);
    float d = box(p, h, corner) - swell;
    float late = smoothstep(0.45, 1.0, grow);
    for (int k = -1; k <= 1; k++) {
      float cell = floor(p.x / 17.0) + float(k);
      vec2 ab = dice(vec2(cell, 5.0)).xy; float a = ab.x, b = ab.y;
      if (a < 0.3) continue;
      float x = (cell + 0.5 + (b - 0.5) * 0.7) * 17.0;
      if (abs(x) > h.x - corner * 0.6) continue;
      float len = (7.0 + 34.0 * a * a) * late, y = p.y - h.y + 2.0, wide = 3.0 + 4.5 * b;
      float t = clamp(y / max(len, 0.01), 0.0, 1.0);
      float i = max(abs(p.x - x - sin(y * 0.16 + b * 9.0) * 0.7) - wide * pow(1.0 - t, 0.75), y - len);
      if (y > -4.0) { float s = clamp(0.5 + 0.5 * (d - i) / 5.0, 0.0, 1.0); d = mix(d, i, s) - 5.0 * s * (1.0 - s); }
    }
    return d;
  }
  float height(ivec2 at) { vec2 h = texelFetch(field, clamp(at, ivec2(0), textureSize(field, 0) - 1), 0).rg; return (h.x * 255.0 + h.y) / 255.0 * 32.0; }

  void main() {
    vec2 p = here();
    ivec2 at = ivec2(gl_FragCoord.xy);
    vec4 kept = texelFetch(field, at, 0);
    float d = outline(p);

    // The front: from the rim inward, feathers first.
    float f = kept.b / 0.6;
    float inward = clamp(-box(p, card * 0.5, corner) / (card.y * 0.5), 0.0, 1.0);
    // Needles ahead of it, drawn out along the way in.
    vec2 q = p / (card * 0.5);
    vec2 way = abs(q.x) * card.x > abs(q.y) * card.y + card.x - card.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    float needles = fbm(vec2(dot(p, way.yx) * 0.42, dot(p, way) * 0.07) + way * 31.0);
    float front = grow * 1.95 - 0.42 - inward * 0.95 + (needles - 0.45) * 0.55 + (f - 0.45) * 0.3 + (fbm(p * 0.022) - 0.5) * 0.55;
    float there = smoothstep(0.0, 0.34, front);
    float rime = smoothstep(0.0, 0.12, front) * (1.0 - smoothstep(0.16, 0.62, front));

    // The slope: of the relief, over two pixels each way, and of the rounded rim.
    float e = 2.0 / scale;
    vec2 slope = vec2(height(at + ivec2(2, 0)) - height(at - ivec2(2, 0)), height(at - ivec2(0, 2)) - height(at + ivec2(0, 2))) / (2.0 * e);
    float fall = exp(min(d, 0.0) / 7.0) * 5.0 / 7.0;
    slope = clamp(slope, -2.4, 2.4) - fall * clamp(vec2(dFdx(d), -dFdy(d)) * scale, -1.0, 1.0);
    vec3 n = normalize(vec3(-slope, 1.5));
    vec3 light = normalize(vec3(hand * card * 0.8 - p, 120.0));
    vec3 eye = vec3(0.0, 0.0, 1.0);
    float gloss = pow(max(0.0, dot(reflect(-light, n), eye)), 46.0);
    float sheen = pow(max(0.0, dot(reflect(-normalize(vec3(-0.5, -0.8, 0.9)), n), eye)), 14.0);
    float rim = pow(1.0 - n.z, 1.4);
    float crack = (1.0 - smoothstep(0.0, 0.14, kept.a)) * 0.5;
    vec4 spark = dice(floor(p * 1.6));
    float glitter = step(0.985, spark.x) * pow(max(0.0, dot(normalize(vec3(spark.yz - 0.5, 0.7)), light)), 24.0);

    vec3 deep = vec3(0.30, 0.62, 0.86), pale = vec3(0.80, 0.94, 1.0);
    float white = clamp(f * 0.85 + rime * 0.8 + crack * 0.5, 0.0, 1.0);
    vec3 colour = mix(deep, pale, clamp(0.35 + white * 0.7 + rim * 0.3, 0.0, 1.0));
    colour += vec3(1.0) * (gloss * 1.1 + sheen * 0.35 + glitter * 1.4) + vec3(0.75, 0.9, 1.0) * crack * 0.3;
    float thick = exp(min(d, 0.0) / 16.0);
    float a = there * clamp(0.26 + thick * 0.45 + white * 0.4 + rim * 0.3, 0.0, 0.94);
    a = max(a, (gloss + glitter) * there);
    a *= 1.0 - smoothstep(-0.6, 0.6, d);
    result = grow > 0.0 ? vec4(min(colour, 1.6) * a, a) : vec4(0.0);
  }`

