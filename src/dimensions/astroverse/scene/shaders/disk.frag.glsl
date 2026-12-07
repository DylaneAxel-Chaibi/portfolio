uniform float uTime;
uniform float uInnerRadius;
uniform float uOuterRadius;
varying vec2 vUv;
varying vec3 vLocalPos;
varying vec3 vWorldPos;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

void main() {
  float dist = length(vLocalPos.xy);
  float t = clamp((dist - uInnerRadius) / (uOuterRadius - uInnerRadius), 0.0, 1.0);

  // Keplerian differential angular velocity (inner gas orbits faster)
  float angle = atan(vLocalPos.y, vLocalPos.x);
  float keplerSpeed = uTime * (1.8 / (0.35 + t));
  float spiral = angle + keplerSpeed + t * 5.5;

  float rings = 0.55 + 0.45 * sin(t * 48.0 + fbm(vec2(spiral * 2.0, t * 10.0)) * 4.5);
  float turbulence = fbm(vec2(cos(spiral) * 3.0 + t * 6.0, sin(spiral) * 3.0 - uTime * 0.4));

  // Relativistic Doppler beaming: approaching side (-X in local frame) shifts brighter & blue-white
  vec3 toCam = normalize(cameraPosition - vWorldPos);
  vec3 tangent = normalize(vec3(-vLocalPos.y, 0.0, vLocalPos.x));
  float doppler = clamp(dot(tangent, toCam), -1.0, 1.0);
  float beamFactor = 1.0 + doppler * 0.45;

  // Temperature gradient from inner white-gold plasma to outer deep amber
  vec3 innerPlasma = vec3(1.0, 0.96, 0.88);
  vec3 midGold = vec3(0.98, 0.72, 0.34);
  vec3 outerEmber = vec3(0.82, 0.34, 0.08);
  vec3 dopplerBlue = vec3(0.82, 0.92, 1.0);

  vec3 baseCol = mix(innerPlasma, midGold, smoothstep(0.0, 0.45, t));
  baseCol = mix(baseCol, outerEmber, smoothstep(0.45, 1.0, t));
  baseCol = mix(baseCol, dopplerBlue, max(0.0, doppler) * 0.35 * (1.0 - t));

  float radialFade = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.65, 1.0, t));
  float intensity = (0.55 + 0.45 * rings) * (0.65 + 0.55 * turbulence) * beamFactor;

  float alpha = clamp(radialFade * intensity * 1.15, 0.0, 1.0);
  gl_FragColor = vec4(baseCol * intensity * 1.35, alpha);
}