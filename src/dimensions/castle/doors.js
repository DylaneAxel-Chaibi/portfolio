import * as THREE from 'three'

export const DOOR_COUNT = 5
// Manual override: five angles in degrees, measured around the room center
// (0 = +x axis, 90 = +z axis). Copy them from the [Doors] console log and adjust.
const DOOR_ANGLES_DEG = null
const DOOR_ANGLE_OFFSET_DEG = 0 // fallback only: angle of the first door when doors are evenly spaced
const GAP_FACTOR = 1.12 // a ray is "open" if it travels farther than wall radius * this
const NAME_MERGE_DEG = 15 // door-named meshes closer than this are treated as one door

const TWO_PI = Math.PI * 2
const norm = (a) => ((a % TWO_PI) + TWO_PI) % TWO_PI

// Runs fn with every material double-sided (so inward-facing walls register on rays)
export function withDoubleSided(scene, fn) {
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

// Merges nearby detections (e.g. door + frame) into one door each
function cluster(items) {
  if (!items.length) return []
  const sorted = [...items].sort((a, b) => a.angle - b.angle)
  const gap = THREE.MathUtils.degToRad(NAME_MERGE_DEG)
  const groups = [[sorted[0]]]
  for (let i = 1; i < sorted.length; i++) {
    const g = groups[groups.length - 1]
    if (sorted[i].angle - g[g.length - 1].angle <= gap) g.push(sorted[i])
    else groups.push([sorted[i]])
  }
  if (groups.length > 1) {
    const first = groups[0]
    const last = groups[groups.length - 1]
    if (first[0].angle + TWO_PI - last[last.length - 1].angle <= gap) {
      groups[0] = last.concat(first)
      groups.pop()
    }
  }
  return groups.map((g) => {
    let sx = 0
    let sz = 0
    g.forEach((d) => {
      sx += Math.cos(d.angle)
      sz += Math.sin(d.angle)
    })
    return {
      angle: norm(Math.atan2(sz, sx)),
      top: Math.max(...g.map((d) => d.top)),
      width: Math.max(...g.map((d) => d.width)),
    }
  })
}

// Method 1: objects whose name contains "door"
function fromNames(scene, center) {
  const found = []
  const box = new THREE.Box3()
  const c = new THREE.Vector3()
  const s = new THREE.Vector3()

  const visit = (o) => {
    if (/door/i.test(o.name || '')) {
      box.setFromObject(o)
      if (!box.isEmpty()) {
        box.getCenter(c)
        box.getSize(s)
        found.push({
          angle: norm(Math.atan2(c.z - center.z, c.x - center.x)),
          top: box.max.y,
          width: Math.max(s.x, s.z),
        })
      }
      return
    }
    o.children.forEach(visit)
  }
  visit(scene)
  return cluster(found)
}

// Method 2: openings in the wall, found with horizontal rays from the room center
function fromRays(scene, center, radius, floorY, height) {
  const N = 360
  const rc = new THREE.Raycaster()
  const origin = new THREE.Vector3()
  const dir = new THREE.Vector3()
  const limit = radius * GAP_FACTOR

  const isOpen = (angle, y) => {
    origin.set(center.x, y, center.z)
    dir.set(Math.cos(angle), 0, Math.sin(angle))
    rc.set(origin, dir)
    const hit = rc.intersectObject(scene, true)[0]
    return !hit || hit.distance > limit
  }

  return withDoubleSided(scene, () => {
    const open = new Array(N)
    for (let i = 0; i < N; i++) open[i] = isOpen((i / N) * TWO_PI, floorY + 1.2)

    const start = open.findIndex((o) => !o)
    if (start === -1) return []

    // Contiguous open runs (circular)
    const runs = []
    let cur = null
    for (let k = 1; k <= N; k++) {
      const i = (start + k) % N
      if (open[i]) {
        if (!cur) cur = { from: i, len: 0 }
        cur.len++
      } else if (cur) {
        runs.push(cur)
        cur = null
      }
    }

    return runs
      .filter((r) => r.len >= 4)
      .sort((a, b) => b.len - a.len)
      .slice(0, DOOR_COUNT)
      .map((r) => {
        const mid = (r.from + (r.len - 1) / 2) % N
        const angle = norm((mid / N) * TWO_PI)

        // Doorway top: climb until the opening closes
        let top = floorY + height * 0.55
        let y = floorY + 1.2
        if (isOpen(angle, y)) {
          while (y < floorY + height && isOpen(angle, y)) y += 0.25
          top = y
        }
        return { angle, top, width: (r.len / N) * TWO_PI * radius }
      })
  })
}

// Method 3: evenly spaced doors
function evenly(floorY, height) {
  return Array.from({ length: DOOR_COUNT }, (_, i) => ({
    angle: norm(THREE.MathUtils.degToRad(DOOR_ANGLE_OFFSET_DEG + (i * 360) / DOOR_COUNT)),
    top: floorY + height * 0.55,
    width: null,
  }))
}

export function detectDoors({ scene, center, radius, floorY, height }) {
  let doors = []
  let method = 'manual'

  if (DOOR_ANGLES_DEG) {
    doors = DOOR_ANGLES_DEG.map((deg) => ({
      angle: norm(THREE.MathUtils.degToRad(deg)),
      top: floorY + height * 0.55,
      width: null,
    }))
  } else {
    doors = fromNames(scene, center)
    method = 'door-named meshes'
    if (doors.length !== DOOR_COUNT) {
      doors = fromRays(scene, center, radius, floorY, height)
      method = 'wall openings (rays)'
    }
    if (doors.length !== DOOR_COUNT) {
      doors = evenly(floorY, height)
      method = 'evenly spaced fallback'
    }
  }

  doors.sort((a, b) => a.angle - b.angle)
  console.info(
    `[Doors] method: ${method}; angles (deg):`,
    doors.map((d) => +THREE.MathUtils.radToDeg(d.angle).toFixed(1)),
  )
  return doors
}