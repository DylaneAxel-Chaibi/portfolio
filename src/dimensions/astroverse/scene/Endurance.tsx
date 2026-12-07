import { forwardRef, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const TAU = Math.PI * 2;

export interface EnduranceHandles {
  root: THREE.Group;
  pivot: THREE.Group;
  centrifuge: THREE.Group;
}

interface EnduranceProps {
  transitPulseRef: React.MutableRefObject<number>;
  travelDirRef: React.MutableRefObject<number>;
}

export const Endurance = forwardRef<THREE.Group, EnduranceProps>(
  ({ transitPulseRef, travelDirRef }, ref) => {
    const pivotRef = useRef<THREE.Group>(null);
    const centrifugeRef = useRef<THREE.Group>(null);
    const plumesRef = useRef<THREE.Mesh[]>([]);
    const engineLightRef = useRef<THREE.PointLight>(null);

    const modules = useMemo(() => {
      const count = 12;
      const radius = 4.2;
      return Array.from({ length: count }, (_, i) => {
        const ang = (i / count) * TAU;
        const nextAng = ((i + 1) / count) * TAU;
        const mid = (ang + nextAng) / 2;
        return {
          i,
          ang,
          mid,
          radius,
          hasThruster: i % 3 === 0,
        };
      });
    }, []);

    useFrame((state, delta) => {
      const t = state.clock.elapsedTime;
      const pulse = transitPulseRef.current;
      const dir = travelDirRef.current;

      if (centrifugeRef.current) {
        centrifugeRef.current.rotation.z -= delta * (0.85 + pulse * 4.2);
      }

      if (pivotRef.current) {
        pivotRef.current.rotation.set(
          0.26 + Math.sin(t * 1.3) * 0.05 - pulse * 0.18,
          -0.38 + Math.cos(t * 0.9) * 0.06 - pulse * 0.35 * dir,
          0.16 + Math.sin(t * 1.4) * 0.04 - pulse * 0.28 * dir,
        );
      }

      const thrustScale = 0.75 + Math.sin(t * 18) * 0.15 + pulse * 1.8;
      plumesRef.current.forEach((plume) => {
        if (!plume) return;
        plume.scale.set(1, thrustScale, 1);
        const mat = plume.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.min(0.95, Math.max(0.45, 0.45 + pulse * 0.5));
      });

      if (engineLightRef.current) {
        engineLightRef.current.intensity =
          0.9 + Math.sin(t * 14) * 0.2 + pulse * 2.5;
      }
    });

    return (
      <group ref={ref}>
        <group ref={pivotRef}>
          <group ref={centrifugeRef}>
            {modules.map((m, idx) => (
              <group key={m.i}>
                {/* Ring Habitat / Command Module */}
                <group
                  position={[
                    Math.cos(m.ang) * m.radius,
                    Math.sin(m.ang) * m.radius,
                    0,
                  ]}
                  rotation={[0, 0, m.ang + Math.PI / 2]}
                >
                  <mesh>
                    <boxGeometry args={[1.4, 1.0, 1.1]} />
                    <meshStandardMaterial
                      color="#e2e8f0"
                      metalness={0.68}
                      roughness={0.3}
                    />
                  </mesh>
                  <mesh position={[0, 0.56, 0]}>
                    <boxGeometry args={[1.2, 0.2, 0.95]} />
                    <meshStandardMaterial
                      color="#f8fafc"
                      metalness={0.35}
                      roughness={0.38}
                    />
                  </mesh>

                  {m.hasThruster && (
                    <mesh
                      ref={(el) => {
                        if (el) plumesRef.current[idx] = el;
                      }}
                      rotation={[Math.PI / 2, 0, 0]}
                      position={[0, 0.15, 0.95]}
                    >
                      <coneGeometry args={[0.18, 0.9, 10]} />
                      <meshBasicMaterial
                        color="#38bdf8"
                        transparent
                        opacity={0.85}
                        toneMapped={false}
                      />
                    </mesh>
                  )}
                </group>

                {/* Inter-Module Docking Joint */}
                <mesh
                  position={[
                    Math.cos(m.mid) * (m.radius - 0.06),
                    Math.sin(m.mid) * (m.radius - 0.06),
                    0,
                  ]}
                  rotation={[0, 0, m.mid]}
                >
                  <cylinderGeometry args={[0.22, 0.22, 1.05, 12]} />
                  <meshStandardMaterial
                    color="#334155"
                    metalness={0.78}
                    roughness={0.28}
                  />
                </mesh>
              </group>
            ))}

            {/* Central Docking Spoke */}
            <group rotation={[0, 0, Math.PI * 0.62]}>
              {[0, 1, 2, 3].map((s) => (
                <mesh key={s} position={[0, 0.9 + s * 0.82, 0]}>
                  <cylinderGeometry args={[0.26, 0.26, 0.85, 14]} />
                  <meshStandardMaterial
                    color={s % 2 === 0 ? '#e2e8f0' : '#334155'}
                    metalness={0.7}
                    roughness={0.3}
                  />
                </mesh>
              ))}
              <mesh>
                <cylinderGeometry args={[0.4, 0.4, 1.3, 16]} />
                <meshStandardMaterial
                  color="#e2e8f0"
                  metalness={0.65}
                  roughness={0.32}
                />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.3, 0.3, 1.9, 14]} />
                <meshStandardMaterial
                  color="#f8fafc"
                  metalness={0.35}
                  roughness={0.4}
                />
              </mesh>
            </group>
          </group>

          {/* Main Ion Drive Plume */}
          <mesh
            ref={(el) => {
              if (el) plumesRef.current[99] = el;
            }}
            rotation={[Math.PI / 2, 0, 0]}
            position={[0, 0, 1.4]}
          >
            <coneGeometry args={[0.42, 2.2, 14]} />
            <meshBasicMaterial
              color="#38bdf8"
              transparent
              opacity={0.85}
              toneMapped={false}
            />
          </mesh>

          <pointLight
            ref={engineLightRef}
            color="#38bdf8"
            intensity={1.1}
            distance={14}
            position={[0, 0, 1.2]}
          />
          {/* Planetary Albedo Bounce Light onto Hull */}
<pointLight
  color="#93c5fd"
  intensity={0.65}
  distance={18}
  position={[0, -2.5, -3.5]}
/>

        </group>
      </group>
    );
  },
);