import { MathUtils, Vector3 } from 'three'
import { crossing, donuts, highwayGround, skyway, woodin, yard } from './corridor.ts'
import ridge from './ridge.json' with { type: 'json' }

export interface Point { x: number; z: number }
export interface Bounds { west: number; east: number; north: number; south: number }

export const bounds: Bounds = { west: -682, east: 704, north: -491, south: 327 }
export const terrain = {
  west: ridge.x0, north: ridge.z0,
  width: (ridge.centimeters[0].length - 1) * ridge.step, depth: (ridge.centimeters.length - 1) * ridge.step,
}
export const start = { x: 11, z: -35.6, yaw: Math.PI / 2 }
export const circuit = ridge.loop
export const streets = [...ridge.roads, ...circuit]
export type Street = typeof streets[number]
export const { trees, curbs, pond, water } = ridge
const [x, z, radius, island] = ridge.turn
export const turnaround = { x, z, radius, island }
// Local metres, with +Z in each house's coordinate system pointing out of the facade.
export const houses = ridge.houses.map(([x, z, width, depth, angle, peak]) =>
  ({ x, z, width, depth, angle, peak }))
export type House = typeof houses[number]

export function pavement(street: Street) {
  return [3.75, 5.05, 1.7, 2.72][street.kind]
}

export const rotary = {
  name: 'Rotary Skate Park', color: '#98e2ff', x: 180, z: -142,
  arrival: { x: 162.4, z: -145.6 },
}
export const stops = [
  { ...rotary, key: 'park', symbol: 'S' },
  yard,
  { ...crossing, key: 'crossing', symbol: 'U' },
  { ...skyway, key: 'skyway', symbol: 'R' },
]
export const track = { x: -121.5, z: -191.5, angle: -.659, straight: 96, radius: 43.4 }
export const campus = {
  gym:      { x: -163, z: -350, width: 59, depth: 41, angle: -.252, base: 17, height: 11.4 },
  office:   { x: -113, z: -381, width: 44, depth: 23, angle: -1.83, base: 17, height: 5.35 },
  commons:  { x: -93, z: -361, width: 56, depth: 46, angle: -.314, base: 12, height: 11.5 },
  theater:  { x: -106, z: -327, width: 76, depth: 37, angle: -.46, base: 12, height: 13.8 },
  academic: { x: -56, z: -421, width: 93, depth: 36, angle: 1.09, base: 12, height: 14.1 },
  studio:   { x: -194, z: -285, width: 43, depth: 46, angle: -.434, base: 19.6, height: 6.4 },
  annex:    { x: -155, z: -442, width: 29, depth: 23, angle: -.47, base: 19.4, height: 7.4 },
}

export const sites = [
  {
    name: 'Woodinville High', symbol: 'H', door: { x: -135, z: -372 }, width: 16, angle: -2.59,
    rift: 'Sunspire', gate: { x: 62, z: -35.6 }, facing: -Math.PI / 2,
    color: '#4fffe3', duck: { x: 7.9, z: -7.7 }, find: 'The varsity duck', clue: 'Check the far bleachers.',
  },
  {
    name: 'Comet Coffee', symbol: 'C', door: { x: -310, z: -115 }, width: 23, angle: 0,
    rift: 'Starfall', gate: { x: -310, z: -96.2 }, facing: Math.PI / 2,
    color: '#ffb849', duck: { x: -8.1, z: -4.5 }, find: 'The espresso duck', clue: 'Look past the pastry counter.',
  },
  {
    name: 'Afterglow Arcade', symbol: 'A', door: { x: -60, z: 127 }, width: 26, angle: 0,
    rift: 'Moonwake', gate: { x: -150, z: 200.7 }, facing: Math.PI / 2,
    color: '#ff83cc', duck: { x: 6, z: -8.4 }, find: 'The pixel duck', clue: 'Try the back row of games.',
  },
]
export const venues: (typeof sites[number] | typeof woodin)[] = [...sites, woodin, donuts]
export const portals = [
  { name: 'Creek Clash', rival: 'Cinder', x: 38, z: -32.15, angle: -1.83, color: '#ff7952' },
  { name: 'Rail Jam', rival: 'Switch', x: 145.5, z: -147.8, angle: 1.33, color: '#c4f75a' },
  { name: 'Neon Skyline', rival: 'Vesper', x: -98, z: 145, angle: 2.38, color: '#ce8bff' },
].map((p, index) => ({ ...p, index, gate: true }))
const landmarks = venues.flatMap((s, index) => {
  const door = { ...s.door, name: s.name, index, gate: false, angle: s.angle, color: s.color }
  return 'gate' in s ? [{ ...s.gate, name: s.rift, index, gate: true, angle: s.facing, color: s.color }, door] : [door]
})
export const spots = [...landmarks, ...portals]
export type Spot = typeof spots[number]
export const exit = { x: 0, z: 10 }
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const bearing = (from: Point, to: Point) => Math.atan2(to.x - from.x, from.z - to.z)
export const { clamp, lerp } = MathUtils

