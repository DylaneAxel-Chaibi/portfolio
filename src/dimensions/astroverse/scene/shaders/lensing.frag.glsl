uniform float uTime;
varying vec3 vNormalView;
varying vec3 vViewPos;
varying vec2 vUv;

void main() {
  vec3 viewDir = normalize(vViewPos);
  float ndotv = abs(dot(normalize(vNormalView), viewDir));

  // Einstein ring & photon sphere bending intensity near silhouette edge
  float edge = 1.0 - ndotv;
  float photonRing = smoothstep(0.62, 0.92, edge) * (1.0 - smoothstep(0.92, 1.0, edge));
  float outerHalo = pow(max(0.0, edge), 3.2);

  // Subtle relativistic swirling shimmer around the lensed ring
  float angle = atan(vNormalView.y, vNormalView.x);
  float shimmer = 0.85 + 0.15 * sin(angle * 4.0 - uTime * 1.4 + edge * 10.0);

  vec3 hotCore = vec3(1.0, 0.91, 0.72);
  vec3 amberHalo = vec3(0.96, 0.62, 0.22);

  vec3 col = mix(amberHalo, hotCore, photonRing) * (photonRing * 1.9 + outerHalo * 0.75) * shimmer;
  float alpha = clamp(photonRing * 0.95 + outerHalo * 0.55, 0.0, 1.0);

  gl_FragColor = vec4(col, alpha);
}