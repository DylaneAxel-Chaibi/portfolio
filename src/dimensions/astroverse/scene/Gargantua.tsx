import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CelestialBodyData } from '../data/bodies';
import { AccretionDisk } from './AccretionDisk';
import lensingVert from './shaders/lensing.vert.glsl?raw';
import lensingFrag from './shaders/lensing.frag.glsl?raw';
import { useAppStore } from '../state/useAppStore';

interface GargantuaProps {
  data: CelestialBodyData;
  onSelect: () => void;
}

export function Gargantua({ data, onSelect }: GargantuaProps) {
  const speed = useAppStore((s) => s.speed);
  const lensMatRef = useRef<THREE.ShaderMaterial>(null);

  const lensUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    [],
  );

  const glowTexture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,232,185,0.95)');
    g.addColorStop(0.28, 'rgba(245,166,66,0.46)');
    g.addColorStop(0.62, 'rgba(210,105,28,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }, []);

  useFrame((_, delta) => {
    if (lensMatRef.current) {
      lensMatRef.current.uniforms.uTime.value += Math.min(delta, 0.1) * speed;
    }
  });

  return (
    <group>
      <group rotation={[0, 0, data.tilt]}>
        {/* Event Horizon Shadow Sphere */}
        <mesh>
          <sphereGeometry args={[data.r, 64, 64]} />
          <meshBasicMaterial color="#010103" />
        </mesh>

        {/* Gravitational Lensing Photon Shell */}
        <mesh>
          <sphereGeometry args={[data.r * 1.14, 64, 64]} />
          <shaderMaterial
            ref={lensMatRef}
            vertexShader={lensingVert}
            fragmentShader={lensingFrag}
            uniforms={lensUniforms}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Relativistic Doppler Accretion Disk */}
        <AccretionDisk radius={data.r} />
      </group>

      {/* Atmospheric Corona Sprites */}
      <sprite scale={[84, 84, 1]}>
        <spriteMaterial
          map={glowTexture}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={0.68}
        />
      </sprite>
      <sprite scale={[165, 165, 1]}>
        <spriteMaterial
          map={glowTexture}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={0.24}
        />
      </sprite>

      {/* Invisible Raycast Hit Target */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = 'auto')}
      >
        <sphereGeometry args={[data.r * 1.45, 16, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}