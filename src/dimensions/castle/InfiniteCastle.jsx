import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { Physics, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh'
import Player from './components/Player'
import CameraProbe from './components/CameraProbe'
import DoorSigns from './components/DoorSigns'
import { detectDoors } from './doors'

const ROOM_URL = '/models/room.glb'
const ROOM_SCALE = 2.5 // bigger number = bigger room
const SPAWN_XY = [5.12, -3.95] // spawn point [x, y] relative to the room center (same x, y as the debug panel); null = center
const WALK_TARGET_RADIUS_FRACTION = 0.3

// --- Prop removal (keeps the room empty) ---
const REMOVE_PROPS = true
const REMOVE_NAMES = [] // always remove meshes whose name contains any of these, e.g. ['table', 'chair']
const KEEP_NAMES = [] // never touch meshes whose name contains any of these, e.g. ['door', 'wall']
const PROP_MAX_FRACTION = 0.4 // a piece is a prop if its biggest side is under this fraction of the room diameter...
const PROP_MAX_RADIAL = 0.85 // ...and lies fully inside this fraction of the room radius (not touching walls)
const FLAT_RATIO = 0.15 // pieces flatter than this (height / width) are floor/ceiling and are kept

const preparedRoomCache = new WeakMap()

useGLTF.preload(ROOM_URL)

// Runs fn with every material double-sided (so inward-facing walls/floors register on rays)
function withDoubleSided(scene, fn) {
  const restore = []
  scene.traverse((o) => {
    if (o.isMesh) {
      const mats = [].concat(o.material)
      restore.push([mats, mats.map((m) => m.side)])
      mats.forEach((m) => {
        m.side = THREE.DoubleSide
      })
    }
  })
  try {
    return fn()
  } finally {
    restore.forEach(([mats, sides]) =>
      mats.forEach((m, i) => {
        m.side = sides[i]
      }),
    )
  }
}

function accelerateRaycasts(scene) {
  scene.traverse((o) => {
    if (!o.isMesh) return

    if (!o.geometry.boundsTree) {
      o.geometry.boundsTree = new MeshBVH(o.geometry)
    }
    o.raycast = acceleratedRaycast
  })
}

// Measures the room radius by casting horizontal rays from the center and taking the median wall distance
function measureRoom(scene, box) {
  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  const dists = []

  withDoubleSided(scene, () => {
    const rc = new THREE.Raycaster()
    const origin = new THREE.Vector3()
    const dir = new THREE.Vector3()
    for (const t of [0.3, 0.5, 0.7]) {
      origin.set(center.x, box.min.y + size.y * t, center.z)
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2
        dir.set(Math.cos(a), 0, Math.sin(a))
        rc.set(origin, dir)
        const hit = rc.intersectObject(scene, true)[0]
        if (hit) dists.push(hit.distance)
      }
    }
  })

  dists.sort((a, b) => a - b)
  const radius = dists.length ? dists[Math.floor(dists.length / 2)] : Math.min(size.x, size.z) / 2
  return { center, radius }
}

