import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { CELESTIAL_BODIES, CelestialBodyData } from '../data/bodies';
import { useAppStore } from '../state/useAppStore';
import { Starfield } from './Starfield';
import { Gargantua } from './Gargantua';
import { CooperStation } from './CooperStation';
import { Planet } from './Planets';
import { Endurance } from './Endurance';
import { BodyPositionMap, CameraRig } from './CameraRig';
import { PostFX } from './PostFX';
import { mulberry } from './proceduralTextures';
import { soundEngine } from '../audio/soundEngine';

const TAU = Math.PI * 2;
const XA = new THREE.Vector3(1, 0, 0);

function solveE(M: number, e: number): number {
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 6; i++) E = M + e * Math.sin(E);
  return E;
}

function orbitPos(d: CelestialBodyData, E: number, out: THREE.Vector3): THREE.Vector3 {
  out.set(
    d.oa * (Math.cos(E) - d.oe),
    0,
    -d.oa * Math.sqrt(1 - d.oe * d.oe) * Math.sin(E),
  );
  if (d.inc) out.applyAxisAngle(XA, d.inc);
  return out;
}

interface ExperienceProps {
  isInteractiveRoute: boolean;
}

export function Experience({ isInteractiveRoute }: ExperienceProps) {
  const selectedBodyId = useAppStore((s) => s.selectedBodyId);
  const selectBody = useAppStore((s) => s.selectBody);
  const exploreMode = useAppStore((s) => s.exploreMode);
  const speed = useAppStore((s) => s.speed);
  const guidesVisible = useAppStore((s) => s.guidesVisible);

  const shipRef = useRef<THREE.Group>(null);
  const groupRefs = useRef<Record<string, THREE.Group | null>>({});
  const transitPulseRef = useRef(0);
  const travelDirRef = useRef(1);
  const simTimeRef = useRef(0);
  const tempTargetPos = useRef(new THREE.Vector3());

  const bodyPositionsRef = useRef<BodyPositionMap>(
    Object.fromEntries(
      CELESTIAL_BODIES.map((b) => [b.id, new THREE.Vector3(b.lx, 0, 0)]),
    ),
  );

  const orbitalMeta = useMemo(
    () =>
      CELESTIAL_BODIES.map((d) => ({
        id: d.id,
        M0: mulberry(d.id.length * 97 + d.r * 13)() * TAU,
        T: 22 * Math.pow(d.P, 0.65),
      })),
    [],
  );

  const orbitLines = useMemo(() => {
    return CELESTIAL_BODIES.filter((d) => d.oa > 0).map((d) => {
      const pts: THREE.Vector3[] = [];
      const t = new THREE.Vector3();
      for (let i = 0; i < 256; i++) {
        pts.push(orbitPos(d, (i / 256) * TAU, t).clone());
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      return { id: d.id, geo, isStation: Boolean(d.station) };
    });
  }, []);

  const linearAxisLine = useMemo(() => {
    const first = CELESTIAL_BODIES[0].lx - 25;
    const last = CELESTIAL_BODIES[CELESTIAL_BODIES.length - 1].lx + 25;
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(first, 0, 0),
      new THREE.Vector3(last, 0, 0),
    ]);
    const mat = new THREE.LineBasicMaterial({
      color: '#8da2c8',
      transparent: true,
      opacity: 0.25,
    });
    return new THREE.Line(geo, mat);
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    simTimeRef.current += dt * speed;
    const simT = simTimeRef.current;

    CELESTIAL_BODIES.forEach((d, idx) => {
      const grp = groupRefs.current[d.id];
      const posVec = bodyPositionsRef.current[d.id];
      if (!grp || !posVec) return;

      if (exploreMode === 'orbit' && isInteractiveRoute) {
        if (d.oa > 0) {
          const meta = orbitalMeta[idx];
          orbitPos(
            d,
            solveE(meta.M0 + (TAU * simT) / meta.T, d.oe),
            tempTargetPos.current,
          );
          posVec.lerp(tempTargetPos.current, Math.min(1, dt * 6));
        } else {
          posVec.lerp(tempTargetPos.current.set(0, 0, 0), Math.min(1, dt * 6));
        }
      } else {
        posVec.lerp(tempTargetPos.current.set(d.lx, 0, 0), Math.min(1, dt * 6));
      }

      grp.position.copy(posVec);
    });
  });

  const handleSelectBody = (id: CelestialBodyData['id']) => {
    if (!isInteractiveRoute || id === selectedBodyId) return;
    soundEngine.playClick(700);
    selectBody(id);
  };

  return (
    <>
      <color attach="background" args={['#02030a']} />

      {/* Lighting */}
      <ambientLight color="#6d7fa3" intensity={0.42} />
      <pointLight color="#ffcf87" intensity={2.2} distance={0} decay={0} position={[0, 0, 0]} />
      <directionalLight color="#ffe6bd" intensity={1.15} position={[-1.1, 0.5, 1.3]} />

      <Starfield />

      {/* Linear & Orbital Trajectory Guides */}
      {isInteractiveRoute && guidesVisible && exploreMode === 'linear' ? (
        <primitive object={linearAxisLine} />
      ) : null}

      {isInteractiveRoute && guidesVisible && exploreMode === 'orbit'
        ? orbitLines.map((o) => (
            <lineLoop key={o.id} geometry={o.geo}>
              <lineBasicMaterial
                color={o.isStation ? '#38bdf8' : '#8da2c8'}
                transparent
                opacity={
                  selectedBodyId === o.id ? 0.78 : o.isStation ? 0.45 : 0.32
                }
                depthWrite={false}
              />
            </lineLoop>
          ))
        : null}

      {/* Celestial Bodies */}
      {CELESTIAL_BODIES.map((d) => (
        <group
          key={d.id}
          ref={(el) => {
            groupRefs.current[d.id] = el;
          }}
          position={[d.lx, 0, 0]}
        >
          {d.disk ? (
            <Gargantua data={d} onSelect={() => handleSelectBody(d.id)} />
          ) : d.station ? (
            <CooperStation data={d} onSelect={() => handleSelectBody(d.id)} />
          ) : (
            <Planet data={d} onSelect={() => handleSelectBody(d.id)} />
          )}

          {/* Floating 3D Project Title Label */}
          {isInteractiveRoute && selectedBodyId !== d.id ? (
            <Html
              position={[0, -d.r - 1.4, 0]}
              center
              distanceFactor={65}
              zIndexRange={[2, 0]}
            >
              <button
                type="button"
                onClick={() => handleSelectBody(d.id)}
                style={{
                  fontSize: '10px',
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase',
                  color: 'rgba(255,255,255,0.88)',
                  padding: '4px 8px',
                  whiteSpace: 'nowrap',
                  textShadow: '0 1px 6px #000',
                }}
              >
                {d.project?.title ?? d.n}
              </button>
            </Html>
          ) : null}
        </group>
      ))}

      {/* Endurance Centrifuge Spaceship */}
      {isInteractiveRoute ? (
        <Endurance
          ref={shipRef}
          transitPulseRef={transitPulseRef}
          travelDirRef={travelDirRef}
        />
      ) : null}

      <CameraRig
        isInteractiveRoute={isInteractiveRoute}
        shipRef={shipRef}
        bodyPositionsRef={bodyPositionsRef}
        transitPulseRef={transitPulseRef}
        travelDirRef={travelDirRef}
      />

      <PostFX />
    </>
  );
}