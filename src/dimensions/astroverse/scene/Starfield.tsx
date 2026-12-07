import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mulberry } from './proceduralTextures';

const TAU = Math.PI * 2;

export function Starfield() {
  const pointsRef = useRef<THREE.Points>(null);
  const dustRef = useRef<THREE.Points>(null);
  const isConstrained = useThree((state) => state.gl.getPixelRatio() <= 1.25);

  const { starGeo, dustGeo } = useMemo(() => {
    const N = isConstrained ? 5000 : 8500;
    const positions = new Float32Array(N * 3);
    const colors = new Float32Array(N * 3);
    const rand = mulberry(5);

    for (let i = 0; i < N; i++) {
      const R = 1100 + rand() * 1400;
      const th = rand() * TAU;
      const ph = Math.acos(2 * rand() - 1);

      positions[i * 3] = R * Math.sin(ph) * Math.cos(th);
      positions[i * 3 + 1] = R * Math.cos(ph);
      positions[i * 3 + 2] = R * Math.sin(ph) * Math.sin(th);

      const t = rand();
      const b = 0.52 + 0.48 * rand();
      if (t < 0.6) {
        colors.set([b, b, b], i * 3);
      } else if (t < 0.82) {
        colors.set([0.72 * b, 0.82 * b, b], i * 3);
      } else {
        colors.set([b, 0.82 * b, 0.62 * b], i * 3);
      }
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    sGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Near-field cosmic micro-dust for spatial velocity parallax
    const D = isConstrained ? 500 : 900;
    const dPos = new Float32Array(D * 3);
    for (let i = 0; i < D; i++) {
      dPos[i * 3] = (rand() - 0.5) * 620;
      dPos[i * 3 + 1] = (rand() - 0.5) * 260;
      dPos[i * 3 + 2] = (rand() - 0.5) * 420;
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));

    return { starGeo: sGeo, dustGeo: dGeo };
  }, [isConstrained]);

  useEffect(
    () => () => {
      starGeo.dispose();
      dustGeo.dispose();
    },
    [starGeo, dustGeo],
  );

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.002;
    }
    if (dustRef.current) {
      dustRef.current.rotation.y -= delta * 0.004;
    }
  });

  return (
    <>
      <points ref={pointsRef} geometry={starGeo} frustumCulled={false}>
        <pointsMaterial
          size={1.55}
          sizeAttenuation={false}
          vertexColors
          transparent
          opacity={0.92}
          depthWrite={false}
        />
      </points>

      <points ref={dustRef} geometry={dustGeo} frustumCulled={false}>
        <pointsMaterial
          size={1.1}
          sizeAttenuation
          color="#cbd5e1"
          transparent
          opacity={0.28}
          depthWrite={false}
        />
      </points>
    </>
  );
}