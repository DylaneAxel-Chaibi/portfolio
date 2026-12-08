import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { withDoubleSided } from '../doors'
import Portal, { roomPalette } from './Portal'

// One label per door, in order of door angle (About, Projects, Skills, Contact, Experience)
export const SIGN_LABELS = ['About', 'Projects', 'Skills', 'Contact', 'Experience']
// Extra signs hung midway between doors: extra sign i sits between door i and door i+1
export const EXTRA_SIGN_LABELS = ['', 'Welcome', '', '', '']

// Signs to hide (indices into the lists above)
const HIDDEN_DOOR_SIGNS = [4] // Experience
const HIDDEN_EXTRA_SIGNS = [0, 2, 3, 4] // keeps only the one between Skills and Projects

const SIGN_RADIUS_FRACTION = 0.92 // fallback distance from the center (fraction of the wall radius)
const SIGN_WALL_CLEARANCE = 0.55 // how far in front of the wall the signs hang
const SIGN_GAP = 0.6 // space between the top of the door and the sign
const SIGN_WIDTH_FACTOR = 0.9 // sign width relative to the door width
const SIGN_DEFAULT_WIDTH = 2.6 // used when the door width is unknown
const SIGN_ASPECT = 0.34 // height / width
const SIGN_DEPTH = 0.14

const PORTAL_GAP = 0.25 // space between the bottom of the sign and the top of the portal
const PORTAL_WIDTH_FACTOR = 1.35 // portal width relative to the sign width (bigger = wider)
const PORTAL_DOORWAY_FRACTION = 0.97 // portal distance from center when it fills an open doorway
const PORTAL_WALL_CLEARANCE = 0.25 // portal distance in front of a solid wall

const GAP_FACTOR = 1.12 // a ray is "open" (a doorway) if it travels farther than wall radius * this
const TWO_PI = Math.PI * 2

// Procedural wood plank texture with an engraved label
function makeWoodTexture(label) {
  const W = 1024
  const H = Math.round(W * SIGN_ASPECT)
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  const base = ctx.createLinearGradient(0, 0, 0, H)
  base.addColorStop(0, '#9a6733')
  base.addColorStop(0.5, '#85562a')
  base.addColorStop(1, '#6f4522')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, W, H)

  // Grain
  for (let i = 0; i < 140; i++) {
    const y = Math.random() * H
    const r = 40 + ((Math.random() * 30) | 0)
    const g = 20 + ((Math.random() * 20) | 0)
    ctx.strokeStyle = `rgba(${r},${g},10,${0.06 + Math.random() * 0.14})`
    ctx.lineWidth = 0.6 + Math.random() * 2.2
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(
      W * 0.3, y + (Math.random() - 0.5) * 14,
      W * 0.65, y + (Math.random() - 0.5) * 14,
      W, y + (Math.random() - 0.5) * 8,
    )
    ctx.stroke()
  }

  // Plank seams
  ctx.strokeStyle = 'rgba(30,15,5,0.55)'
  ctx.lineWidth = 3
  for (const f of [1 / 3, 2 / 3]) {
    ctx.beginPath()
    ctx.moveTo(0, H * f)
    ctx.lineTo(W, H * f)
    ctx.stroke()
  }

  // Border
  ctx.strokeStyle = '#4a2c12'
  ctx.lineWidth = 16
  ctx.strokeRect(8, 8, W - 16, H - 16)
  ctx.strokeStyle = 'rgba(255,210,150,0.25)'
  ctx.lineWidth = 2
  ctx.strokeRect(20, 20, W - 40, H - 40)

  // Nails
  ctx.fillStyle = '#2a2a2a'
  for (const [x, y] of [[36, 36], [W - 36, 36], [36, H - 36], [W - 36, H - 36]]) {
    ctx.beginPath()
    ctx.arc(x, y, 6, 0, Math.PI * 2)
    ctx.fill()
  }

  // Engraved label
  if (label) {
    let size = H * 0.42
    ctx.font = `bold ${size}px Georgia, 'Times New Roman', serif`
    while (ctx.measureText(label).width > W * 0.74 && size > 20) {
      size -= 4
      ctx.font = `bold ${size}px Georgia, 'Times New Roman', serif`
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(255,225,180,0.35)'
    ctx.fillText(label, W / 2, H / 2 + 3)
    ctx.fillStyle = '#2b1708'
    ctx.fillText(label, W / 2, H / 2)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function Sign({ position, lookAt, width, height, label, phase }) {
  const group = useRef()
  const board = useRef()

  const texture = useMemo(() => makeWoodTexture(label), [label])
  const materials = useMemo(() => {
    const side = new THREE.MeshStandardMaterial({ color: '#6b4220', roughness: 0.9 })
    const front = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.85 })
    // BoxGeometry face order: +x, -x, +y, -y, +z (front), -z
    return [side, side, side, side, front, side]
  }, [texture])

  useEffect(
    () => () => {
      texture.dispose()
      materials[0].dispose()
      materials[4].dispose()
    },
    [texture, materials],
  )

  // Face the room center (stays upright)
  useLayoutEffect(() => {
    group.current.lookAt(lookAt[0], position[1], lookAt[2])
  }, [lookAt, position])

  // Gentle floating: bob and sway
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    group.current.position.y = position[1] + Math.sin(t * 1.1 + phase) * 0.07
    board.current.rotation.z = Math.sin(t * 0.7 + phase) * 0.012
  })

  return (
    <group ref={group} position={position}>
      <mesh ref={board} material={materials} castShadow>
        <boxGeometry args={[width, height, SIGN_DEPTH]} />
      </mesh>
    </group>
  )
}

