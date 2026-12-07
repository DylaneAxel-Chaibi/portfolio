import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Endurance } from './Endurance';
import { Starfield } from './Starfield';
import { useLaunchStore } from '../state/useLaunchStore';
import { soundEngine } from '../audio/soundEngine';

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function createEarthTextures() {
  const w = 512;
  const h = 256;

  const albedo = document.createElement('canvas');
  albedo.width = w;
  albedo.height = h;
  const ctx = albedo.getContext('2d')!;

  // Deep ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0, '#0b2545');
  oceanGrad.addColorStop(0.5, '#134074');
  oceanGrad.addColorStop(1, '#0b2545');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  // Stylized continents & polar caps
  ctx.fillStyle = '#2d5a3c';
  const landmasses = [
    [110, 75, 48, 32],
    [135, 135, 34, 48],
    [255, 68, 56, 36],
    [275, 118, 42, 52],
    [355, 72, 74, 42],
    [405, 155, 36, 26],
  ];
  landmasses.forEach(([x, y, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Polar ice caps
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, w, 16);
  ctx.fillRect(0, h - 18, w, 18);

  // Cloud layer
  const clouds = document.createElement('canvas');
  clouds.width = w;
  clouds.height = h;
  const cCtx = clouds.getContext('2d')!;
  cCtx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let i = 0; i < 65; i++) {
    const cx = (i * 73) % w;
    const cy = 24 + ((i * 41) % (h - 48));
    cCtx.beginPath();
    cCtx.ellipse(cx, cy, 28 + (i % 20), 6 + (i % 7), 0.1, 0, Math.PI * 2);
    cCtx.fill();
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;

  const cloudMap = new THREE.CanvasTexture(clouds);
  cloudMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.wrapS = THREE.RepeatWrapping;

  return { map, cloudMap };
}

interface EarthLaunchSceneProps {
  autoLaunch?: boolean;
  onArrive?: () => void;
}

export function EarthLaunchScene({ autoLaunch = false, onArrive }: EarthLaunchSceneProps) {
  const { camera } = useThree();

  const phase = useLaunchStore((s) => s.phase);
  const triggerLaunch = useLaunchStore((s) => s.triggerLaunch);
  const setProgress = useLaunchStore((s) => s.setProgress);
  const completeLaunch = useLaunchStore((s) => s.completeLaunch);

  const earthRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const shipRef = useRef<THREE.Group>(null);
  const transitPulseRef = useRef(0);
  const travelDirRef = useRef(1);
  const elapsedRef = useRef(0);
  const navigatedRef = useRef(false);

  const { map, cloudMap } = useMemo(() => createEarthTextures(), []);

  // Listen for custom DOM launch events from anywhere in the app
  useEffect(() => {
    const onLaunchEvent = () => {
      soundEngine.unlock();
      triggerLaunch();
    };
    window.addEventListener('astroverse:launch', onLaunchEvent);
    return () => window.removeEventListener('astroverse:launch', onLaunchEvent);
  }, [triggerLaunch]);

  useEffect(() => {
    if (autoLaunch) {
      triggerLaunch();
    }
  }, [autoLaunch, triggerLaunch]);

  // Play warp audio when launch begins
  useEffect(() => {
    if (phase === 'launching') {
      elapsedRef.current = 0;
      navigatedRef.current = false;
      soundEngine.playWarp(3.6);
    }
  }, [phase]);

  const atmoMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexShader: `
          varying vec3 vNormalWorld;
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vNormalWorld = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          varying vec3 vNormalWorld;
          varying vec3 vWorldPos;
          void main() {
            vec3 viewDir = normalize(cameraPosition - vWorldPos);
            vec3 sunDir = normalize(vec3(1.0, 0.45, 0.6));
            float rim = clamp(1.0 + dot(normalize(vNormalWorld), viewDir), 0.0, 1.0);
            float halo = pow(rim, 3.2) * (1.0 - smoothstep(0.75, 1.0, rim));
            float sun = smoothstep(-0.3, 0.6, dot(normalize(vNormalWorld), sunDir));
            vec3 col = vec3(0.28, 0.64, 1.0) * halo * (0.2 + 0.8 * sun) * 1.65;
            gl_FragColor = vec4(col, clamp(halo * 0.9, 0.0, 1.0));
          }
        `,
      }),
    [],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    const perspCam = camera as THREE.PerspectiveCamera;

    if (earthRef.current) earthRef.current.rotation.y += dt * 0.035;
    if (cloudsRef.current) cloudsRef.current.rotation.y += dt * 0.05;

    const ship = shipRef.current;
    if (!ship) return;

    if (phase === 'idle') {
      // Hovering in Low Earth Orbit above Earth's sunlit limb
      transitPulseRef.current = 0;
      ship.scale.setScalar(0.32);
      ship.position.set(
        4.2 + Math.cos(t * 0.8) * 0.15,
        2.6 + Math.sin(t * 1.2) * 0.18,
        10.5,
      );
      ship.lookAt(14, 6, -15);

      perspCam.fov = THREE.MathUtils.lerp(perspCam.fov, 45, dt * 4);
      perspCam.updateProjectionMatrix();
      perspCam.position.set(1.5, 3.8, 19.5);
      perspCam.lookAt(1.8, 1.2, 0);
      return;
    }

    if (phase === 'launching') {
      const totalDuration = 3.6;
      elapsedRef.current += dt;
      const rawP = clamp(elapsedRef.current / totalDuration, 0, 1);
      const eased = easeInOutCubic(rawP);
      setProgress(rawP);

      // Ramp thruster pulse & relativistic camera FOV stretch
      transitPulseRef.current = Math.sin(rawP * Math.PI) * 1.4;
      perspCam.fov = 45 + Math.pow(rawP, 2.2) * 38;
      perspCam.updateProjectionMatrix();

      // Subtle engine vibration during initial burn
      const shake = (1 - rawP) * 0.055;
      const shakeX = Math.sin(t * 58) * shake;
      const shakeY = Math.cos(t * 64) * shake;

      // Ship accelerates upward and deep into space away from Earth
      ship.position.set(
        4.2 + eased * 18 + shakeX,
        2.6 + eased * 14 + shakeY,
        10.5 - Math.pow(rawP, 2.4) * 95,
      );
      ship.scale.setScalar(Math.max(0.06, 0.32 * (1 - rawP * 0.55)));
      ship.lookAt(ship.position.x + 6, ship.position.y + 4, ship.position.z - 30);

      // Camera tracks the ascent before diving into the wormhole jump
      perspCam.position.set(
        1.5 + eased * 12 + shakeX * 0.5,
        3.8 + eased * 10 + shakeY * 0.5,
        19.5 - Math.pow(rawP, 2.3) * 72,
      );
      perspCam.lookAt(ship.position);

      // Smoothly transition to /astroverse at 92% so arrival matches Cooper Station docking
      if (rawP >= 0.92 && !navigatedRef.current) {
        navigatedRef.current = true;
        perspCam.fov = 45;
        perspCam.updateProjectionMatrix();
        completeLaunch();
        onArrive?.();
      }
    }
  });

  return (
    <>
      <color attach="background" args={['#02030a']} />
      <ambientLight color="#64748b" intensity={0.45} />
      <directionalLight color="#fff3db" intensity={2.2} position={[25, 12, 16]} />

      <Starfield />

      {/* Earth positioned in lower-left foreground */}
      <group position={[-6.5, -7.2, -4]} rotation={[0, 0, 0.41]}>
        <mesh ref={earthRef}>
          <sphereGeometry args={[11.5, 64, 48]} />
          <meshStandardMaterial
            map={map}
            roughness={0.62}
            metalness={0.08}
          />
        </mesh>

        <mesh ref={cloudsRef}>
          <sphereGeometry args={[11.66, 64, 48]} />
          <meshStandardMaterial
            map={cloudMap}
            transparent
            depthWrite={false}
            opacity={0.85}
          />
        </mesh>

        <mesh material={atmoMaterial}>
          <sphereGeometry args={[12.45, 64, 48]} />
        </mesh>
      </group>

      {/* Endurance in Low Earth Orbit */}
      <Endurance
        ref={shipRef}
        transitPulseRef={transitPulseRef}
        travelDirRef={travelDirRef}
      />
    </>
  );
}