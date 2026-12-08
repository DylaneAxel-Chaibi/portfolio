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

function createEarthTextures(size: number) {
  const w = size;
  const h = size / 2;
  const scale = w / 1024;
  const makeCanvas = () => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Unable to create the Earth texture canvas.');
    context.scale(scale, scale);
    return { canvas, context };
  };

  const northAmerica = new Path2D();
  northAmerica.moveTo(72, 98);
  northAmerica.bezierCurveTo(100, 67, 151, 70, 180, 90);
  northAmerica.bezierCurveTo(205, 87, 226, 103, 250, 121);
  northAmerica.bezierCurveTo(242, 144, 226, 156, 210, 169);
  northAmerica.bezierCurveTo(196, 194, 179, 213, 161, 231);
  northAmerica.bezierCurveTo(143, 226, 133, 211, 121, 198);
  northAmerica.bezierCurveTo(100, 190, 94, 168, 77, 156);
  northAmerica.bezierCurveTo(69, 137, 52, 119, 72, 98);
  northAmerica.closePath();

  const southAmerica = new Path2D();
  southAmerica.moveTo(220, 222);
  southAmerica.bezierCurveTo(244, 216, 267, 226, 280, 247);
  southAmerica.bezierCurveTo(293, 271, 281, 294, 289, 317);
  southAmerica.bezierCurveTo(282, 344, 270, 369, 258, 392);
  southAmerica.bezierCurveTo(250, 419, 238, 448, 228, 469);
  southAmerica.bezierCurveTo(214, 447, 215, 420, 207, 396);
  southAmerica.bezierCurveTo(197, 371, 202, 347, 193, 326);
  southAmerica.bezierCurveTo(184, 297, 199, 278, 201, 255);
  southAmerica.bezierCurveTo(205, 240, 212, 230, 220, 222);
  southAmerica.closePath();

  const europeAsia = new Path2D();
  europeAsia.moveTo(381, 103);
  europeAsia.bezierCurveTo(400, 79, 432, 78, 458, 84);
  europeAsia.bezierCurveTo(480, 69, 511, 76, 528, 90);
  europeAsia.bezierCurveTo(559, 81, 588, 83, 614, 95);
  europeAsia.bezierCurveTo(651, 88, 680, 92, 705, 105);
  europeAsia.bezierCurveTo(737, 99, 765, 113, 785, 129);
  europeAsia.bezierCurveTo(812, 139, 835, 153, 855, 171);
  europeAsia.bezierCurveTo(850, 190, 832, 200, 816, 198);
  europeAsia.bezierCurveTo(799, 216, 777, 219, 759, 213);
  europeAsia.bezierCurveTo(742, 233, 721, 232, 707, 219);
  europeAsia.bezierCurveTo(692, 239, 675, 245, 659, 232);
  europeAsia.bezierCurveTo(641, 217, 626, 205, 612, 191);
  europeAsia.bezierCurveTo(597, 179, 577, 181, 561, 172);
  europeAsia.bezierCurveTo(541, 182, 521, 171, 510, 158);
  europeAsia.bezierCurveTo(489, 169, 468, 159, 456, 146);
  europeAsia.bezierCurveTo(433, 148, 411, 138, 397, 125);
  europeAsia.bezierCurveTo(383, 122, 376, 113, 381, 103);
  europeAsia.closePath();

  const africa = new Path2D();
  africa.moveTo(455, 178);
  africa.bezierCurveTo(480, 165, 515, 171, 536, 188);
  africa.bezierCurveTo(558, 207, 568, 235, 562, 264);
  africa.bezierCurveTo(552, 293, 537, 325, 522, 351);
  africa.bezierCurveTo(510, 378, 494, 399, 478, 415);
  africa.bezierCurveTo(461, 395, 458, 366, 448, 342);
  africa.bezierCurveTo(437, 315, 426, 290, 430, 264);
  africa.bezierCurveTo(429, 233, 436, 200, 455, 178);
  africa.closePath();

  const australia = new Path2D();
  australia.moveTo(753, 322);
  australia.bezierCurveTo(778, 306, 812, 309, 836, 324);
  australia.bezierCurveTo(862, 340, 872, 363, 860, 383);
  australia.bezierCurveTo(845, 403, 820, 413, 797, 405);
  australia.bezierCurveTo(775, 400, 755, 383, 747, 363);
  australia.bezierCurveTo(744, 347, 746, 333, 753, 322);
  australia.closePath();

  const greenland = new Path2D();
  greenland.moveTo(258, 50);
  greenland.bezierCurveTo(278, 34, 309, 38, 325, 53);
  greenland.bezierCurveTo(337, 70, 328, 92, 313, 104);
  greenland.bezierCurveTo(297, 115, 275, 105, 263, 91);
  greenland.bezierCurveTo(253, 77, 251, 62, 258, 50);
  greenland.closePath();

  const landmasses = [northAmerica, southAmerica, europeAsia, africa, australia, greenland];

  const landCanvas = makeCanvas();
  const landCtx = landCanvas.context;
  const ocean = landCtx.createLinearGradient(0, 0, 0, 512);
  ocean.addColorStop(0, '#081b33');
  ocean.addColorStop(0.24, '#0b4168');
  ocean.addColorStop(0.53, '#16718a');
  ocean.addColorStop(0.78, '#0b4168');
  ocean.addColorStop(1, '#081b33');
  landCtx.fillStyle = ocean;
  landCtx.fillRect(0, 0, 1024, 512);

  const oceanBands = landCtx.createLinearGradient(0, 170, 0, 370);
  oceanBands.addColorStop(0, 'rgba(88, 171, 176, 0)');
  oceanBands.addColorStop(0.48, 'rgba(88, 171, 176, 0.12)');
  oceanBands.addColorStop(1, 'rgba(88, 171, 176, 0)');
  landCtx.fillStyle = oceanBands;
  landCtx.fillRect(0, 0, 1024, 512);

  for (const [index, path] of landmasses.entries()) {
    landCtx.save();
    landCtx.lineJoin = 'round';
    landCtx.lineCap = 'round';
    landCtx.strokeStyle = 'rgba(59, 174, 166, 0.32)';
    landCtx.lineWidth = 12;
    landCtx.stroke(path);
    const land = landCtx.createLinearGradient(0, 78, 0, 430);
    land.addColorStop(0, '#577c5b');
    land.addColorStop(0.38, index === 1 || index === 3 ? '#56794a' : '#66844b');
    land.addColorStop(0.72, '#9a9a60');
    land.addColorStop(1, '#b6a477');
    landCtx.fillStyle = land;
    landCtx.fill(path);
    landCtx.strokeStyle = 'rgba(198, 211, 151, 0.52)';
    landCtx.lineWidth = 2.2;
    landCtx.stroke(path);
    landCtx.clip(path);

    landCtx.strokeStyle = 'rgba(39, 67, 56, 0.26)';
    landCtx.lineWidth = 3;
    for (let ridge = 0; ridge < 7; ridge++) {
      const x = 340 + ridge * 48;
      const y = 110 + (ridge % 3) * 47 + index * 12;
      landCtx.beginPath();
      landCtx.moveTo(x - 56, y + 20);
      landCtx.bezierCurveTo(x - 12, y - 28, x + 20, y + 32, x + 68, y - 13);
      landCtx.stroke();
    }

    landCtx.strokeStyle = 'rgba(225, 209, 147, 0.38)';
    landCtx.lineWidth = 1.4;
    for (let contour = 0; contour < 4; contour++) {
      landCtx.beginPath();
      landCtx.moveTo(70 + contour * 12, 150 + contour * 22);
      landCtx.bezierCurveTo(145, 118 + contour * 23, 194, 176 + contour * 18, 245, 135 + contour * 22);
      landCtx.stroke();
    }
    landCtx.restore();
  }

  const ice = new Path2D();
  ice.moveTo(0, 0);
  ice.lineTo(1024, 0);
  ice.lineTo(1024, 23);
  ice.bezierCurveTo(850, 34, 760, 17, 610, 28);
  ice.bezierCurveTo(440, 39, 306, 16, 158, 30);
  ice.bezierCurveTo(100, 35, 44, 26, 0, 32);
  ice.closePath();
  landCtx.fillStyle = '#d7e5df';
  landCtx.fill(ice);
  landCtx.save();
  landCtx.translate(0, 512);
  landCtx.scale(1, -1);
  landCtx.fill(ice);
  landCtx.restore();

  const cloudCanvas = makeCanvas();
  const cloudCtx = cloudCanvas.context;
  let seed = 48271;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 86; i++) {
    const x = random() * 1024;
    const y = 30 + random() * 452;
    const length = 28 + random() * 115;
    const thickness = 6 + random() * 18;
    const bend = (random() - 0.5) * 36;
    cloudCtx.beginPath();
    cloudCtx.moveTo(x - length, y);
    cloudCtx.bezierCurveTo(
      x - length * 0.48, y - thickness - bend,
      x + length * 0.18, y + thickness + bend,
      x + length, y - thickness * 0.2,
    );
    cloudCtx.bezierCurveTo(
      x + length * 0.55, y + thickness * 1.5,
      x - length * 0.35, y + thickness * 0.8,
      x - length, y,
    );
    cloudCtx.closePath();
    cloudCtx.fillStyle = `rgba(242, 250, 255, ${0.12 + random() * 0.22})`;
    cloudCtx.fill();
    cloudCtx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    cloudCtx.lineWidth = 1.3 + random() * 2.6;
    cloudCtx.stroke();
  }

  const bumpCanvas = makeCanvas();
  const bumpCtx = bumpCanvas.context;
  bumpCtx.fillStyle = '#343434';
  bumpCtx.fillRect(0, 0, 1024, 512);
  for (const path of landmasses) {
    bumpCtx.fillStyle = '#a0a0a0';
    bumpCtx.fill(path);
    bumpCtx.save();
    bumpCtx.clip(path);
    bumpCtx.strokeStyle = '#e8e8e8';
    bumpCtx.lineWidth = 10;
    for (let i = 0; i < 5; i++) {
      bumpCtx.beginPath();
      bumpCtx.moveTo(350 + i * 32, 90);
      bumpCtx.bezierCurveTo(385 + i * 22, 130, 368 + i * 24, 178, 420 + i * 26, 221);
      bumpCtx.stroke();
    }
    bumpCtx.restore();
  }

  const roughnessCanvas = makeCanvas();
  const roughnessCtx = roughnessCanvas.context;
  roughnessCtx.fillStyle = '#3e3e3e';
  roughnessCtx.fillRect(0, 0, 1024, 512);
  landmasses.forEach((path) => {
    roughnessCtx.fillStyle = '#d8d8d8';
    roughnessCtx.fill(path);
  });

  const nightCanvas = makeCanvas();
  const nightCtx = nightCanvas.context;
  const cities = [
    [153, 124, 9], [177, 139, 6], [198, 155, 5], [221, 175, 4],
    [408, 113, 5], [435, 123, 6], [465, 120, 8], [495, 135, 6],
    [530, 126, 7], [567, 142, 6], [605, 151, 5], [638, 159, 7],
    [677, 175, 5], [700, 190, 6], [726, 211, 4], [510, 228, 5],
    [538, 250, 4], [790, 354, 4], [241, 282, 4],
  ];
  for (const [x, y, radius] of cities) {
    const light = nightCtx.createRadialGradient(x, y, 0, x, y, radius * 2.4);
    light.addColorStop(0, 'rgba(255, 221, 145, 0.96)');
    light.addColorStop(0.36, 'rgba(255, 184, 89, 0.42)');
    light.addColorStop(1, 'rgba(255, 163, 62, 0)');
    nightCtx.fillStyle = light;
    nightCtx.beginPath();
    nightCtx.arc(x, y, radius * 2.4, 0, Math.PI * 2);
    nightCtx.fill();
  }

  const texture = (canvas: HTMLCanvasElement, colorSpace: THREE.ColorSpace) => {
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = colorSpace;
    result.wrapS = THREE.RepeatWrapping;
    result.wrapT = THREE.ClampToEdgeWrapping;
    result.generateMipmaps = true;
    result.minFilter = THREE.LinearMipmapLinearFilter;
    result.magFilter = THREE.LinearFilter;
    result.anisotropy = 4;
    return result;
  };

  return {
    map: texture(landCanvas.canvas, THREE.SRGBColorSpace),
    cloudMap: texture(cloudCanvas.canvas, THREE.SRGBColorSpace),
    bumpMap: texture(bumpCanvas.canvas, THREE.NoColorSpace),
    roughnessMap: texture(roughnessCanvas.canvas, THREE.NoColorSpace),
    nightMap: texture(nightCanvas.canvas, THREE.SRGBColorSpace),
  };
}

