import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mulberry } from './proceduralTextures';

const TAU = Math.PI * 2;

interface StarfieldProps {
  cinematic?: boolean;
  pulseRef?: React.MutableRefObject<number>;
}

function createNebulaTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create the nebula texture.');

  const clouds = [
    [142, 175, 188, 'rgba(77, 89, 205, 0.28)'],
    [350, 235, 174, 'rgba(42, 137, 190, 0.22)'],
    [230, 382, 150, 'rgba(150, 67, 176, 0.16)'],
  ] as const;
  for (const [x, y, radius, color] of clouds) {
    const glow = context.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(0.58, color.replace(/[\d.]+\)$/, '0.08)'));
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  context.strokeStyle = 'rgba(164, 196, 255, 0.12)';
  context.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const y = 110 + i * 27;
    context.beginPath();
    context.moveTo(20, y);
    context.bezierCurveTo(150, y - 58, 324, y + 74, 490, y - 20);
    context.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function Starfield({ cinematic = false, pulseRef }: StarfieldProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const dustRef = useRef<THREE.Points>(null);
  const isConstrained = useThree((state) => state.gl.getPixelRatio() <= 1.25);
  const nebulaMap = useMemo(
    () => (cinematic ? createNebulaTexture() : null),
    [cinematic],
  );
  const nebulaMaterials = useMemo(
    () =>
      nebulaMap
        ? ['#8194ff', '#67d5f3', '#d080ed'].map(
            (color) =>
              new THREE.SpriteMaterial({
                map: nebulaMap,
                color,
                transparent: true,
                opacity: 0.2,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                toneMapped: false,
              }),
          )
        : [],
    [nebulaMap],
  );

  const { starGeo, dustGeo } = useMemo(() => {
    const N = isConstrained ? 5000 : 8500;
    const positions = new Float32Array(N * 3);
    const colors = new Float32Array(N * 3);
    const rand = mulberry(5);

    for (let i = 0; i < N; i++) {
      const R = cinematic ? 260 + rand() * 180 : 1100 + rand() * 1400;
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
  }, [cinematic, isConstrained]);

  useEffect(
    () => () => {
      starGeo.dispose();
      dustGeo.dispose();
    },
    [starGeo, dustGeo],
  );

  useEffect(
    () => () => {
      nebulaMap?.dispose();
      nebulaMaterials.forEach((material) => material.dispose());
    },
    [nebulaMap, nebulaMaterials],
  );

  useFrame((_, delta) => {
    const pulse = pulseRef?.current ?? 0;
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * (0.002 + pulse * 0.014);
    }
    if (dustRef.current) {
      dustRef.current.rotation.y -= delta * (0.004 + pulse * 0.035);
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

      {cinematic &&
        nebulaMaterials.map((material, index) => {
          const positions: [number, number, number][] = [
            [-220, 140, -340],
            [260, -100, -380],
            [-110, -230, -330],
          ];
          const sizes = [240, 205, 190];
          return (
            <sprite
              key={index}
              position={positions[index]}
              scale={[sizes[index], sizes[index], 1]}
              material={material}
              frustumCulled={false}
            />
          );
        })}
    </>
  );
}