// texturePosition and textureVelocity samplers are injected by
// GPUComputationRenderer from the declared variable dependencies — do not
// declare them here. `resolution` arrives as a #define.

// Clock of the swirl: it only runs while a phrase changes (ParticleField.update),
// so a phrase at rest holds still instead of breathing.
uniform float uFlowTime;
uniform float uDt;
uniform float uMorph;

uniform sampler2D uTargetA;
uniform sampler2D uTargetB;

uniform vec3  uMouse;
uniform vec3  uMouseVel;
uniform float uMouseActive;
uniform float uRepel;
uniform float uRepelScale;
uniform float uWake;
uniform float uRadius;

uniform float uSpring;
uniform float uDamping;
uniform float uTurbulence;
uniform float uNoiseScale;
uniform float uFlow;
uniform float uMaxSpeed;
uniform float uSnap;
uniform float uSweep; // width of the field, for the sweep across the word

// The head turns toward the pointer. Whichever end of the morph is the head
// (uHeadA, uHeadB) has its destinations rotated about the pivot, so the
// particles follow the turn on their springs, a beat behind.
uniform mat3 uHeadRot;
uniform vec3 uHeadPivot;
uniform float uHeadA;
uniform float uHeadB;

uniform sampler2D uFluid;
uniform float uFluidForce;
uniform mat4 uViewProj;

#define PI 3.14159265359

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;

  vec3 pos = texture2D(texturePosition, uv).xyz;
  vec3 vel = texture2D(textureVelocity, uv).xyz;

  // The head's .w says how far each point follows the turn: all of the head,
  // less and less down the neck, so the neck twists and its base stays put.
  vec4 ta = texture2D(uTargetA, uv);
  vec4 tb = texture2D(uTargetB, uv);
  vec3 ga = mix(ta.xyz, uHeadPivot + uHeadRot * (ta.xyz - uHeadPivot), uHeadA * ta.w);
  vec3 gb = mix(tb.xyz, uHeadPivot + uHeadRot * (tb.xyz - uHeadPivot), uHeadB * tb.w);

  // Every hair goes to the matching spot of the next word (textTargets
  // arrange), so it only moves a short way. The change sweeps across the word
  // from left to right, like a hand brushing the pelt into its new shape:
  // where a hair sits sets when it moves, with a little of its own on top.
  // The spread and the window sum to 1.0 so the last hairs still land exactly
  // when uMorph reaches 1.
  float across = clamp(0.5 * (ta.x + tb.x) / uSweep + 0.5, 0.0, 1.0);
  float stagger = across * 0.3 + hash12(uv * 511.0) * 0.15;
  // A straight ramp: uMorph is already eased, and easing it twice crammed
  // the whole flight into the last moments, which read as a yank.
  float m = clamp((uMorph - stagger) / 0.55, 0.0, 1.0);

  // A breeze carries the hairs over: while a hair is changing place it is
  // blown downwind (to the right and a little up), in gusts that vary across
  // the field, so the old word streams away and the new one gathers out of
  // the drift. Each hair catches the wind a little differently.
  float flight = sin(PI * m);
  float gust = 0.55 + 0.9 * (0.5 + 0.5 * snoise(vec3(gb.xy * 0.35, uFlowTime * 0.4)));
  float catchWind = mix(0.6, 1.4, hash12(uv * 97.0 + 3.1));
  vec3 wind = vec3(1.0, 0.32, 0.12) * (1.1 * gust * catchWind);
  vec3 goal = mix(ga, gb, m) + wind * flight;

  // Peaks at the midpoint of a transition and is zero while a phrase is held.
  float energy = sin(PI * clamp(uMorph, 0.0, 1.0));

  // Through a phrase change (uSnap, held by main.js for the flight and a
  // moment after) the spring firms up so every hair follows its arc instead
  // of trailing far behind and being yanked in at the end. It stays a little
  // under critical damping (about 0.55), so the letters land with a soft
  // rebound, like fur springing into place.
  float snap = uSnap;
  vec3 force = (goal - pos) * (uSpring * (1.0 + 2.5 * snap));

  vec3 swirl = curlNoise(pos * uNoiseScale + vec3(0.0, 0.0, uFlowTime * uFlow));
  force += swirl * (uTurbulence * (1.0 + 4.0 * energy));

  // Cursor: a radial shove plus a push along the pointer's travel direction,
  // so it leaves a directional wake rather than a symmetric hole.
  vec3 d = pos - uMouse;
  d.z *= 0.35;
  float falloff = exp(-dot(d, d) / (uRadius * uRadius)) * uMouseActive;
  float repel = uRepel * uRepelScale;
  force += normalize(d + 1e-5) * (repel * falloff);
  force += uMouseVel * (repel * uWake * falloff);

  // Screen-space fluid stirred by the pointer and the scroll. Sampled where the
  // particle currently sits on screen and applied in the camera's plane, so a
  // swirl drawn by the cursor curls the letters under it and then lets go.
  vec4 clip = uViewProj * vec4(pos, 1.0);
  vec2 fuv = clip.xy / max(clip.w, 1e-3) * 0.5 + 0.5;
  vec2 inside = step(vec2(0.0), fuv) * step(fuv, vec2(1.0));
  vec2 flow = texture2D(uFluid, fuv).xy * inside.x * inside.y;
  force.xy += flow * uFluidForce;

  // Framerate-independent damping.
  vel *= pow(uDamping, uDt * 60.0);
  vel += force * uDt;

  float speed = length(vel);
  if (speed > uMaxSpeed) {
    vel *= uMaxSpeed / speed;
    speed = uMaxSpeed;
  }

  gl_FragColor = vec4(vel, speed);
}
