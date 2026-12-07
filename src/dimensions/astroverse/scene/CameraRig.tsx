import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { BodyId, CELESTIAL_BODIES } from '../data/bodies';
import { ExploreMode, useAppStore } from '../state/useAppStore';
import { soundEngine } from '../audio/soundEngine';

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const easeQuint = (t: number) =>
  t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;

export interface BodyPositionMap {
  [key: string]: THREE.Vector3;
}

interface CameraRigProps {
  isInteractiveRoute: boolean;
  shipRef: React.RefObject<THREE.Group | null>;
  bodyPositionsRef: React.MutableRefObject<BodyPositionMap>;
  transitPulseRef: React.MutableRefObject<number>;
  travelDirRef: React.MutableRefObject<number>;
}

function shipTargetScale(bodyId: BodyId | null, mode: ExploreMode): number {
  if (!bodyId) return mode === 'orbit' ? 0.34 : 0.26;
  const d = CELESTIAL_BODIES.find((b) => b.id === bodyId);
  if (!d) return 0.1;
  const diskMult = d.disk ? 1.35 : d.station ? 1.12 : 1.0;
  return clamp(d.r * 0.013 * diskMult, 0.032, 0.22);
}

function computeStage(
  bodyId: BodyId | null,
  mode: ExploreMode,
  bodyPositions: BodyPositionMap,
  viewportW: number,
  viewportH: number,
  outShip: THREE.Vector3,
  outCamOffset: THREE.Vector3,
  outLimits: [number, number],
) {
  const isMobile = viewportW <= 960;
  const aspect = Math.max(0.5, viewportW / Math.max(1, viewportH));

  if (!bodyId) {
    if (mode === 'orbit') {
      const span = isMobile ? 360 / aspect : 290;
      outShip.set(0, span * 0.42, span * 0.72);
      outCamOffset.set(0, span * 0.14, span * 0.22);
      outLimits[0] = 24;
      outLimits[1] = 820;
    } else {
      const spanDist = isMobile ? 310 / aspect : 240;
      outShip.set(90, isMobile ? 14 : 6, spanDist * 0.72);
      outCamOffset.set(0, isMobile ? 22 : 14, spanDist * 0.28);
      outLimits[0] = 20;
      outLimits[1] = 580;
    }
    return;
  }

  const d = CELESTIAL_BODIES.find((b) => b.id === bodyId)!;
  const bPos = bodyPositions[bodyId] || new THREE.Vector3(d.lx, 0, 0);
  const r = d.r;
  const diskMult = d.disk ? 1.52 : d.station ? 1.2 : 1.0;
  // Tighter low-orbit framing so the planet's curved atmospheric limb dominates the backdrop
  const dist = r * 1.88 * diskMult * (isMobile ? 1.15 : 1.0);

  if (isMobile) {
    outShip.set(
      bPos.x + r * 0.44 * diskMult,
      bPos.y + r * 0.18,
      bPos.z + dist * 0.68,
    );
    outCamOffset.set(r * 0.14 * diskMult, r * 0.12, dist * 0.34);
  } else {
    const aspectAdj = clamp(aspect / 1.6, 0.75, 1.25);
    outShip.set(
      bPos.x + r * 0.68 * diskMult * aspectAdj,
      bPos.y + r * 0.22,
      bPos.z + dist * 0.66,
    );
    outCamOffset.set(r * 0.18 * diskMult, r * 0.16, dist * 0.36);
  }

  const sc = shipTargetScale(bodyId, mode);
  outLimits[0] = Math.max(0.42, sc * 5.2);
  outLimits[1] = Math.max(45, dist * 3.5);
}

