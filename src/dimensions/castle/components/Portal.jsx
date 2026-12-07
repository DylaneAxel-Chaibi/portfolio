import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

const FALLBACK_HUE = 0.09 // warm amber, used when the room is grey (matches the wooden signs)
const HOVER_ROTATION_SPEED = 3
const ROTATION_SPEED_RESPONSE = 7

const clamp = THREE.MathUtils.clamp

// ---------------------------------------------------------------------------
// Palette: derived from the room's own materials and textures
// ---------------------------------------------------------------------------
export function roomPalette(scene) {
  const acc = new THREE.Color(0, 0, 0)
  const tmp = new THREE.Color()
  const cache = new Map()
  let weight = 0

  const textureColor = (tex) => {
    if (cache.has(tex)) return cache.get(tex)
    let c = null
    try {
      const img = tex.image ?? tex.source?.data
      if (img) {
        const cv = document.createElement('canvas')
        cv.width = 8
        cv.height = 8
        const ctx = cv.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(img, 0, 0, 8, 8)
        const d = ctx.getImageData(0, 0, 8, 8).data
        let r = 0
        let g = 0
        let b = 0
        const n = d.length / 4
        for (let i = 0; i < d.length; i += 4) {
          r += d[i]
          g += d[i + 1]
          b += d[i + 2]
        }
        c = new THREE.Color().setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace)
      }
    } catch {
      c = null
    }
    cache.set(tex, c)
    return c
  }

  scene.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return
    const tris = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3
    ;[].concat(o.material).forEach((m) => {
      if (!m) return
      tmp.set(1, 1, 1)
      if (m.color) tmp.copy(m.color)
      if (m.map) {
        const tc = textureColor(m.map)
        if (tc) tmp.multiply(tc)
      }
      acc.r += tmp.r * tris
      acc.g += tmp.g * tris
      acc.b += tmp.b * tris
      weight += tris
    })
  })

  if (weight > 0) acc.multiplyScalar(1 / weight)
  else acc.set('#7a6a58')

  const hsl = { h: 0, s: 0, l: 0 }
  acc.getHSL(hsl, THREE.SRGBColorSpace)
  let { h, s, l } = hsl
  if (s < 0.08) {
    h = FALLBACK_HUE
    s = 0.35
  }

  const mk = (hh, ss, ll) =>
    new THREE.Color().setHSL(hh, clamp(ss, 0, 1), clamp(ll, 0, 1), THREE.SRGBColorSpace)

  const palette = {
    deep: mk(h, Math.max(s, 0.4), clamp(l * 0.22, 0.03, 0.1)),
    base: mk(h, clamp(s * 1.3, 0.4, 0.85), clamp(l * 0.9, 0.25, 0.5)),
    accent: mk(h, clamp(s * 1.4, 0.55, 1), clamp(l * 1.5, 0.58, 0.78)),
  }

  console.info('[Portals] palette from room:', {
    deep: `#${palette.deep.getHexString(THREE.SRGBColorSpace)}`,
    base: `#${palette.base.getHexString(THREE.SRGBColorSpace)}`,
    accent: `#${palette.accent.getHexString(THREE.SRGBColorSpace)}`,
  })
  return palette
}

// ---------------------------------------------------------------------------
// Shared glow texture (floor light pool)
// ---------------------------------------------------------------------------
let glowTex = null
function getGlowTexture() {
  if (glowTex) return glowTex
  const S = 128
  const cv = document.createElement('canvas')
  cv.width = S
  cv.height = S
  const ctx = cv.getContext('2d')
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.45, 'rgba(255,255,255,0.35)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, S, S)
  glowTex = new THREE.CanvasTexture(cv)
  return glowTex
}