export default function DoorSigns({
  scene,
  doors,
  center,
  radius,
  ceilingY,
  floorY,
  labels = SIGN_LABELS,
  extraLabels = EXTRA_SIGN_LABELS,
  onProjectsPortalEnter,
  onSkillsPortalEnter,
}) {
  const palette = useMemo(() => roomPalette(scene), [scene])

  const layout = useMemo(
    () =>
      // All ray casts run inside this callback, while materials are double-sided
      withDoubleSided(scene, () => {
        const n = doors.length
        if (!n) return []

        const rc = new THREE.Raycaster()
        const origin = new THREE.Vector3()
        const dir = new THREE.Vector3()
        const wallDist = (angle, y) => {
          origin.set(center.x, y, center.z)
          dir.set(Math.cos(angle), 0, Math.sin(angle))
          rc.set(origin, dir)
          const hit = rc.intersectObject(scene, true)[0]
          return hit ? hit.distance : null
        }
        const at = (angle, y, r) => [center.x + Math.cos(angle) * r, y, center.z + Math.sin(angle) * r]
        const isOpen = (d) => d === null || d > radius * GAP_FACTOR

        // Sign slots at each door's angle
        const base = doors.map((d) => {
          const width = d.width
            ? THREE.MathUtils.clamp(d.width * SIGN_WIDTH_FACTOR, 1.8, 5)
            : SIGN_DEFAULT_WIDTH
          const height = width * SIGN_ASPECT
          const y = Math.min(d.top + SIGN_GAP + height / 2, ceilingY - height / 2 - 0.2)
          return { angle: d.angle, y, width }
        })

        // Door signs, plus extra signs exactly midway to the next door sign
        const slots = []
        base.forEach((b, i) => {
          if (!HIDDEN_DOOR_SIGNS.includes(i)) {
            slots.push({ angle: b.angle, y: b.y, width: b.width, label: labels[i] ?? '', phase: i * 1.3 })
          }
          if (!HIDDEN_EXTRA_SIGNS.includes(i)) {
            const next = base[(i + 1) % n]
            let gap = next.angle - b.angle
            if (gap <= 0) gap += TWO_PI
            slots.push({
              angle: b.angle + gap / 2,
              y: (b.y + next.y) / 2,
              width: (b.width + next.width) / 2,
              label: extraLabels[i] ?? '',
              phase: i * 1.3 + 0.65,
            })
          }
        })

        // Final transforms: sign in front of the wall, portal below it
        return slots.map((s) => {
          const height = s.width * SIGN_ASPECT

          const dSign = wallDist(s.angle, s.y)
          const signR = dSign === null ? radius * SIGN_RADIUS_FRACTION : Math.max(dSign - SIGN_WALL_CLEARANCE, 1)

          const portalTop = s.y - height / 2 - PORTAL_GAP
          const portalH = Math.max(portalTop - floorY, 2)
          const portalW = s.width * PORTAL_WIDTH_FACTOR
          const dPortal = wallDist(s.angle, floorY + portalH * 0.5)
          const portalR = isOpen(dPortal)
            ? radius * PORTAL_DOORWAY_FRACTION
            : Math.max(dPortal - PORTAL_WALL_CLEARANCE, 1)

          return {
            sign: {
              position: at(s.angle, s.y, signR),
              lookAt: [center.x, s.y, center.z],
              width: s.width,
              height,
              label: s.label,
              phase: s.phase,
            },
            portal: {
              position: at(s.angle, floorY, portalR),
              lookAt: [center.x, floorY, center.z],
              width: portalW,
              height: portalH,
              phase: s.phase,
              onEnter:
                s.label === 'Projects'
                  ? onProjectsPortalEnter
                  : s.label === 'Skills'
                    ? onSkillsPortalEnter
                    : undefined,
            },
          }
        })
      }),
    [scene, doors, center, radius, ceilingY, floorY, labels, extraLabels, onProjectsPortalEnter],
  )

  return (
    <>
      {layout.map((l, i) => (
        <group key={i}>
          <Sign {...l.sign} />
          <Portal {...l.portal} palette={palette} />
        </group>
      ))}
    </>
  )
}