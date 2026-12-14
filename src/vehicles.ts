import * as T from 'three'
import { halfPi, Scenery } from './art.ts'
import { ground, type Point, type Space } from './map.ts'
import { bulb, glass, metal, paint } from './materials.ts'
import type { Paving } from './roads.ts'

// Cross sections along the wheelbase, from the tailgate to the nose.
function shell(sections: [number, number, number, number][], inset: number) {
  const points: number[] = [], index: number[] = []
  for (const [z, w, low, high] of sections) {
    const profile = [
      [.82, 0], [.959, .084], [.996, .233], [1 - inset * .69, .789], [.982 - inset * .826, .891],
      [.942 - inset, .969], [.782 - inset, .995], [.44, 1],
    ]
    const row = [...profile, ...profile.reverse().map(([x, y]) => [-x, y])]
    const start = points.length / 3
    for (const [x, y] of row) points.push(w * x, low + y * (high - low), z)
    if (start) for (let i = 0; i < row.length; i++) {
      const a = start + i, b = start + (i + 1) % row.length
      index.push(a - row.length, b - row.length, a, a, b - row.length, b)
    }
  }
  const ring = points.length / (sections.length * 3), last = points.length / 3 - ring
  for (let i = 1; i < ring - 1; i++) index.push(0, i + 1, i, last, last + i, last + i + 1)
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  body.setIndex(index)
  body.computeVertexNormals()
  return body
}

const body = shell([
  [-2.31, .74, .43, .96], [-2.23, .936, .32, 1.04], [-1.92, .977, .29, 1.074],
  [-1.27, .985, .28, 1.063], [-.61, .957, .262, 1.046], [.74, .961, .28, 1.019],
  [1.42, .979, .29, .985], [1.97, .955, .29, .914], [2.13, .912, .32, .865],
  [2.235, .819, .35, .825], [2.295, .679, .379, .814], [2.31, .48, .426, .806],
], .037)

function makeCabin(back: number, end: number) {
  const glass = shell([
    [back, .815, .977, 1.061], [end, .907, 1, 1.47],
    [Math.max(end + .25, -.893), .951, 1, 1.57], [.216, .946, .97, 1.56], [.42, .929, .964, 1.48],
    [1.02, .917, .96, 1.135], [1.216, .845, .94, 1.007],
  ], .19)
  return { back, end, glass }
}

const cabins = { sedan: makeCabin(-2.1, -1.32), wagon: makeCabin(-2.1, -1.87), pickup: makeCabin(-1.01, -.838) }
export type Vehicle = keyof typeof cabins
const tire = new T.CylinderGeometry(.5, .5, 1, 24)
const charcoal = 0x171d25
const silver = 0xc8ced5

function wheel(s: Scenery, d: number) {
  const trim = s.nearby()
  s.put(tire, 0x141418, 0, 0, 0, d, .219, d, 0, halfPi)
  trim.put(tire, silver, 0, 0, .113, d * .71, .03, d * .71, 0, halfPi, 0, metal)
  trim.put(tire, 0x31323b, 0, 0, .13, d * .61, .012, d * .61, 0, halfPi)
  for (let i = 0; i < 5; i++)
    trim.put('box', silver, 0, 0, .142, .035, d * .63, .02, 0, 0, i * Math.PI / 5, metal)
  trim.put('pillar', silver, 0, 0, .157, .13, .032, .13, 0, halfPi, 0, metal)
}

function truckBed(s: Scenery, color: number) {
  const trim = s.nearby()
  s.box(charcoal, 0, 1.064, -1.595, 1.77, .05, 1.24)
  s.box(color, 0, .945, -2.242, 1.71, .573, .155, 0, paint)
  trim.box(charcoal, 0, 1.232, -2.246, 1.78, .042, .147)
  trim.box(charcoal, 0, 1.12, -2.326, .319, .093, .031)
  trim.box(silver, 0, .497, -2.331, 1.78, .121, .081, 0, metal)
  for (let i = -5; i <= 5; i++) trim.box(0x363c42, i * .139, 1.089, -1.595, .051, .028, 1.18)
  for (const side of [-1, 1]) {
    s.box(color, side * .85, 1.063, -1.556, .178, .338, 1.269, 0, paint)
    trim.box(charcoal, side * .85, 1.234, -1.556, .179, .043, 1.269)
  }
}

export const cars = [0x405367, 0xced3d7, 0x262e38, 0xf5f4ec, 0x8e3339, 0x989fa1, 0x21465b, 0x374044]

export function parkedCar(s: Scenery, space: Space, paving: Paving, p: Point, yaw: number,
  color: number, model: Vehicle, lightsOn = false) {
  const dh = (dx: number, dz: number) => (ground(p.x + dx, p.z + dz) - ground(p.x - dx, p.z - dz)) / 2
  const pitch = -Math.atan(dh(Math.sin(yaw), Math.cos(yaw)))
  const roll = Math.atan(dh(Math.cos(yaw), -Math.sin(yaw)))
  const floor = ground(p.x, p.z) + .11
  car(s.at(p.x, floor, p.z, yaw, pitch, roll), color, model, lightsOn)
  paving.shade(p.x, p.z, 1.831, 3.59, yaw, .97)
  for (const u of [-.85, .85]) for (const v of [-1.4, 1.4]) {
    const wheel = { x: p.x + u * Math.cos(yaw) + v * Math.sin(yaw), z: p.z - u * Math.sin(yaw) + v * Math.cos(yaw) }
    paving.shade(wheel.x, wheel.z, .49, .81, yaw, .94)
  }
  space.block(p.x, p.z, 2, model === 'wagon' ? 4.91 : 4.64, floor + (model === 'sedan' ? 1.61 : 1.91), yaw)
}