function relief(x: number, z: number) {
  const grid = ridge.centimeters
  const u = clamp((x - ridge.x0) / ridge.step, 0, grid[0].length - 1.001)
  const v = clamp((z - ridge.z0) / ridge.step, 0, grid.length - 1.001)
  const i = Math.floor(u), j = Math.floor(v)
  const row = (n: number) => lerp(grid[n][i], grid[n][i + 1], u - i)
  return lerp(row(j), row(j + 1), v - j) / 100
}

const pads = sites.slice(1).map(({ door, width }) => ({
  x: door.x, z: door.z - 9, half: width / 2 + 2, height: relief(door.x, door.z),
}))

// The four-metre DEM smooths over the park. Reconstruct the banks and hips from
// finer lidar cross sections, sharing the surface with movement and the camera.
export function skateEdge(x: number, z: number) {
  const north = -150 - MathUtils.smoothstep(x, 173, 177) * 2.55 - MathUtils.smoothstep(x, 184, 191) * 3.2
  const corner = Math.hypot(Math.max(0, x - 192), Math.min(0, z + 148.5)) - 7.25
  return Math.max(161 - x, x - 199.25, north - z, z + 131.5 - (x - 161) * .063 + Math.max(0, x - 195) * 2, corner)
}

function skateHeight(x: number, z: number) {
  const ramp = (v: number) => clamp(v, 0, 1)
  const quarter = (v: number) => 1 - Math.sqrt(1 - ramp(v) ** 2)
  const high = MathUtils.smoothstep(-z, 142, 144.5)
  const bank = ramp((169.1 + high - x) / 3.5)
  const west = lerp(bank, quarter((169.2 - x) / 2.25), MathUtils.smoothstep(-z, 147, 149))
  const stairs = (ramp((-z - 142) * 4) + ramp((-z - 142.75) * 4) + ramp((-z - 143.5) * 4)) / 3
  const deck = x >= 162 && x <= 165 ? stairs : high
  const lip = Math.hypot(Math.max(0, x - 192), Math.min(0, z + 148.5))
  const bowl = quarter((lip - 3.35) / 2.03) * (1.16 + .73 * MathUtils.smoothstep(x, 192, 194)) *
    MathUtils.smoothstep(-z, 146.2, 148.6)
  const east = ramp((x - 187.6) / 2.96) * ramp((z + 147.8) / 2.65)
  const hip = Math.min(ramp((x - 174.6) / 3), ramp((182.65 - x) / 3.09), ramp((-z - 143.1) / 1.98))
  const spine = hip * (.61 + .55 * ramp((-z - 149.9) / 1.31))
  const pad = .49 * Math.min(ramp((x - 173.7) / 2.33), ramp((182.3 - x) / 2.36), ramp((z + 141.8) / 1.91))
  return -8.22 + Math.max(west * (1 + .61 * deck), bowl, .95 * east, spine, pad)
}

