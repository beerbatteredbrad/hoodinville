import * as T from 'three'
import { group, halfPi, ink, ivory, mint, Scenery, sign } from './art.ts'
import { bridge, bridgeCollision, grades, highwayHeight, onHighway, ramp } from './corridor.ts'
import { ground, type Space } from './map.ts'
import { blockwork, bulb, metal, texture } from './materials.ts'
import type { Paving } from './roads.ts'

const iron = 0x395360
const flags = [0x39e1cc, 0xffb32d, 0xff6b54, 0x9f82ff]

function underpass(labels: T.Group, s: Scenery, space: Space, paving: Paving) {
  const { width, halfSpan, soffit, angle } = bridge
  const road = new T.PlaneGeometry(width, halfSpan * 2).rotateX(-halfPi)
  const { position, uv } = road.attributes
  for (let i = 0; i < position.count; i++) {
    const v = position.getZ(i)
    position.setY(i, highwayHeight(v))
    uv.setXY(i, position.getX(i) / 6, -v / 6)
  }
  road.computeVertexNormals()
  const asphalt = new T.Mesh(road, new T.MeshLambertMaterial({ map: texture('asphalt', 1) }))
  asphalt.receiveShadow = true
  labels.add(asphalt)
  const slope = Math.atan((highwayHeight(-halfSpan) - highwayHeight(halfSpan)) / (2 * halfSpan))
  const span = s.at(0, highwayHeight(0), 0, 0, slope)
  span.box(0x989893, 0, -.4, 0, width, .77, halfSpan * 2)
  for (let i = -5; i <= 5; i++) {
    span.box(iron, i * 2.4, -1.09, 0, .26, .92, 55)
    span.box(0x618084, i * 2.4, -1.51, 0, .68, .14, 55)
  }
  const colors = [0x0a6869, 0x22848a, 0x164e67, 0x242f55]
  for (const side of [-1, 1]) {
    const bank = s.at(0, -11, 18 * side, side === 1 ? Math.PI : 0)
    bank.box(0x888784, 0, 2.5, -2.8, 28, 6.7, 5.6, 0, blockwork)
    const wall = onHighway(0, 20.8 * side)
    space.block(wall.x, wall.z, 28, 5.6, soffit, angle)
    // A school of salmon swims across the retaining walls.
    for (let i = -13; i <= 13; i++) {
      const wave = Math.sin(i * .47) * .69
      bank.box(colors[(i + 13) % 4], i, 2.64, .042, 1.01, 5.48, .12)
      bank.light(mint, i, 2.21 + wave, .113, 1.03, .083, .04)
      if (i % 4) continue
      const fish = bank.at(i, 3.33 + wave, .19, 0, 0, .34 * Math.cos(i * .47))
      fish.put('ball', 0xff7650, 0, 0, 0, 2.21, .86, .15)
      fish.put('cone', ivory, -1.21, 0, 0, .96, .68, .15, 0, 0, -halfPi)
      fish.put('ball', ink, .66, .074, .087, .162, .162, .044)
    }
    for (const x of [-9.5, 9.5]) {
      const pier = s.at(x, -11, side * 14.8)
      pier.box(0xb7b7ac, 0, 2.7, 0, 1.5, 6.4, 2.1)
      pier.box(0x738288, 0, .58, 0, 1.67, 1.5, 2.27)
      pier.box(0xb7b7ac, 0, 5.48, 0, 4.8, .82, 3.2)
    }
    for (const u of [-8.4, -3.6, 3.6, 8.4]) {
      s.box(0xffdb97, u, soffit + .22, side * 6, .33, .14, 1.78, 0, bulb)
      const p = onHighway(u, side * 6)
      paving.shade(p.x, p.z, 9, 12, 0, .32)
      paving.pool(p.x, p.z, 7.5)
    }
    sign(labels, 'SR  522', 13.03 * side, -4.39, 0, 4.2, .92, '#0d544c', '#fffbe5', side * halfPi)
  }
}