// ---------------------------------------------------------------------------
// Swirling portal shader (soft feathered edges, no frame)
// ---------------------------------------------------------------------------
const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uAspect; // width / height
  uniform float uCy;     // arch arc-center height, in half-width units
  uniform float uHn;     // total height, in half-width units
  uniform vec3 uDeep;
  uniform vec3 uBase;
  uniform vec3 uAccent;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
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
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv * 2.0 - 1.0;
    uv.x *= uAspect;
    vec2 p = uv - vec2(0.0, 0.15);
    float r = length(p);
    float ang = atan(p.y, p.x);

    // Spiral flow toward the center
    float swirl = ang + 1.2 / (r + 0.25) + uTime * 0.6;
    vec2 q = vec2(cos(swirl), sin(swirl)) * r * 1.6;
    float n1 = fbm(q * 2.0 + uTime * 0.15);
    float n2 = fbm(q * 3.5 - uTime * 0.25 + 4.0);
    float flow = smoothstep(0.25, 0.9, n1 * 0.6 + n2 * 0.55);

    // Room-colored depth: deep tone in the gaps, base tone in the arms, accent on the crests
    vec3 col = mix(uDeep, uBase, flow);
    float depth = smoothstep(0.0, 1.1, r);
    col = mix(col, uAccent, pow(flow, 2.5) * (0.4 + depth * 0.7));
    col += uAccent * exp(-r * 3.0) * 0.45;

    // Distance to the arch boundary (0 at the edge, 1 at the middle), in half-width units
    float px = vUv.x * 2.0 - 1.0;
    float py = vUv.y * uHn;
    float dEdge = py <= uCy ? 1.0 - abs(px) : 1.0 - length(vec2(px, py - uCy));

    col += uAccent * smoothstep(0.35, 0.0, dEdge) * 0.5; // soft rim light
    float feather = smoothstep(0.0, 0.22, dEdge);        // edges fade into the wall

    // Fade where the portal meets the floor
    float bottom = smoothstep(0.0, 0.08, vUv.y);
    float alpha = (0.8 + flow * 0.2) * mix(0.55, 1.0, bottom) * feather;

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// Arch-shaped surface: straight sides with a semicircular top
function buildGeometry(width, height) {
  const hw = width / 2
  const cy = height - hw // height of the arch's arc center

  const shape = new THREE.Shape()
  shape.moveTo(-hw, 0)
  shape.lineTo(hw, 0)
  shape.lineTo(hw, cy)
  shape.absarc(0, cy, hw, 0, Math.PI, false)
  shape.lineTo(-hw, 0)

  const surface = new THREE.ShapeGeometry(shape, 48)
  const pos = surface.attributes.position
  const uv = surface.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + hw) / (2 * hw), pos.getY(i) / height)
  }
  uv.needsUpdate = true

  return { surface, aspect: width / height, cy: cy / hw, hn: height / hw }
}

export default function Portal({ position, lookAt, width, height, palette, phase = 0, onEnter }) {
  const group = useRef()
  const light = useRef()
  const hovered = useRef(false)
  const rotationSpeed = useRef(1)
  const extraRotationTime = useRef(0)

  const w = Math.min(width, (height - 0.5) * 2) // keep the arch tall enough

  const built = useMemo(() => {
    const { surface, aspect, cy, hn } = buildGeometry(w, height)

    const surfMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAspect: { value: aspect },
        uCy: { value: cy },
        uHn: { value: hn },
        uDeep: { value: palette.deep },
        uBase: { value: palette.base },
        uAccent: { value: palette.accent },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })

    const glowMat = new THREE.MeshBasicMaterial({
      map: getGlowTexture(),
      color: palette.accent,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })

    return { surface, surfMat, glowMat }
  }, [w, height, palette])

  useEffect(
    () => () => {
      built.surface.dispose()
      built.surfMat.dispose()
      built.glowMat.dispose()
    },
    [built],
  )

  // Face the room center (stays upright)
  useLayoutEffect(() => {
    group.current.lookAt(lookAt[0], position[1], lookAt[2])
  }, [lookAt, position])

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const targetSpeed = hovered.current ? HOVER_ROTATION_SPEED : 1
    rotationSpeed.current = THREE.MathUtils.damp(
      rotationSpeed.current,
      targetSpeed,
      ROTATION_SPEED_RESPONSE,
      dt,
    )
    extraRotationTime.current += dt * (rotationSpeed.current - 1)

    const t = clock.elapsedTime + extraRotationTime.current
    built.surfMat.uniforms.uTime.value = t + phase * 3
    built.glowMat.opacity = 0.45 + Math.sin(t * 1.6 + phase) * 0.08
    if (light.current) {
      light.current.intensity = 18 + Math.sin(t * 1.7 + phase) * 4 + Math.sin(t * 5.3 + phase * 2) * 1.2
    }
  })

  return (
    <group ref={group} position={position}>
      <mesh
        geometry={built.surface}
        material={built.surfMat}
        renderOrder={2}
        onClick={
          onEnter
            ? (event) => {
                event.stopPropagation()
                onEnter()
              }
            : undefined
        }
        onPointerEnter={() => {
          hovered.current = true
          if (onEnter) {
            document.body.style.cursor = 'pointer'
          }
        }}
        onPointerLeave={() => {
          hovered.current = false
          if (onEnter) {
            document.body.style.cursor = 'auto'
          }
        }}
      />

      {/* Soft glow on the floor in front of the portal */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, w * 0.55]} material={built.glowMat} renderOrder={1}>
        <planeGeometry args={[w * 1.7, w * 1.1]} />
      </mesh>

      {/* Colored light cast onto the floor and walls */}
      <pointLight
        ref={light}
        position={[0, height * 0.5, 0.9]}
        color={palette.accent}
        intensity={18}
        distance={14}
        decay={2}
      />
    </group>
  )
}