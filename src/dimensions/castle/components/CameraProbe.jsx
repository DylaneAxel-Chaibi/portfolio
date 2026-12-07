import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { cameraDebug } from '../debugStore'

const DEG = 180 / Math.PI

// Records the camera position and rotation relative to the room model
export default function CameraProbe({ center, floorY }) {
  const dir = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ camera }) => {
    camera.getWorldDirection(dir)
    cameraDebug.x = camera.position.x - center.x
    cameraDebug.y = camera.position.z - center.z
    cameraDebug.up = camera.position.y - floorY
    cameraDebug.r = Math.atan2(-dir.x, -dir.z) * DEG // yaw: 0 = facing -y, positive = turned left
    cameraDebug.h = Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1)) * DEG // pitch: positive = looking up
  })
  return null
}