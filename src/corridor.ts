import { MathUtils } from 'three'
import type { Point, Space } from './map.ts'

const { lerp, smoothstep } = MathUtils
export const bridge = { x: 288.6, z: -95.1, angle: -Math.atan(.17), width: 26, halfSpan: 38, soffit: -5.76 }
const cs = Math.cos(bridge.angle), sn = Math.sin(bridge.angle)

// Local u is across SR 522; v is distance south along the grade from NE 195th.
export function onHighway(u: number, v: number) {
  return { x: bridge.x + u * cs + v * sn, z: bridge.z - u * sn + v * cs }
}

export function highwayCoordinates({ x, z }: Point) {
  return { u: (x - bridge.x) * cs - (z - bridge.z) * sn, v: (x - bridge.x) * sn + (z - bridge.z) * cs }
}

export const grades = [
  [-540, -5.1], [-330, -4.2], [-165, -3.15], [-38, -3.64], [38, -4.26],
  [161, -7.06], [265, -10.04], [412, -13.21], [530, -14.5],
]

export function highwayHeight(v: number) {
  for (let i = 1; i < grades.length; i++) {
    const [end, b] = grades[i]
    if (v <= end) {
      const [start, a] = grades[i - 1]
      return lerp(a, b, (v - start) / (end - start))
    }
  }
  return grades[grades.length - 1][1]
}

export const ramp = [onHighway(-55, 9), onHighway(-10, -91)]
export const skyway = { ...bridge, name: 'SR 522 Skyway', color: '#ffab71', arrival: onHighway(-3, -60) }
export const crossing = { ...bridge, name: '195th Underpass', color: '#c899ff', arrival: { x: 222, z: -95.3 } }
export const chimes = [0xfa5b68, 0xff952e, 0xffce48, 0x77db7b, 0x35e7e1, 0x6da0ff, 0xe485ff]
  .map((color, i) => ({ x: -590 + i * 5, z: 46, color }))
export const yard = {
  ...chimes[3], key: 'yard', symbol: 'Y', name: 'Musical Yard', color: '#78df91', arrival: { x: -596, z: 46 },
}

export function highwayGround(x: number, z: number, h: number) {
  const { u, v } = highwayCoordinates({ x, z })
  const side = Math.abs(u)
  const top = highwayHeight(v) - .11
  if (side < 26) {
    const road = -11.03 + .012 * (x - bridge.x)
    const bank = lerp(road, top, smoothstep(Math.abs(v), 17, 31))
    h = lerp(bank, h, smoothstep(side, 15, 26))
  }
  // The festival path rises from the west sidewalk and meets the upper road flush.
  if (v > -91 && v < 20 && u < 0) {
    const edge = Math.abs(u + 55 - .45 * (9 - v))
    const path = lerp(-10.18, top, smoothstep(-v, -9, 75))
    h = lerp(path, h, Math.max(smoothstep(edge, 3.4, 10), smoothstep(v, 9, 20)))
  }
  return h
}

export function bridgeCollision(space: Space) {
  const { x, z, angle, width, halfSpan, soffit } = bridge
  space.block(x, z, width, halfSpan * 2, (_, v) => highwayHeight(v), angle, soffit)
  for (const side of [-1, 1]) {
    const rail = onHighway(side * 12.7, 0)
    space.block(rail.x, rail.z, .4, 128, (_, v) => highwayHeight(v) + 1.14, angle, soffit)
    for (const end of [-1, 1]) {
      const foot = onHighway(side * 9.5, end * 14.8)
      space.block(foot.x, foot.z, 1.5, 2.1, soffit, angle)
    }
  }
}

export const woodin = {
  name: 'Woodin Elementary', symbol: 'W', color: '#b6ed69', door: { x: -525.5, z: -10 }, angle: Math.PI / 2,
  clue: 'Talk to the library owl.',
}
export const donuts = {
  name: 'Loop Donuts', symbol: 'D', color: '#ff97ab', door: { x: 377, z: -119 }, angle: 0,
  clue: 'Meet the night baker.',
}

export const schoolBlocks = [
  { x: -565, z: -9, width: 73, depth: 44, base: 29.4, height: 7.5 },
  { x: -573, z: -56.5, width: 33, depth: 31, base: 29.4, height: 5.2 },
  { x: -502, z: 27.5, width: 23, depth: 51, base: 27.8, height: 6.5 },
  { x: -524, z: 45.5, width: 21, depth: 55, base: 27.8, height: 8.2 },
]

// Building masses along Woodinville-Snohomish Road, with fictional tenants.
export const businesses = [
  { x: 377, z: -134, width: 48, depth: 26, angle: 0, height: 7, name: donuts.name },
  { x: 391, z: -235, width: 46, depth: 145, angle: -.093, height: 11, name: 'Honk & Sons' },
  { x: 406, z: -58, width: 17, depth: 22, angle: Math.PI, height: 5.5, name: 'Kite Repair' },
  { x: 367, z: 22, width: 57, depth: 10, angle: 3.11, height: 5, name: 'Wheel Haus' },
  { x: 354, z: 86, width: 90, depth: 22, angle: 3.11, height: 13, name: 'Catnap Inn' },
  { x: 332, z: 179, width: 55, depth: 25, angle: .01, height: 7.5 },
  { x: 341, z: 251, width: 88, depth: 75, angle: 1.55, height: 12 },
  { x: 414, z: -453, width: 48, depth: 21, angle: 0, height: 7 },
  { x: 489, z: -144, width: 15, depth: 39, angle: -.08, height: 5, name: 'The Green Shed' },
  { x: 480, z: 29, width: 29, depth: 16, angle: Math.PI, height: 5 },
  { x: 503, z: -44, width: 18, depth: 44, angle: Math.PI, height: 8 },
  { x: 597, z: 3, width: 59, depth: 51, angle: .78, height: 11 },
  { x: 615, z: 79, width: 107, depth: 40, angle: 0, height: 9 },
  { x: 605, z: 242, width: 89, depth: 90, angle: 0, height: 13 },
  ...[-403, -258, -153].flatMap((z, row) => [544, 619].map((x, col) => ({
    x: row === 2 ? 560 + col * 52 : x, z, width: row === 2 ? 40 : 46, depth: [114, 97, 64][row],
    angle: 0, height: 9 + row, name: ['Cloud Storage', 'Packing Peanuts', 'Tiny Cargo'][row],
  }))),
]