// Splits one mesh into connected pieces and deletes the prop pieces. Returns removed-piece reports.
function pruneMesh(mesh, center, radius) {
  const geo = mesh.geometry
  const pos = geo.attributes.position
  const idx = geo.index
  const n = pos.count
  const triCount = (idx ? idx.count : n) / 3
  const removed = []
  if (triCount === 0) return { removed, empty: true }

  // World-space vertex positions
  const w = new Float32Array(n * 3)
  const v = new THREE.Vector3()
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
    w[i * 3] = v.x
    w[i * 3 + 1] = v.y
    w[i * 3 + 2] = v.z
  }

  // Weld vertices at identical positions so split seams don't cut pieces apart
  geo.computeBoundingBox()
  const diag = geo.boundingBox.getSize(new THREE.Vector3()).length()
  const q = 1 / Math.max(diag * 1e-5, 1e-9)
  const seen = new Map()
  const rep = new Int32Array(n)
  const parent = new Int32Array(n)
  for (let i = 0; i < n; i++) {
    const key = `${Math.round(pos.getX(i) * q)}_${Math.round(pos.getY(i) * q)}_${Math.round(pos.getZ(i) * q)}`
    let r = seen.get(key)
    if (r === undefined) {
      r = i
      seen.set(key, i)
    }
    rep[i] = r
    parent[i] = i
  }

  const find = (a) => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]]
      a = parent[a]
    }
    return a
  }
  const union = (a, b) => {
    a = find(a)
    b = find(b)
    if (a !== b) parent[a] = b
  }
  const vert = (t, k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k)

  for (let t = 0; t < triCount; t++) {
    const a = rep[vert(t, 0)]
    const b = rep[vert(t, 1)]
    const c = rep[vert(t, 2)]
    union(a, b)
    union(b, c)
  }

  // Per-piece world bounds
  const compOf = new Int32Array(triCount)
  const rootToId = new Map()
  const bounds = []
  for (let t = 0; t < triCount; t++) {
    const root = find(rep[vert(t, 0)])
    let id = rootToId.get(root)
    if (id === undefined) {
      id = bounds.length
      rootToId.set(root, id)
      bounds.push({
        minX: Infinity, minY: Infinity, minZ: Infinity,
        maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity,
        prop: false,
      })
    }
    compOf[t] = id
    const b = bounds[id]
    for (let k = 0; k < 3; k++) {
      const vi = vert(t, k) * 3
      const x = w[vi]
      const y = w[vi + 1]
      const z = w[vi + 2]
      if (x < b.minX) b.minX = x
      if (x > b.maxX) b.maxX = x
      if (y < b.minY) b.minY = y
      if (y > b.maxY) b.maxY = y
      if (z < b.minZ) b.minZ = z
      if (z > b.maxZ) b.maxZ = z
    }
  }

  // Classify each piece
  const width = radius * 2
  let propCount = 0
  bounds.forEach((b) => {
    const sx = b.maxX - b.minX
    const sy = b.maxY - b.minY
    const sz = b.maxZ - b.minZ
    const biggest = Math.max(sx, sy, sz)
    const dx = Math.max(Math.abs(b.minX - center.x), Math.abs(b.maxX - center.x))
    const dz = Math.max(Math.abs(b.minZ - center.z), Math.abs(b.maxZ - center.z))
    const far = Math.hypot(dx, dz)
    const flat = sy < FLAT_RATIO * Math.max(sx, sz)

    b.prop = !flat && biggest < width * PROP_MAX_FRACTION && far < radius * PROP_MAX_RADIAL
    if (b.prop) {
      propCount++
      removed.push({
        mesh: mesh.name || '(unnamed)',
        size: `${sx.toFixed(2)} x ${sy.toFixed(2)} x ${sz.toFixed(2)}`,
        farthest: far.toFixed(2),
      })
    }
  })
  if (propCount === 0) return { removed, empty: false }

  // Rebuild the index without the prop triangles (material groups preserved)
  const groups = geo.groups.length
    ? geo.groups
    : [{ start: 0, count: triCount * 3, materialIndex: 0 }]
  const out = []
  const newGroups = []
  for (const g of groups) {
    const begin = out.length
    const t0 = g.start / 3
    const t1 = (g.start + g.count) / 3
    for (let t = t0; t < t1; t++) {
      if (bounds[compOf[t]].prop) continue
      out.push(vert(t, 0), vert(t, 1), vert(t, 2))
    }
    if (out.length > begin) {
      newGroups.push({ start: begin, count: out.length - begin, materialIndex: g.materialIndex })
    }
  }

  if (out.length === 0) return { removed, empty: true }

  const newGeo = geo.clone()
  newGeo.setIndex(new THREE.BufferAttribute(Uint32Array.from(out), 1))
  newGeo.clearGroups()
  if (geo.groups.length) newGroups.forEach((g) => newGeo.addGroup(g.start, g.count, g.materialIndex))
  newGeo.computeBoundingBox()
  newGeo.computeBoundingSphere()
  geo.boundsTree?.dispose()
  mesh.geometry = newGeo

  return { removed, empty: false }
}

// Deletes everything that looks like a prop inside the room
function removeProps(scene, center, radius) {
  const doomed = []
  const report = []

  scene.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return
    const name = (o.name || '').toLowerCase()

    if (REMOVE_NAMES.some((n) => name.includes(n.toLowerCase()))) {
      doomed.push(o)
      report.push({ mesh: o.name || '(unnamed)', size: 'whole mesh', farthest: '-' })
      return
    }
    if (KEEP_NAMES.some((n) => name.includes(n.toLowerCase()))) return

    const { removed, empty } = pruneMesh(o, center, radius)
    report.push(...removed)
    if (empty) doomed.push(o)
  })

  doomed.forEach((o) => o.removeFromParent())

  console.info(`[Room] radius ${radius.toFixed(2)}, removed ${report.length} prop piece(s):`)
  if (report.length) console.table(report.slice(0, 60))
}