export function CameraRig({
  isInteractiveRoute,
  shipRef,
  bodyPositionsRef,
  transitPulseRef,
  travelDirRef,
}: CameraRigProps) {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const selectedBodyId = useAppStore((s) => s.selectedBodyId);
  const exploreMode = useAppStore((s) => s.exploreMode);
  const setWarpState = useAppStore((s) => s.setWarpState);

  const navRef = useRef({
    initialized: false,
    p: 1,
    dur: 1.8,
    sPos: new THREE.Vector3(),
    ePos: new THREE.Vector3(),
    sScale: 0.12,
    eScale: 0.12,
    sOffset: new THREE.Vector3(),
    eOffset: new THREE.Vector3(),
    lim: [1.5, 450] as [number, number],
  });

  const tempVecs = useRef({
    baseShipPos: new THREE.Vector3(),
    prevShipPos: new THREE.Vector3(),
    shipDelta: new THREE.Vector3(),
    curOffset: new THREE.Vector3(),
    lookTarget: new THREE.Vector3(),
  });

  useEffect(() => {
    const ship = shipRef.current;
    const controls = controlsRef.current;
    if (!ship || !controls) return;

    const nav = navRef.current;
    computeStage(
      selectedBodyId,
      exploreMode,
      bodyPositionsRef.current,
      size.width,
      size.height,
      nav.ePos,
      nav.eOffset,
      nav.lim,
    );
    nav.eScale = shipTargetScale(selectedBodyId, exploreMode);

    if (!nav.initialized) {
      nav.initialized = true;
      nav.p = 1;
      ship.position.copy(nav.ePos);
      ship.scale.setScalar(nav.eScale);
      controls.target.copy(nav.ePos);
      camera.position.copy(nav.ePos).add(nav.eOffset);
      controls.minDistance = nav.lim[0];
      controls.maxDistance = nav.lim[1];
      controls.update();
      return;
    }

    nav.p = 0;
    nav.sPos.copy(ship.position);
    nav.sScale = ship.scale.x;
    nav.sOffset.copy(camera.position).sub(controls.target);

    const dist = nav.sPos.distanceTo(nav.ePos);
    nav.dur = clamp(1.3 + dist * 0.004, 1.5, 2.4);
    travelDirRef.current = Math.sign(nav.ePos.x - nav.sPos.x) || 1;

    controls.minDistance = 0.2;
    controls.maxDistance = 1e5;

    if (isInteractiveRoute) {
      soundEngine.playWarp(nav.dur);
      setWarpState(true, 0);
    }
  }, [selectedBodyId, exploreMode, isInteractiveRoute]);

  useFrame((state, delta) => {
    const ship = shipRef.current;
    const controls = controlsRef.current;
    if (!ship || !controls) return;

    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    const nav = navRef.current;
    const v = tempVecs.current;

    if (!isInteractiveRoute) {
      const angle = t * 0.08;
      camera.position.set(Math.sin(angle) * 68, 20, Math.cos(angle) * 68);
      controls.target.set(0, 0, 0);
      controls.update();
      return;
    }

    if (selectedBodyId && exploreMode === 'orbit') {
      computeStage(
        selectedBodyId,
        exploreMode,
        bodyPositionsRef.current,
        size.width,
        size.height,
        nav.ePos,
        nav.eOffset,
        nav.lim,
      );
    }

    v.prevShipPos.copy(ship.position);
    const inTransit = nav.p < 1;
    const pulse = inTransit ? Math.sin(nav.p * Math.PI) : 0;
    transitPulseRef.current = pulse;

    if (inTransit) {
      nav.p = Math.min(1, nav.p + dt / nav.dur);
      const e = easeQuint(nav.p);

      v.baseShipPos.lerpVectors(nav.sPos, nav.ePos, e);
      v.baseShipPos.y += pulse * 1.4;
      ship.scale.setScalar(mix(nav.sScale, nav.eScale, e));

      v.curOffset.lerpVectors(nav.sOffset, nav.eOffset, e);
      v.curOffset.z +=
        pulse * Math.min(nav.sPos.distanceTo(nav.ePos) * 0.08, 14);

      if (nav.p >= 1) {
        setWarpState(false, 0);
        controls.minDistance = nav.lim[0];
        controls.maxDistance = nav.lim[1];
      }
    } else {
      v.baseShipPos.copy(nav.ePos);
    }

    const sc = ship.scale.x;
    const hoverY = Math.sin(t * 1.6) * (0.24 * sc);
    const hoverX = Math.cos(t * 1.1) * (0.14 * sc);
    ship.position.set(
      v.baseShipPos.x + hoverX,
      v.baseShipPos.y + hoverY,
      v.baseShipPos.z,
    );

    if (inTransit) {
      controls.target.copy(ship.position);
      camera.position.copy(ship.position).add(v.curOffset);
    } else {
      v.shipDelta.copy(ship.position).sub(v.prevShipPos);
      controls.target.copy(ship.position);
      camera.position.add(v.shipDelta);
    }

    if (selectedBodyId) {
      const d = CELESTIAL_BODIES.find((b) => b.id === selectedBodyId)!;
      const bPos =
        bodyPositionsRef.current[selectedBodyId] || new THREE.Vector3(d.lx, 0, 0);
      v.lookTarget.set(bPos.x + d.r * 0.22, bPos.y, bPos.z);
    } else if (exploreMode === 'orbit') {
      v.lookTarget.set(0, 0, 0);
    } else {
      v.lookTarget.set(90, 0, -20);
    }
    ship.lookAt(v.lookTarget);

    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.065}
      rotateSpeed={0.65}
      zoomSpeed={0.9}
      enablePan={false}
      enabled={isInteractiveRoute}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI - 0.25}
    />
  );
}