export function highway(root: T.Group, s: Scenery, space: Space, paving: Paving) {
  const { x, z, angle, width, halfSpan } = bridge
  const labels = group(root, x, 0, z)
  labels.rotation.y = angle
  const axis = s.at(x, 0, z, angle)
  bridgeCollision(space)
  underpass(labels, axis, space, paving)
  for (let i = 1; i < grades.length; i++) {
    const [start, a] = grades[i - 1], [end, b] = grades[i]
    const run = end - start
    const elevated = start === -halfSpan
    if (!elevated) {
      const first = onHighway(0, start), last = onHighway(0, end)
      paving.asphalt(width, [first.x, first.z], [last.x, last.z])
    }
    const strip = axis.at(0, (a + b) / 2 - (elevated ? 0 : .11), (start + end) / 2, 0, Math.atan2(a - b, run))
    for (const side of [-1, 1]) {
      strip.box(0xf8b82d, side * .36, .025, 0, .17, .03, run + .06)
      strip.box(ivory, side * 9.27, .021, 0, .19, .035, run + .06)
      for (let n = -run / 2 + 4; n < run / 2; n += 10)
        strip.box(ivory, side * 4.83, .025, n, .18, .032, 3.36)
    }
  }
  for (const side of [-1, 1]) {
    for (let v = -64; v < 64; v += 4) {
      const x = side * 12.7, a = highwayHeight(v), b = highwayHeight(v + 4)
      axis.box(iron, x, a + .42, v, .14, 1.37, .15, 0, metal)
      for (const dy of [.39, .98])
        axis.put('box', 0xb9c9bf, x, (a + b) / 2 + dy, v + 2, .19, .27, 4.06, 0, Math.atan2(a - b, 4), 0, metal)
      axis.light(v % 12 ? 0xffc45c : mint, x, a + 1.14, v, .24, .092, .23)
    }
    for (let v = -392; v < 420; v += 48) {
      if (side < 0 && v > -120 && v < -64) continue
      const lamp = axis.at(side * 12.47, highwayHeight(v), v)
      lamp.put('taper', 0x76858a, 0, 4.45, 0, .246, 9.34, .246, 0, 0, 0, metal)
      lamp.bar(iron, [0, 8.5, 0], [-side * 2.8, 9.5, 0], .124)
      lamp.box(iron, -side * 2.95, 9.51, 0, 1.2, .19, .63)
      lamp.light(0xffeda4, -side * 2.95, 9.4, 0, 1.16, .07, .61)
      const p = onHighway(8 * side, v)
      if (Math.abs(v) > halfSpan) paving.pool(p.x, p.z, 11)
      lamp.box(flags[((v + 392) / 48) % 4], -side * .92, 5.89, 0, 1.83, 3.2, .1)
      lamp.light(ivory, -side * .91, 5.47, .075, .77, .21, .08)
    }
  }
  for (const v of [-47, 47]) {
    const h = highwayHeight(v)
    for (const u of [-11.57, 11.57]) axis.put('pillar', iron, u, h + 4, v, .33, 8, .33)
    axis.box(iron, 0, h + 7.34, v, 23.6, .46, .52)
    for (const side of [-1, 1])
      sign(labels, '522    /    SUNDAY ROLL', 0, h + 7.4, v + .31 * side, 13.3, 2.09, '#10574d', '#effbd2', side < 0 ? Math.PI : 0)
    for (let i = -10; i <= 10; i++) {
      const h1 = h + 4.86 + .013 * i * i
      axis.bar(ink, [i, h1 + .31, v], [i + 1, h + 5.17 + .013 * (i + 1) ** 2, v], .047)
      axis.put('cone', flags[(i + 10) % 4], i, h1, v, .7, .85, .18, 0, Math.PI, 0, bulb)
    }
  }
  const [from, to] = ramp
  paving.path(5.8, [from.x, from.z], [to.x, to.z])
  for (let i = 0; i < 20; i++) {
    const t = i / 20, x = from.x + (to.x - from.x) * t, z = from.z + (to.z - from.z) * t
    const h = ground(x, z)
    for (const side of [-1, 1])
      s.put('box', mint, x + side * .39, h + .143, z + side * .29, 1.21, .059, .16, .66 - side * .68, 0, 0, true)
    if (i % 3 === 1) {
      s.box(iron, x - 2.9, h + .32, z - 2, .27, 1.49, .27)
      s.light(0xffc351, x - 2.9, h + 1.12, z - 2, .25, .17, .25)
      paving.pool(x, z, 6)
    }
  }
  const h = ground(228, -103)
  for (const dx of [-2.1, 2.1]) s.box(iron, 228 + dx, h + 1.61, -103, .12, 3.56, .12)
  sign(root, '522  SKYWAY   >', 228, h + 3.14, -103, 5.24, 1.24, '#10574d', '#85ffeb', -.34)
}
