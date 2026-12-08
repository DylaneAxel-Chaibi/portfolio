import { forwardRef, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const TAU = Math.PI * 2;

function createSolarPanelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create the solar panel texture.');

  context.fillStyle = '#0a1f38';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#123e67';
  context.fillRect(10, 10, 492, 364);

  for (let row = 0; row < 8; row++) {
    for (let column = 0; column < 10; column++) {
      context.fillStyle = (row + column) % 2 === 0 ? '#164d78' : '#1a5b88';
      context.fillRect(18 + column * 47, 18 + row * 44, 43, 40);
    }
  }

  context.strokeStyle = 'rgba(177, 220, 244, 0.62)';
  context.lineWidth = 2;
  for (let column = 0; column <= 10; column++) {
    const x = 14 + column * 48;
    context.beginPath();
    context.moveTo(x, 12);
    context.lineTo(x, 372);
    context.stroke();
  }
  for (let row = 0; row <= 8; row++) {
    const y = 14 + row * 45;
    context.beginPath();
    context.moveTo(12, y);
    context.lineTo(500, y);
    context.stroke();
  }

  context.strokeStyle = '#cbd5e1';
  context.lineWidth = 8;
  context.strokeRect(6, 6, 500, 372);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export interface EnduranceHandles {
  root: THREE.Group;
  pivot: THREE.Group;
  centrifuge: THREE.Group;
}

interface EnduranceProps {
  transitPulseRef: React.MutableRefObject<number>;
  travelDirRef: React.MutableRefObject<number>;
  cinematic?: boolean;
}

export const Endurance = forwardRef<THREE.Group, EnduranceProps>(
  ({ transitPulseRef, travelDirRef, cinematic = false }, ref) => {
    const pivotRef = useRef<THREE.Group>(null);
    const centrifugeRef = useRef<THREE.Group>(null);
    const plumesRef = useRef<THREE.Mesh[]>([]);
    const engineLightRef = useRef<THREE.PointLight>(null);
    const solarTexture = useMemo(
      () => (cinematic ? createSolarPanelTexture() : null),
      [cinematic],
    );
    const solarMaterial = useMemo(
      () =>
        solarTexture
          ? new THREE.MeshStandardMaterial({
              map: solarTexture,
              side: THREE.DoubleSide,
              metalness: 0.38,
              roughness: 0.42,
            })
          : null,
      [solarTexture],
    );

    useEffect(
      () => () => {
        solarTexture?.dispose();
        solarMaterial?.dispose();
      },
      [solarTexture, solarMaterial],
    );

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
                    {cinematic ? (
                      <cylinderGeometry args={[0.5, 0.58, 1.38, 20, 1]} />
                    ) : (
                      <boxGeometry args={[1.4, 1.0, 1.1]} />
                    )}
                    <meshStandardMaterial
                      color={cinematic ? '#aebdca' : '#e2e8f0'}
                      metalness={cinematic ? 0.72 : 0.68}
                      roughness={cinematic ? 0.34 : 0.3}
                    />
                  </mesh>
                  <mesh position={[0, cinematic ? 0.72 : 0.56, 0]}>
                    {cinematic ? (
                      <cylinderGeometry args={[0.39, 0.43, 0.12, 20]} />
                    ) : (
                      <boxGeometry args={[1.2, 0.2, 0.95]} />
                    )}
                    <meshStandardMaterial
                      color={cinematic ? '#dce6ed' : '#f8fafc'}
                      metalness={cinematic ? 0.62 : 0.35}
                      roughness={cinematic ? 0.3 : 0.38}
                    />
                  </mesh>
                  {cinematic && [-0.3, 0, 0.3].map((x) => (
                    <mesh key={x} position={[x, 0.1, 0.49]}>
                      <boxGeometry args={[0.18, 0.27, 0.025]} />
                      <meshStandardMaterial
                        color="#86d5ec"
                        emissive="#1e7493"
                        emissiveIntensity={0.6}
                        metalness={0.48}
                        roughness={0.16}
                      />
                    </mesh>
                  ))}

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

            {cinematic && solarMaterial && (
              <>
                <mesh>
                  <torusGeometry args={[4.2, 0.09, 12, 96]} />
                  <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.3} />
                </mesh>
                {[0, 1, 2, 3].map((array) => (
                  <group key={array} rotation={[0, 0, array * Math.PI / 2 + Math.PI / 4]}>
                    <mesh position={[0, 5.95, 0]}>
                      <cylinderGeometry args={[0.075, 0.09, 3.5, 10]} />
                      <meshStandardMaterial color="#9aa9b5" metalness={0.74} roughness={0.34} />
                    </mesh>
                    <mesh position={[0, 7.7, -0.02]}>
                      <boxGeometry args={[3.55, 2.35, 0.12]} />
                      <meshStandardMaterial color="#263b50" metalness={0.7} roughness={0.32} />
                    </mesh>
                    <mesh position={[0, 7.7, 0.06]}>
                      <planeGeometry args={[3.42, 2.22]} />
                      <primitive object={solarMaterial} attach="material" />
                    </mesh>
                  </group>
                ))}
              </>
            )}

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