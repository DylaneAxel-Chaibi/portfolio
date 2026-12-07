import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CelestialBodyData } from '../data/bodies';
import { getPlanetTextures } from './proceduralTextures';
import { useAppStore } from '../state/useAppStore';

interface PlanetProps {
  data: CelestialBodyData;
  onSelect: () => void;
}

const atmoVertexShader = /* glsl */ `
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vNormalView;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const atmoFragmentShader = /* glsl */ `
  uniform vec3 uCol;
  uniform vec3 uSunPos;
  varying vec3 vNormalWorld;
  varying vec3 vWorldPos;
  varying vec3 vNormalView;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 sunDir = normalize(uSunPos - vWorldPos);

    // BackSide sphere: normal points outward, viewDir points toward camera.
    // Grazing angle near limb has dot(vNormalWorld, viewDir) approaching 0.
    float viewDot = dot(normalize(vNormalWorld), viewDir);
    float rim = clamp(1.0 + viewDot, 0.0, 1.0);

    // Sharp thin atmospheric horizon + soft outer exosphere falloff
    float innerHaze = smoothstep(0.18, 0.72, rim) * (1.0 - smoothstep(0.72, 0.98, rim));
    float outerGlow = pow(rim, 3.6) * (1.0 - smoothstep(0.78, 1.0, rim));

    // Directional solar illumination (Gargantua accretion disk at origin)
    float sunFacing = dot(normalize(vNormalWorld), sunDir);
    float dayFactor = smoothstep(-0.38, 0.55, sunFacing);

    // Forward Mie scattering warm/bright halo when looking toward the light source
    float forwardScatter = pow(max(dot(-viewDir, sunDir), 0.0), 4.0);
    vec3 scatterTint = mix(uCol, vec3(1.0, 0.88, 0.72), forwardScatter * 0.45);

    float intensity = (innerHaze * 1.45 + outerGlow * 0.95) * (0.14 + 0.86 * dayFactor);
    vec3 finalCol = scatterTint * intensity;
    float alpha = clamp(intensity, 0.0, 0.95);

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

export function Planet({ data, onSelect }: PlanetProps) {
  const speed = useAppStore((s) => s.speed);
  const surfaceRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);

  const textures = useMemo(() => getPlanetTextures(data.id), [data.id]);

  const atmoShader = useMemo(() => {
    if (!data.atmoCol) return null;
    return new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uCol: {
          value: new THREE.Vector3(data.atmoCol[0], data.atmoCol[1], data.atmoCol[2]),
        },
        uSunPos: {
          value: new THREE.Vector3(0, 0, 0),
        },
      },
      vertexShader: atmoVertexShader,
      fragmentShader: atmoFragmentShader,
    });
  }, [data.atmoCol]);

  // Inner surface Fresnel rim haze (FrontSide) so the planet's day-side horizon blends naturally
  const surfaceHazeShader = useMemo(() => {
    if (!data.atmoCol) return null;
    return new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uCol: {
          value: new THREE.Vector3(data.atmoCol[0], data.atmoCol[1], data.atmoCol[2]),
        },
        uSunPos: {
          value: new THREE.Vector3(0, 0, 0),
        },
      },
      vertexShader: atmoVertexShader,
      fragmentShader: /* glsl */ `
        uniform vec3 uCol;
        uniform vec3 uSunPos;
        varying vec3 vNormalWorld;
        varying vec3 vWorldPos;

        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          vec3 sunDir = normalize(uSunPos - vWorldPos);
          float fresnel = pow(1.0 - max(dot(normalize(vNormalWorld), viewDir), 0.0), 4.2);
          float daySide = smoothstep(-0.25, 0.5, dot(normalize(vNormalWorld), sunDir));
          float alpha = fresnel * daySide * 0.58;
          gl_FragColor = vec4(uCol * 1.15, alpha);
        }
      `,
    });
  }, [data.atmoCol]);

  const starGlowTex = useMemo(() => {
    if (!data.star) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(220,240,255,1)');
    g.addColorStop(0.28, 'rgba(130,190,255,0.55)');
    g.addColorStop(0.62, 'rgba(70,130,240,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }, [data.star]);

  useFrame((_, delta) => {
    const ds = Math.min(delta, 0.1) * speed;
    if (surfaceRef.current) surfaceRef.current.rotation.y += data.spin * ds;
    if (cloudsRef.current) cloudsRef.current.rotation.y += data.spin * 1.32 * ds;
  });

  return (
    <group>
      <group rotation={[0, 0, data.tilt]}>
        <mesh ref={surfaceRef}>
          <sphereGeometry args={[data.r, 72, 56]} />
          {data.star ? (
            <meshBasicMaterial map={textures.map} toneMapped={false} />
          ) : (
            <meshStandardMaterial
              map={textures.map}
              bumpMap={textures.bumpMap}
              bumpScale={data.id === 'edmunds' ? 0.16 : 0.1}
              roughnessMap={textures.roughnessMap}
              roughness={data.id === 'miller' ? 0.35 : 0.82}
              metalness={data.id === 'miller' ? 0.18 : 0.04}
            />
          )}
        </mesh>

        {textures.cloudMap && (
          <mesh ref={cloudsRef}>
            <sphereGeometry args={[data.r * 1.016, 72, 56]} />
            <meshStandardMaterial
              map={textures.cloudMap}
              transparent
              depthWrite={false}
              roughness={0.95}
              opacity={0.92}
            />
          </mesh>
        )}

        {/* Inner Atmospheric Fresnel Scattering Layer */}
        {surfaceHazeShader && (
          <mesh material={surfaceHazeShader}>
            <sphereGeometry args={[data.r * 1.022, 64, 48]} />
          </mesh>
        )}
      </group>

      {/* Outer Rayleigh Limb Scattering Shell */}
      {atmoShader && (
        <mesh material={atmoShader}>
          <sphereGeometry args={[data.r * 1.11, 64, 48]} />
        </mesh>
      )}

      {data.star && starGlowTex && (
        <>
          <sprite scale={[32, 32, 1]}>
            <spriteMaterial
              map={starGlowTex}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              transparent
              opacity={0.95}
            />
          </sprite>
          <sprite scale={[68, 68, 1]}>
            <spriteMaterial
              map={starGlowTex}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              transparent
              opacity={0.36}
            />
          </sprite>
        </>
      )}

      {/* Raycast Hit Target */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = 'auto')}
      >
        <sphereGeometry args={[Math.max(data.r * 1.35, 3.2), 14, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}