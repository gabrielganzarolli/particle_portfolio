uniform float uOpacity;
uniform float uVolume;   // 0 = flat soft disc, 1 = fully shaded sphere
uniform float uLines;    // 0 = round particles, 1 = short strokes
uniform float uLineLen;  // the sprite's growth for a stroke; keeps the stroke as thin as at 2.2

varying vec3  vColor;
varying float vSpeed;
varying float vFocus;
varying float vAngle;
varying float vLenK;
varying float vCurve;     // this hair's bend, signed
varying vec2  vC;         // position in the stroke's square, -0.5..0.5
varying float vWiden;     // sub-pixel hairs drawn a pixel wide (points.vert)

uniform float uThick;     // stroke thickness, 1 = as tuned
uniform float uTaper;     // 0 = even width, 1 = the tip thins to nothing

// Coverage of one hair at point c of its square: a line along vAngle, bent by vCurve
// into a gentle arc, thinning from root to tip by uTaper, with soft ends.
float hair(vec2 c) {
  float cs = cos(vAngle);
  float sn = sin(vAngle);
  vec2 r = vec2(cs * c.x + sn * c.y, -sn * c.x + cs * c.y);
  // A hair is held at its root (r.x = -0.5), so it bends more and more
  // towards the tip, not as a symmetric arc.
  float along = clamp(r.x + 0.5, 0.0, 1.0);
  float y = r.y - vCurve * (along * along - 0.33) * 0.5;
  float w = mix(1.0, 1.0 - uTaper, clamp(r.x + 0.5, 0.0, 1.0));
  float thin = uThick * w * 2.2 / max(uLineLen * vLenK, 1.0) * vWiden;
  return (1.0 - smoothstep(0.035 * thin, 0.075 * thin, abs(y))) * (1.0 - smoothstep(0.34, 0.5, abs(r.x)));
}

void main() {
  vec2 c = vC;
  float d = length(c);
  if (d > 0.5) discard;

  // Strokes only (the normal case): a stroke covers a few percent of its
  // square sprite, so every other pixel is dropped here, before any shading
  // or blending is paid for it.
  if (uLines > 0.999) {
    float line0 = hair(c);
    if (line0 < 0.004) discard;
    vec3 col0 = vColor * 0.9 * (1.0 + clamp(vSpeed, 0.0, 4.0) * 0.42);
    gl_FragColor = vec4(min(col0, vec3(1.6)), line0 * uOpacity * vFocus);
    return;
  }

  // Flat look: bright core, soft edge (what bloom turns into glow).
  float flat_a = smoothstep(0.5, 0.12, d);
  flat_a *= flat_a;

  // Volume: treat the point as a small sphere. The normal comes from the
  // point coordinate, lit from the upper left, with a soft specular glint.
  // The edge stays crisp, so each particle reads as an object, not as grain.
  vec2 uv = c * 2.0;
  float z = sqrt(max(1.0 - dot(uv, uv), 0.0));
  vec3 n = vec3(uv.x, -uv.y, z);
  vec3 l = normalize(vec3(-0.45, 0.6, 0.65));
  float diff = clamp(dot(n, l), 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-l, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 18.0);
  float edge = 1.0 - smoothstep(0.86, 1.0, length(uv));
  float lit = 0.3 + 0.7 * diff;

  float a = mix(flat_a, edge, uVolume);
  vec3 base = vColor * mix(1.0, lit, uVolume) + vec3(spec * 0.3 * uVolume);

  // Stroke: a thin line through the sprite's centre, along vAngle, with soft
  // ends. It replaces the round shape as uLines goes to 1.
  float line = hair(c);
  a = mix(a, line, uLines);
  base = mix(base, vColor * 0.9, uLines);

  // Moving particles spark, so a transition visibly flares.
  vec3 col = base * (1.0 + clamp(vSpeed, 0.0, 4.0) * 0.42);

  gl_FragColor = vec4(min(col, vec3(1.6)), a * uOpacity * vFocus);
}
