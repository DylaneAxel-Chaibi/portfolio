import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CelestialBodyData } from '../data/bodies';
import { useAppStore } from '../state/useAppStore';

interface CooperStationProps {
  data: CelestialBodyData;
  onSelect: () => void;
}

export function CooperStation({ data, onSelect }: CooperStationProps) {
  const speed = useAppStore((s) => s.speed);
  const cylinderRef = useRef<THREE.Group>(null);
  const dockRingRef = useRef<THREE.Mesh>(null);
  const r = data.r;

  useFrame((_, delta) => {
    const ds = Math.min(delta, 0.1) * speed;
    if (cylinderRef.current) {
      cylinderRef.current.rotation.x += data.spin * ds;
    }
    if (dockRingRef.current) {
      dockRingRef.current.rotation.z -= data.spin * 1.4 * ds;
    }
  });

  return (
    <group rotation={[0, 0, data.tilt]}>
      <group ref={cylinderRef}>
        {/* Main O'Neill Cylinder Habitat Drum */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[r * 0.42, r * 0.42, r * 1.65, 32, 1, false]} />
          <meshStandardMaterial color="#dbe4f0" metalness={0.72} roughness={0.32} />
        </mesh>

        {/* Structural Rib Rings & Illuminated Habitat Window Bands */}
        {[-0.62, -0.31, 0, 0.31, 0.62].map((xOff) => (
          <group key={xOff} position={[xOff * r, 0, 0]}>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[r * 0.435, r * 0.025, 12, 36]} />
              <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.26} />
            </mesh>
            {Math.abs(xOff) < 0.5 && (
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[r * 0.427, r * 0.427, r * 0.09, 32, 1, true]} />
                <meshBasicMaterial color="#fef3c7" toneMapped={false} />
              </mesh>
            )}
          </group>
        ))}

        {/* Counter-Rotating Centrifuge Docking Ring */}
        <mesh ref={dockRingRef} position={[r * 0.35, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[r * 0.72, r * 0.045, 14, 42]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Docking Ring Structural Spokes */}
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            position={[r * 0.35, 0, 0]}
            rotation={[(i * Math.PI) / 2, 0, 0]}
          >
            <cylinderGeometry args={[r * 0.02, r * 0.02, r * 1.4, 8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.28} />
          </mesh>
        ))}

        {/* Solar Collector Wings */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[-r * 0.45, 0, side * r * 0.85]}>
            <boxGeometry args={[r * 0.55, r * 0.02, r * 0.95]} />
            <meshStandardMaterial
              color="#1d4ed8"
              metalness={0.6}
              roughness={0.22}
              emissive="#0f172a"
            />
          </mesh>
        ))}

        {/* Forward Docking Hub & Telemetry Beacon */}
        <mesh position={[r * 0.98, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[r * 0.16, r * 0.24, r * 0.45, 18]} />
          <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
        </mesh>

        <mesh position={[r * 1.24, 0, 0]}>
          <sphereGeometry args={[r * 0.065, 14, 14]} />
          <meshBasicMaterial color="#38bdf8" toneMapped={false} />
        </mesh>
      </group>

      {/* Raycast Hit Target */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = 'auto')}
      >
        <sphereGeometry args={[r * 1.4, 14, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}