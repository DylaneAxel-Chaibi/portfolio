import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import diskVert from './shaders/disk.vert.glsl?raw';
import diskFrag from './shaders/disk.frag.glsl?raw';
import { useAppStore } from '../state/useAppStore';

interface AccretionDiskProps {
  radius: number;
}

export function AccretionDisk({ radius }: AccretionDiskProps) {
  const speed = useAppStore((s) => s.speed);
  const eqMatRef = useRef<THREE.ShaderMaterial>(null);
  const haloMatRef = useRef<THREE.ShaderMaterial>(null);

  const innerR = radius * 1.18;
  const outerR = radius * 2.95;

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uInnerRadius: { value: innerR },
      uOuterRadius: { value: outerR },
    }),
    [innerR, outerR],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1) * speed;
    if (eqMatRef.current) eqMatRef.current.uniforms.uTime.value += dt;
    if (haloMatRef.current) haloMatRef.current.uniforms.uTime.value += dt * 0.85;
  });

  return (
    <group>
      {/* Equatorial Accretion Disk */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[innerR, outerR, 128, 4]} />
        <shaderMaterial
          ref={eqMatRef}
          vertexShader={diskVert}
          fragmentShader={diskFrag}
          uniforms={uniforms}
          transparent
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Relativistically Lensed Over/Under Disk Halo */}
      <mesh scale={[0.86, 0.86, 0.86]}>
        <ringGeometry args={[innerR, outerR * 0.92, 128, 4]} />
        <shaderMaterial
          ref={haloMatRef}
          vertexShader={diskVert}
          fragmentShader={diskFrag}
          uniforms={uniforms}
          transparent
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}