function car(base: Scenery, color: number, model: Vehicle, lightsOn: boolean) {
  const tall = model !== 'sedan', pickup = model === 'pickup'
  const s = base.at(0, tall ? .07 : 0, 0)
  const trim = s.nearby()
  const lights = lightsOn ? bulb : metal
  const cabin = cabins[model]
  const { end } = cabin
  const scale = tall ? 1.35 : .946
  const roof = 1 + .553 * scale
  s.put(body, color, 0, 0, 0, 1, 1, 1, 0, 0, 0, paint)
  s.put(cabin.glass, 0x142637, 0, 1 - scale, 0, 1, scale, 1, 0, 0, 0, glass)
  s.put('round', color, 0, roof, (end + .341) / 2, 1.388, .12, .341 - end, 0, 0, 0, paint)
  s.box(charcoal, 0, .324, 0, 1.76, .206, 4.12)
  s.box(silver, 0, .621, 2.316, .956, .266, .033, 0, metal)
  trim.box(charcoal, 0, .618, 2.34, .918, .22, .026)
  for (let i = 0; i < 5; i++) trim.box(0x566068, 0, .532 + i * .04, 2.36, .906, .014, .022, 0, metal)
  trim.box(0x202127, 0, .407, 2.29, 1.12, .091, .079)
  trim.box(silver, 0, .332, 2.265, 1.281, .038, .093, 0, metal)
  if (pickup) truckBed(s, color)
  else if (model === 'wagon') wheel(s.at(0, .968, -2.429, Math.PI), .778)
  else {
    trim.box(0x24252b, 0, .877, -2.319, .773, .079, .042)
    trim.box(silver, 0, .811, -2.326, .64, .025, .034, 0, metal)
  }
  trim.box(0x262c34, 0, .451, -2.277, 1.62, .125, .094)
  const plate = model === 'wagon' ? .46 : .67
  trim.box(charcoal, 0, plate, -2.32, .437, .194, .043)
  trim.box(0xd7d5cb, 0, plate, -2.35, .389, .15, .024)
  trim.box(0x202328, 0, 1.057, 1.161, 1.58, .031, .046)
  trim.box(0x202328, 0, 1.077, cabin.back - .024, 1.56, .036, .048)
  trim.box(0xd4200a, 0, roof - .045, end - .093, .53, .034, .079, 0, lights)
  for (const side of [-1, 1]) {
    const pillar = (start: number, finish: number, width: number, tint: number) => {
      const dx = -side * .206, dz = finish - start, dy = roof - 1.01
      trim.put('box', tint, side * .795, 1.006 + dy * .5, (start + finish) / 2, width, Math.hypot(dx, dy, dz),
        .078, Math.atan2(dx, dz), Math.atan2(Math.hypot(dx, dz), dy), 0, paint)
    }
    pillar(1.22, .314, .092, color)
    pillar(cabin.back - .026, end, .156, color)
    pillar(-.446, -.43, .127, charcoal)
    trim.put('box', color, side * .713, roof - .026, (.259 + end) * .5, .071, .078, .32 - end, 0, 0, 0, paint)
    trim.put('box', silver, side * .937, 1.039, pickup ? .1 : -.38, .028, .032, pickup ? 2.1 : 3.03, 0, .021, 0, metal)
    if (model === 'wagon') trim.box(charcoal, side * .59, roof + .099, -.72, .065, .068, 2.15)
    trim.box(charcoal, side * .965, .657, -.46, .026, .66, .017)
    trim.box(charcoal, side * .946, .34, 0, .05, .11, 2.81)
    trim.box(silver, side * .978, .87, -.272, .04, .052, .24, 0, metal)
    if (!pickup) trim.box(silver, side * .993, .914, -1.36, .04, .05, .24, 0, metal)
    trim.put('round', color, side * .994, 1.099, .709, .26, .139, .173, 0, 0, 0, paint)
    const front = trim.at(side * .663, .689, 2.28, side * .459)
    front.box(charcoal, 0, 0, 0, .42, .163, .108)
    front.box(0xfff4d9, 0, .048, .063, .392, .035, .021, 0, lights)
    front.box(0xfff3dd, -side * .067, -.016, .064, .124, .065, .019, 0, lights)
    front.box(0xff8512, side * .183, 0, .061, .028, .134, .032, 0, lights)
    front.box(charcoal, 0, -.235, .022, .257, .106, .033)
    front.box(silver, 0, -.222, .044, .196, .033, .018, 0, metal)
    if (pickup) {
      const tail = trim.at(side * .801, .919, -2.289)
      tail.box(0x571315, 0, 0, 0, .187, .513, .117)
      for (const y of [-.151, .151]) tail.box(0xd72a1e, 0, y, -.063, .151, .169, .026, 0, lights)
      tail.box(silver, 0, 0, -.063, .151, .086, .026, 0, metal)
    } else {
      const back = trim.at(side * .65, .878, -2.288, -side * .257)
      back.box(0x5d1112, 0, 0, 0, .536, .157, .118)
      back.box(0xef2e15, 0, .028, -.063, .49, .051, .022, 0, lights)
      back.box(0xbd160c, .037 * side, -.039, -.067, .347, .035, .023, 0, lights)
      back.box(silver, 0, -.499, -.023, .18, .079, .115, 0, metal)
    }
    for (const z of [-1.4, 1.406]) {
      const d = tall ? .843 : .73
      const y = d / 2 - (tall ? .069 : 0)
      wheel(s.at(side * .917, y, z, side * halfPi), d)
    }
  }
}