interface EarthLaunchSceneProps {
  autoLaunch?: boolean;
  onArrive?: () => void;
}

export function EarthLaunchScene({ autoLaunch = false, onArrive }: EarthLaunchSceneProps) {
  const { camera, gl } = useThree();

  const phase = useLaunchStore((s) => s.phase);
  const triggerLaunch = useLaunchStore((s) => s.triggerLaunch);
  const setProgress = useLaunchStore((s) => s.setProgress);
  const completeLaunch = useLaunchStore((s) => s.completeLaunch);

  const earthRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const nightLightsRef = useRef<THREE.Mesh>(null);
  const shipRef = useRef<THREE.Group>(null);
  const transitPulseRef = useRef(0);
  const travelDirRef = useRef(1);
  const elapsedRef = useRef(0);
  const navigatedRef = useRef(false);

  const isConstrained = gl.getPixelRatio() <= 1.25;
  const { map, cloudMap, bumpMap, roughnessMap, nightMap } = useMemo(
    () => createEarthTextures(isConstrained ? 1024 : 2048),
    [isConstrained],
  );

  const nightMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uNightMap: { value: nightMap },
          uSunDirection: { value: new THREE.Vector3(0.76, 0.46, 0.49).normalize() },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vWorldNormal;
          void main() {
            vUv = uv;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uNightMap;
          uniform vec3 uSunDirection;
          varying vec2 vUv;
          varying vec3 vWorldNormal;
          void main() {
            float daySide = dot(normalize(vWorldNormal), normalize(uSunDirection));
            float nightSide = 1.0 - smoothstep(-0.14, 0.12, daySide);
            vec4 city = texture2D(uNightMap, vUv);
            float alpha = city.a * nightSide * 0.9;
            gl_FragColor = vec4(vec3(1.0, 0.62, 0.28) * city.rgb * nightSide, alpha);
          }
        `,
      }),
    [nightMap],
  );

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

  useEffect(
    () => () => {
      map.dispose();
      cloudMap.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      nightMap.dispose();
      nightMaterial.dispose();
      atmoMaterial.dispose();
    },
    [map, cloudMap, bumpMap, roughnessMap, nightMap, nightMaterial, atmoMaterial],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    const perspCam = camera as THREE.PerspectiveCamera;

    if (earthRef.current) earthRef.current.rotation.y += dt * 0.035;
    if (cloudsRef.current) cloudsRef.current.rotation.y += dt * 0.05;
    if (nightLightsRef.current) nightLightsRef.current.rotation.y += dt * 0.035;

    const ship = shipRef.current;
    if (!ship) return;

    if (phase === 'idle') {
      const portrait = state.size.width / Math.max(1, state.size.height) < 0.9;
      // Hovering in Low Earth Orbit above Earth's sunlit limb
      transitPulseRef.current = 0;
      ship.scale.setScalar(0.32);
      ship.position.set(
        4.2 + Math.cos(t * 0.8) * 0.15,
        2.6 + Math.sin(t * 1.2) * 0.18,
        10.5,
      );
      ship.lookAt(14, 6, -15);

      perspCam.fov = THREE.MathUtils.lerp(perspCam.fov, portrait ? 51 : 45, dt * 3);
      perspCam.updateProjectionMatrix();
      perspCam.position.set(portrait ? 0.2 : 1.5, portrait ? 5.2 : 3.8, portrait ? 27 : 19.5);
      perspCam.lookAt(portrait ? -1.0 : 1.8, portrait ? -0.5 : 1.2, 0);
      perspCam.rotation.z = 0;
      return;
    }

    if (phase === 'launching') {
      const portrait = state.size.width / Math.max(1, state.size.height) < 0.9;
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
        (portrait ? 0.2 : 1.5) + eased * (portrait ? 8 : 12) + shakeX * 0.5,
        (portrait ? 5.2 : 3.8) + eased * (portrait ? 7 : 10) + shakeY * 0.5,
        (portrait ? 27 : 19.5) - Math.pow(rawP, 2.3) * 72,
      );
      perspCam.lookAt(ship.position);
      perspCam.rotateZ(Math.sin(rawP * Math.PI) * 0.025);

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
      <ambientLight color="#64748b" intensity={0.22} />
      <hemisphereLight args={['#b9d8f6', '#06101d', 0.42]} />
      <directionalLight color="#fff1d2" intensity={2.65} position={[25, 12, 16]} />

      <Starfield cinematic pulseRef={transitPulseRef} />

      {/* Earth positioned in lower-left foreground */}
      <group position={[-6.5, -7.2, -4]} rotation={[0, 0, 0.41]}>
        <mesh ref={earthRef}>
          <sphereGeometry args={[11.5, 96, 64]} />
          <meshStandardMaterial
            map={map}
            bumpMap={bumpMap}
            bumpScale={0.13}
            roughnessMap={roughnessMap}
            roughness={0.82}
            metalness={0.015}
          />
        </mesh>

        <mesh ref={cloudsRef}>
          <sphereGeometry args={[11.62, 96, 64]} />
          <meshStandardMaterial
            map={cloudMap}
            transparent
            depthWrite={false}
            opacity={0.72}
            roughness={1}
          />
        </mesh>

        <mesh ref={nightLightsRef} material={nightMaterial}>
          <sphereGeometry args={[11.525, 96, 64]} />
        </mesh>

        <mesh material={atmoMaterial}>
          <sphereGeometry args={[12.35, 96, 64]} />
        </mesh>
      </group>

      {/* Endurance in Low Earth Orbit */}
      <Endurance
        ref={shipRef}
        transitPulseRef={transitPulseRef}
        travelDirRef={travelDirRef}
        cinematic
      />
    </>
  );
}