// Scales the room, removes props, then finds the center, floor height, and spawn point
// Scales the room, removes props, then finds the center, floor height, and spawn point
function prepareRoom(scene) {
  scene.scale.setScalar(ROOM_SCALE)
  scene.updateMatrixWorld(true)
  accelerateRaycasts(scene)

  const roomBox = new THREE.Box3().setFromObject(scene)
  const size = roomBox.getSize(new THREE.Vector3())
  const { center, radius } = measureRoom(scene, roomBox)

  if (REMOVE_PROPS) {
    removeProps(scene, center, radius)
    scene.updateMatrixWorld(true)
    accelerateRaycasts(scene)
  }

  // Spawn point on the floor plane, relative to the room center
  const sx = center.x + (SPAWN_XY ? SPAWN_XY[0] : 0)
  const sz = center.z + (SPAWN_XY ? SPAWN_XY[1] : 0)

  // Ray straight down at the spawn point to find the floor height there
  const hit = withDoubleSided(scene, () => {
    const rc = new THREE.Raycaster(
      new THREE.Vector3(sx, roomBox.min.y + size.y * 0.5, sz),
      new THREE.Vector3(0, -1, 0),
    )
    return rc.intersectObject(scene, true)[0]
  })

  const floorY = hit ? hit.point.y : roomBox.min.y
  const spawn = [sx, floorY + 1.2, sz]

    // Find the 5 doors (after props are removed) for the signs
  const doors = detectDoors({ scene, center, radius, floorY, height: size.y })

  return { center, size, floorY, spawn, doors, radius, ceilingY: roomBox.max.y }
}

function buildTrimesh(scene) {
  scene.updateMatrixWorld(true)
  const verts = []
  const idx = []
  let offset = 0
  const v = new THREE.Vector3()

  scene.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return
    const pos = o.geometry.attributes.position

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)
      verts.push(v.x, v.y, v.z)
    }

    const index = o.geometry.index
    if (index) {
      for (let i = 0; i < index.count; i++) idx.push(index.getX(i) + offset)
    } else {
      for (let i = 0; i < pos.count; i++) idx.push(i + offset)
    }
    offset += pos.count
  })

  return { vertices: new Float32Array(verts), indices: new Uint32Array(idx) }
}

function prepareRoomAssets(scene) {
  let prepared = preparedRoomCache.get(scene)
  if (!prepared) {
    const room = prepareRoom(scene)
    const collider = buildTrimesh(scene)
    prepared = { room, collider }
    preparedRoomCache.set(scene, prepared)
  }
  return prepared
}

export default function InfiniteCastle({ onProjectsPortalEnter, onSkillsPortalEnter }) {
  const { scene } = useGLTF(ROOM_URL)
  const { room, collider } = useMemo(() => prepareRoomAssets(scene), [scene])
  const [moveTarget, setMoveTarget] = useState(null)

  const handleRoomClick = (event) => {
    event.stopPropagation()
    const targetDistance = Math.hypot(
      event.point.x - room.center.x,
      event.point.z - room.center.z,
    )
    if (targetDistance > room.radius * WALK_TARGET_RADIUS_FRACTION) {
      setMoveTarget(null)
      return
    }
    setMoveTarget({ x: event.point.x, z: event.point.z })
  }

  useEffect(() => {
    scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
  }, [scene])

  const lightY = room.floorY + room.size.y * 0.8

  return (
    <>
      <color attach="background" args={['#0b1020']} />

      <ambientLight intensity={1.0} />
      <hemisphereLight args={['#ffffff', '#445566', 0.9]} />
      <pointLight
        position={[room.center.x, lightY, room.center.z]}
        intensity={1.6}
        decay={0}
        distance={room.size.x * 2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.001}
      />

      {/* Visual room */}
      <primitive object={scene} onClick={handleRoomClick} />

      {/* Debug: feeds the on-screen camera readout */}
      <CameraProbe center={room.center} floorY={room.floorY} />
      {/* Wooden floating signs above each door */}
      <DoorSigns
        scene={scene}
        doors={room.doors}
        center={room.center}
        radius={room.radius}
        ceilingY={room.ceilingY}
        floorY={room.floorY}
        onProjectsPortalEnter={onProjectsPortalEnter}
        onSkillsPortalEnter={onSkillsPortalEnter}
      />
      <Physics gravity={[0, -20, 0]}>
        <RigidBody type="fixed" colliders={false}>
          <TrimeshCollider args={[collider.vertices, collider.indices]} />
        </RigidBody>
        <Player
          spawn={room.spawn}
          moveTarget={moveTarget}
          onMoveTargetClear={() => setMoveTarget(null)}
        />
      </Physics>
    </>
  )

}