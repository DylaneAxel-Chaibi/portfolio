import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { CapsuleCollider, RigidBody } from '@react-three/rapier'

const PLAYER_SCALE = 2
const S = PLAYER_SCALE
const WALK_SPEED = 1.6 * S
const CAP_HALF_HEIGHT = 0.5 * S
const CAP_RADIUS = 0.35 * S
const FOOT_OFFSET = CAP_HALF_HEIGHT + CAP_RADIUS
const EYE_HEIGHT = 1 * PLAYER_SCALE // camera height above the feet (lower = shorter)
const FOV = 75
const PITCH_LIMITS = [-1.4, 1.4]
const AUTO_WALK_STOP_DISTANCE = 1.4
const AUTO_WALK_STALL_TIME = 0.9
const AUTO_WALK_PROGRESS_EPSILON = 0.01
const AUTO_WALK_OVERSHOOT_DISTANCE = 0.5
// const CENTER_OBJECT_X = -1.262
// const CENTER_OBJECT_Z = 1.307

// Starting camera rotation, same r / h as the debug panel (degrees)
const START_R_DEG = 131.39 // yaw
const START_H_DEG = 9.45 // pitch (positive = looking up)
const START_YAW = THREE.MathUtils.degToRad(START_R_DEG)
const START_PITCH = -THREE.MathUtils.degToRad(START_H_DEG) // internal pitch is positive when looking down

const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

export default function Player({
  paused = false,
  spawn = [0, 3, 0],
  moveTarget,
  onMoveTargetClear,
}) {
  const body = useRef()
  const { camera, gl } = useThree()
  const start = useMemo(
    () => [spawn[0], spawn[1] + FOOT_OFFSET, spawn[2]],
    [spawn],
  )

  const look = useRef({ yaw: START_YAW, pitch: START_PITCH })
  const moveProgress = useRef({
    target: null,
    bestDistance: Infinity,
    stalledFor: 0,
    clearRequested: false,
  })

  useEffect(() => {
    camera.fov = FOV
    camera.updateProjectionMatrix()
  }, [camera])

  // Look input: drag to look, or double-click for pointer lock (Esc releases)
  useEffect(() => {
    const el = gl.domElement
    let dragging = false
    let lastX = 0
    let lastY = 0

    const onDown = (e) => {
      dragging = true
      lastX = e.clientX
      lastY = e.clientY
      el.setPointerCapture?.(e.pointerId)
    }
    const onUp = (e) => {
      dragging = false
      if (el.hasPointerCapture?.(e.pointerId)) {
        el.releasePointerCapture(e.pointerId)
      }
    }
    const onMove = (e) => {
      const pointerLocked = document.pointerLockElement === el
      if (!dragging && !pointerLocked) return
      const deltaX = pointerLocked ? e.movementX : e.clientX - lastX
      const deltaY = pointerLocked ? e.movementY : e.clientY - lastY
      const l = look.current
      l.yaw -= deltaX * 0.005
      l.pitch = clamp(l.pitch + deltaY * 0.005, PITCH_LIMITS[0], PITCH_LIMITS[1])
      lastX = e.clientX
      lastY = e.clientY
    }
    const onDouble = () => el.requestPointerLock?.()

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('dblclick', onDouble)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('dblclick', onDouble)
    }
  }, [gl])

  useFrame((_, rawDt) => {
    const rb = body.current
    if (!rb) return
    const dt = Math.min(rawDt, 0.05)
    const pos = rb.translation()
    const vel = rb.linvel()

    if (pos.y < start[1] - 60) {
      rb.setTranslation({ x: start[0], y: start[1], z: start[2] }, true)
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
      return
    }

    const { yaw, pitch } = look.current
    let mx = 0
    let mz = 0
    let autoWalking = false

    if (!moveTarget) {
      if (moveProgress.current.target !== null) {
        moveProgress.current.target = null
        moveProgress.current.bestDistance = Infinity
        moveProgress.current.stalledFor = 0
        moveProgress.current.clearRequested = false
      }
    } else if (!paused) {
      const dx = moveTarget.x - pos.x
      const dz = moveTarget.z - pos.z
      const distance = Math.hypot(dx, dz)
      const progress = moveProgress.current

      if (progress.target !== moveTarget) {
        progress.target = moveTarget
        progress.bestDistance = distance
        progress.stalledFor = 0
        progress.clearRequested = false
      } else if (distance < progress.bestDistance - AUTO_WALK_PROGRESS_EPSILON) {
        progress.bestDistance = distance
        progress.stalledFor = 0
      } else {
        progress.stalledFor += dt
      }

      if (
        distance <= AUTO_WALK_STOP_DISTANCE ||
        distance > progress.bestDistance + AUTO_WALK_OVERSHOOT_DISTANCE ||
        progress.stalledFor >= AUTO_WALK_STALL_TIME
      ) {
        if (!progress.clearRequested) {
          progress.clearRequested = true
          onMoveTargetClear?.()
        }
      } else {
        mx = dx / distance
        mz = dz / distance
        autoWalking = true
      }
    }

    if (!paused) {
      const moving = autoWalking
      const tx = moving ? mx * WALK_SPEED : 0
      const tz = moving ? mz * WALK_SPEED : 0
      const a = 1 - Math.exp(-dt * (moving ? 14 : 18))
      const nx = vel.x + (tx - vel.x) * a
      const nz = vel.z + (tz - vel.z) * a
      rb.setLinvel({ x: nx, y: vel.y, z: nz }, true)

      if (autoWalking) {
        const targetYaw = Math.atan2(-mx, -mz)
        const yawDelta = Math.atan2(
          Math.sin(targetYaw - look.current.yaw),
          Math.cos(targetYaw - look.current.yaw),
        )
        look.current.yaw += yawDelta * (1 - Math.exp(-dt * 6))
      }
    }

    camera.position.set(pos.x, pos.y - FOOT_OFFSET + EYE_HEIGHT, pos.z)
    camera.rotation.set(-pitch, yaw, 0, 'YXZ')
  })

  return (
    <RigidBody
      ref={body}
      name="player"
      colliders={false}
      position={start}
      enabledRotations={[false, false, false]}
      linearDamping={0.1}
      canSleep={false}
      ccd
    >
      <CapsuleCollider args={[CAP_HALF_HEIGHT, CAP_RADIUS]} friction={0} />
    </RigidBody>
  )
}