export function ground(x: number, z: number) {
  const h = relief(x, z)
  if (x > 156 && x < 204 && z > -161 && z < -124) {
    const edge = skateEdge(x, z)
    if (edge < 4) return lerp(skateHeight(x, z), h, MathUtils.smoothstep(edge, 0, 4))
  }
  if (x > 190 && x < 450) {
    if (x > 339 && z > -162 && z < -99) {
      const edge = Math.max(Math.abs(x - donuts.door.x) - 27, Math.abs(z + 131) - 20)
      return lerp(-7.86, h, MathUtils.smoothstep(edge, 0, 11))
    }
    return highwayGround(x, z, h)
  }
  if (x < -468 && z > -99 && z < 100) {
    const school = Math.max(Math.abs(x + 563) - 43, Math.abs(z + 31) - 45)
    const gym = Math.max(Math.abs(x + 513) - 25, Math.abs(z - 41) - 37)
    const play = Math.max(Math.abs(x + 581) - 37, Math.abs(z - 47) - 30)
    const upper = lerp(29.4, h, MathUtils.smoothstep(Math.min(school, play), 0, 13))
    return lerp(27.8, upper, MathUtils.smoothstep(gym, 0, 10))
  }
  if (z < -104 && x < -42 && x > -202 && z > -280) {
    const dx = x - track.x, dz = z - track.z
    const u = dx * Math.cos(track.angle) - dz * Math.sin(track.angle)
    const v = dx * Math.sin(track.angle) + dz * Math.cos(track.angle)
    const edge = Math.hypot(u, Math.max(0, Math.abs(v) - track.straight / 2)) - track.radius
    if (edge < 5) return lerp(7.14, h, MathUtils.smoothstep(edge, 0, 5))
  }
  if (z < -335 && z > -433 && x > -200 && x < -100) {
    const edge = Math.max(Math.abs(x + 150) - 29, Math.abs(z + 388) - 25)
    return lerp(campus.gym.base, h, MathUtils.smoothstep(edge, 0, 12))
  }
  for (const pad of pads) {
    const edge = Math.max(Math.abs(x - pad.x) - pad.half, Math.abs(z - pad.z) - 13)
    if (edge < 9) return lerp(pad.height, h, MathUtils.smoothstep(edge, 0, 9))
  }
  return h
}

export function treesAt(x: number, z: number) {
  const cell = ridge.canopyStep
  const count = ridge.canopy[Math.floor((z - ridge.z0) / cell)]?.[Math.floor((x - ridge.x0) / cell)] ?? 18
  return clamp(count / 12, 0, 1)
}

export const segments = streets.flatMap(street => street.points.slice(1).map(([x, z], i) => {
  const [a, b] = street.points[i]
  const dx = x - a, dz = z - b
  return { street, a, b, dx, dz, length: Math.hypot(dx, dz) }
}))

export function nearestStreet(x: number, z: number) {
  let best = Infinity, road = streets[0]
  for (const { street, a, b, dx, dz, length } of segments) {
    const t = clamp(((x - a) * dx + (z - b) * dz) / (length * length), 0, 1)
    const d = (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2
    if (d < best) { best = d; road = street }
  }
  return { road, distance: Math.sqrt(best) }
}

export interface Driveway { length: number; direction: number; skew: number }

// Project toward the curb in front of a garage, penalizing sideways travel.
// The nearest centerline may be behind the house or across the planted island.
export function curbAccess(p: Point, angle: number) {
  const sin = Math.sin(angle), cos = Math.cos(angle)
  let best = Infinity, drive: Driveway | undefined
  for (const loop of curbs) for (let i = 0; i < loop.length; i++) {
    const [x, z] = loop[i]
    const dx = x - p.x, dz = z - p.z
    if (Math.abs(dx) > 32 || Math.abs(dz) > 32) continue
    const [a, b] = loop[(i + 1) % loop.length]
    const ux = a - x, uz = b - z
    if (dx * uz - dz * ux <= 0) continue
    const u = dx * cos - dz * sin, v = dx * sin + dz * cos
    const du = ux * cos - uz * sin, dv = ux * sin + uz * cos
    const t = clamp(-(5 * du * u + dv * v) / (5 * du * du + dv * dv), 0, 1)
    const side = u + t * du, ahead = v + t * dv
    const score = 5 * side * side + ahead * ahead
    if (ahead < 1 || ahead < Math.abs(side) * .78 || score >= best) continue
    const length = Math.hypot(side, ahead)
    if (length > 32) continue
    const direction = angle + Math.atan2(side, ahead)
    const nx = Math.sin(direction), nz = Math.cos(direction)
    // Each metre across the apron advances this far along the drive at the curb.
    const skew = (ux * nx + uz * nz) / (ux * nz - uz * nx)
    drive = { length, direction, skew }
    best = score
  }
  return drive
}

type Roof = number | ((u: number, v: number) => number)
interface Block {
  x: number; z: number; w: number; d: number; top: Roof; bottom: number; cos: number; sin: number
}

function topAt(b: Block, u: number, v: number) {
  return typeof b.top === 'number' ? b.top : b.top(u, v)
}

// The same oriented footprints keep both the runner and the follow camera out of walls.
export class Space {
  private cells = new Map<number, Block[]>()
  readonly limits: Bounds
  readonly floor: (x: number, z: number) => number

  constructor(limits: Bounds, floor: (x: number, z: number) => number = () => 0) {
    this.limits = limits
    this.floor = floor
  }

  block(x: number, z: number, width: number, depth: number, top: Roof, angle = 0, bottom = -Infinity) {
    const b = { x, z, w: width / 2, d: depth / 2, top, bottom, cos: Math.cos(angle), sin: Math.sin(angle) }
    const r = Math.hypot(b.w, b.d) + 1
    for (let i = Math.floor((x - r) / 16); i <= Math.floor((x + r) / 16); i++) {
      for (let j = Math.floor((z - r) / 16); j <= Math.floor((z + r) / 16); j++) {
        const key = i * 1024 + j
        if (!this.cells.has(key)) this.cells.set(key, [])
        this.cells.get(key)!.push(b)
      }
    }
  }

  private nearby(x: number, z: number) {
    return this.cells.get(Math.floor(x / 16) * 1024 + Math.floor(z / 16)) ?? []
  }

  resolve(p: Vector3, radius = .42, height = 2.12) {
    const { west, east, north, south } = this.limits
    p.x = clamp(p.x, west + radius, east - radius)
    p.z = clamp(p.z, north + radius, south - radius)
    let floor = -Infinity, ceiling = Infinity
    for (const b of this.nearby(p.x, p.z)) {
      const u = (p.x - b.x) * b.cos - (p.z - b.z) * b.sin
      const v = (p.x - b.x) * b.sin + (p.z - b.z) * b.cos
      const du = b.w + radius - Math.abs(u), dv = b.d + radius - Math.abs(v)
      if (du <= 0 || dv <= 0) continue
      const top = topAt(b, u, v)
      if (p.y <= b.bottom - height) {
        ceiling = Math.min(ceiling, b.bottom - height)
      } else if (p.y >= top - (typeof b.top === 'number' ? .08 : .22)) {
        floor = Math.max(floor, top)
      } else if (du < dv) {
        const shift = u < 0 ? -du : du
        p.x += shift * b.cos
        p.z -= shift * b.sin
      } else {
        const shift = v < 0 ? -dv : dv
        p.x += shift * b.sin
        p.z += shift * b.cos
      }
    }
    return { floor: Math.max(floor, this.floor(p.x, p.z)), ceiling }
  }

  camera(from: Vector3, target: Vector3) {
    const { west, east, north, south } = this.limits
    const n = Math.ceil(from.distanceTo(target) / 0.15)
    const p = new Vector3()
    for (let i = 1; i <= n; i++) {
      p.lerpVectors(from, target, i / n)
      const { x, y, z } = p
      if (x < west + 0.15 || x > east - 0.15 || z < north + 0.15 || z > south - 0.15 ||
          y < this.floor(x, z) + .16 || this.nearby(x, z).some(b => {
            const u = (x - b.x) * b.cos - (z - b.z) * b.sin
            const v = (x - b.x) * b.sin + (z - b.z) * b.cos
            return Math.abs(u) < b.w + .18 && Math.abs(v) < b.d + .18 &&
              y > b.bottom - .15 && y < topAt(b, u, v) + .15
          })) {
        target.lerp(from, 1 - (i - 1) / n)
        break
      }
    }
  }
}
