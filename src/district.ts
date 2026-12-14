import * as T from 'three'
import { donut, group, halfPi, ink, ivory, mint, Scenery, seeded, sign } from './art.ts'
import { glazing } from './campus.ts'
import { businesses, chimes, donuts, schoolBlocks, woodin } from './corridor.ts'
import { awning, gable } from './homes.ts'
import { ground, type Space } from './map.ts'
import { blockwork, bulb, cedar, flute, garage, metal } from './materials.ts'
import { evergreen, shrub, tuft } from './plants.ts'
import type { Paving } from './roads.ts'
import { cars, parkedCar } from './vehicles.ts'

const slate = 0x324951
const brick = 0xb56e52
const lime = 0xc7e759
const blue = 0x267aba

function parking(s: Scenery, space: Space, paving: Paving, x: number, z: number, count: number, walkway?: number) {
  paving.asphalt(11, [x - 1.55 * count, z], [x + 1.55 * count, z])
  const rand = seeded(x * z)
  for (let i = 0; i <= count; i++) {
    const u = x + (i - count / 2) * 3.1
    if (walkway !== undefined && Math.abs(u + 1.55 - walkway) < 4) continue
    paving.rect(u, z - 2.5, .104, 5.17, 0, .067, ivory)
    if (i < count && rand() < .59)
      parkedCar(s, space, paving, { x: u + 1.55, z: z - 2.52 }, rand() > .57 ? Math.PI : 0,
        cars[Math.floor(rand() * cars.length)], rand() > .66 ? 'wagon' : 'sedan')
  }
}

function entrance(root: T.Group, s: Scenery, space: Space, paving: Paving, site: typeof woodin, base: number) {
  const { angle, name, color, door } = site
  const x = door.x - 1.9 * Math.sin(angle), z = door.z - 1.9 * Math.cos(angle)
  const a = s.at(x, base, z, angle)
  const labels = group(root, x, base, z)
  labels.rotation.y = angle
  a.box(slate, 0, 2.86, 0, 11, 5.74, 1.41)
  glazing(a.at(0, 0, .74), 0, 1.95, 9.62, 3.64, 8, 2, true)
  for (const side of [-1, 1]) {
    a.box(slate, side * 1.23, 1.58, .95, 2.45, 3.2, .12)
    a.light(0xffefbd, side * 1.23, 1.67, 1.04, 2.19, 2.78, .11)
    a.box(ink, side * .29, 1.56, 1.13, .086, .85, .097)
    a.put('pillar', slate, side * 5.12, 2, 3.3, .22, 4.1, .22, 0, 0, 0, metal)
    a.box(brick, side * 5.12, .52, 3.3, .76, 1.25, .78, 0, blockwork)
  }
  a.box(slate, 0, 4.06, 2.04, 11.43, .39, 4.14, 0, flute)
  a.light(color, 0, 4.14, 4.14, 11.41, .118, .11)
  a.box(slate, 0, 5.03, 3.68, 11.41, 1.63, .58)
  sign(labels, name.toUpperCase(), 0, 5.04, 4, 11.18, 1.45, '#1c3940', color)
  space.block(door.x, door.z, 11.43, 4.23, base + 4.28, angle, base + 3.86)
  paving.pool(door.x, door.z, 8)
}

function playYard(root: T.Group, s: Scenery, space: Space, paving: Paving) {
  paving.rect(-579, 45.8, 68, 58, 0, .067, 0x3e9291)
  paving.rect(-578, 64, 47, 17, 0, .08, 0x376688)
  for (const d of [-1, 1]) {
    paving.rect(-578, 64 + d * 7.35, 44.2, .115, 0, .09, ivory)
    paving.rect(-578 + d * 22, 64, .115, 14.8, 0, .09, ivory)
    const hoop = s.at(-578 + d * 22, 29.4, 64, -d * halfPi)
    hoop.box(slate, 0, 1.73, 0, .16, 3.55, .16)
    hoop.box(ivory, 0, 3.43, .23, 2.03, 1.15, .109)
    hoop.put(new T.TorusGeometry(.39, .044, 6, 24), 0xff5f3b, 0, 3.12, .69, 1, 1, 1, 0, halfPi)
  }
  for (const { x, z, color } of chimes) {
    const y = ground(x, z)
    s.put('pillar', ink, x, y + .075, z, 4.32, .12, 4.32)
    s.put('pillar', color, x, y + .143, z, 3.87, .052, 3.87, 0, 0, 0, bulb)
    s.put('pillar', 0x13315c, x, y + .18, z, 2.96, .036, 2.96)
    s.put('pillar', color, x - .24, y + .21, z + .51, .72, .03, .48, 0, 0, 0, true)
    s.light(color, x + .045, y + .21, z - .094, .144, .03, 1.25)
    s.light(color, x + .34, y + .21, z - .62, .65, .03, .21)
    paving.pool(x, z, 5.1)
  }
  const stage = s.at(-575, 29.4, 31)
  for (const d of [-1, 1]) stage.box(blue, d * 4.4, 1.63, 0, .21, 3.34, .21)
  sign(root, 'STEP ON A NOTE!', -575, 32.3, 31, 9.22, 1.54, '#16417b', '#fcf078')
  for (const x of [-605, -596]) {
    const a = s.at(x, 29.5, 30)
    a.box(blue, 0, 1.6, 0, 3.18, .18, 3.16)
    space.block(x, 30, 3.18, 3.16, 31.2)
    for (const i of [-1, 1]) for (const j of [-1, 1])
      a.put('pillar', lime, 1.4 * i, 1.85, 1.4 * j, .159, 3.93, .159)
    a.put('cone', x === -605 ? lime : 0xff8757, 0, 4.49, 0, 5.11, 1.56, 5.11)
    a.put('box', 0xf4c54a, 0, .88, 3.57, 1.48, .24, 4.77, 0, .35)
    for (const i of [-1, 1]) a.bar(blue, [i * .74, 1.91, 1.42], [i * .74, .34, 5.87], .153)
  }
  for (let i = 0; i < 10; i++) {
    const x = -603.3 + i * .62, y = 30.98 - .51 * Math.sin(Math.PI * i / 9)
    s.box(0xf1a75a, x, y, 30, .58, .135, 1.85)
    for (const d of [-1, 1]) s.bar(lime, [x, y, 30 + d * .88], [x, 32.4, 30 + d * .88], .075)
  }
}

function elementary(root: T.Group, s: Scenery, space: Space, paving: Paving) {
  for (const [i, b] of schoolBlocks.entries()) {
    const { x, z, width: w, depth: d, height: h, base } = b
    const a = s.at(x, base, z)
    const wall = i < 2 ? brick : 0xeed5b8
    a.box(wall, 0, h / 2 - 1.2, 0, w, h + 2.4, d, 0, blockwork)
    a.box(i < 2 ? 0xaba392 : 0xeaeae0, 0, h, 0, w + .9, .36, d + .9, 0, flute)
    space.block(x, z, w, d, base + h + .18)
    paving.shade(x, z, w * .76, d * .83, 0, .82)
    for (const side of [-1, 1]) for (const end of [false, true]) {
      const front = end ? a.at(side * w / 2, 0, 0, side * halfPi) : a.at(0, 0, side * d / 2, side < 0 ? Math.PI : 0)
      const length = end ? d : w, count = Math.max(3, Math.floor(length / 6.3))
      front.box(slate, 0, h - .15, .084, length + .28, .31, .59)
      if (i > 1) front.box(0x386568, 0, h - 1.6, .064, length, 2.83, .18, 0, flute)
      for (let j = 0; j < count; j++) {
        const u = length * ((j + .5) / count - .5)
        for (let k = 0; k < (i === 0 ? 2 : 1); k++) {
          glazing(front.at(u, 0, i > 1 ? .14 : 0), 0, i > 1 ? h - 1.7 : 2.24 + k * 3.32, 4.09, 1.73, 3, 1, (k + j) % 3 === 0)
        }
        front.box(i > 1 ? 0xe2964b : 0xc59376, u - 2.51, h * .48, .16, .29, h * .97, .39, 0, blockwork)
      }
    }
    if (i === 0) {
      // The original building has four pitched wings around a lower central roof.
      for (const dir of [-1, 1]) {
        gable(a.at(0, h + .24, dir * 16, halfPi), 12, w, 2, wall, 0xa4988a, blockwork)
        gable(a.at(dir * 30.5, h + .24, 0), 12, 37, 2, wall, 0xa4988a, blockwork)
        const roof = (u: number) => base + h + 2.36 - Math.abs(u) / 3
        space.block(x, z + dir * 16, 12, w, roof, halfPi)
        space.block(x + dir * 30.5, z, 12, 37, roof)
      }
    } else if (i === 1) {
      gable(a.at(0, h + .23, 0), w, d, 3.6, wall, 0x978b81, blockwork)
      space.block(x, z, w, d, u => base + h + 4 - Math.abs(u) * 7.2 / w)
    }
  }
  entrance(root, s, space, paving, woodin, schoolBlocks[0].base)
  paving.asphalt(8, [-544, -99], [-544, -59], [-538, -48], [-510, -48], [-510, -99])
  paving.asphalt(7, [-510, -50], [-510, -5], [-498, -5], [-498, -50], [-510, -50])
  parking(s, space, paving, -525, -64, 9, -517)
  parking(s, space, paving, -525, -39, 9, -517)
  paving.path(5, [-517, -99.4], [-517, -10], [-528, -10])
  paving.path(3.4, [-517, -10], [-517, 15], [-549, 15], [-549, 46], [-569, 46])
  paving.path(3, [-611, -102], [-611, 23], [-588, 23])
  paving.path(4, [-553, -46], [-553, -31])
  paving.rect(-522, -10, 11, 20, 0, .086, 0xf1e7df, 'concrete')
  const y = ground(-544, -87)
  s.box(brick, -552, y + .69, -87, 12, 2.48, .73, 0, blockwork)
  sign(root, 'WOODIN ELEMENTARY', -552, y + 1.22, -87.39, 11.8, 1.35, '#214d43', '#fff1b8', Math.PI)
  playYard(root, s, space, paving)
}

function eastSide(root: T.Group, s: Scenery, space: Space, paving: Paving) {
  const trim = [0x2b6173, 0x507971, 0xe9a235, 0xcd533b, 0x59466b]
  for (const [i, b] of businesses.entries()) {
    const { x, z, width: w, depth: d, height: h, angle, name } = b
    const base = ground(x, z), color = trim[i % trim.length]
    const a = s.at(x, base, z, angle)
    a.box(i === 0 ? 0xf2aba6 : 0xe3dacc, 0, (h - 6) / 2, 0, w, h + 6, d, 0, blockwork)
    a.box(color, 0, h - 1, 0, w + .21, 2.04, d + .21, 0, flute)
    a.box(0xd7d8d2, 0, h, 0, w + .79, .37, d + .79, 0, flute)
    space.block(x, z, w, d, base + h + .19, angle)
    paving.shade(x, z, .75 * w, .76 * d, angle, .75)
    const bays = Math.max(2, Math.floor(w / 7))
    const face = a.at(0, 0, d / 2)
    for (let j = 0; j < bays; j++) {
      const u = w * ((j + .5) / bays - .5)
      if (i === 0 || i === 4 || j % 4 === 0) {
        glazing(face, u, 2.21, 4.42, 2.83, 3, 2, j % 3 !== 2)
        awning(face, u, 3.98, .7, 5.31, 1.74)
        if (i === 4) for (const level of [6.36, 9.4]) glazing(face, u, level, 3.35, 1.89, 2, 1, j % 3 === 1)
      } else {
        face.box(slate, u, 2.03, .1, 4.93, 4.36, .28)
        face.box(0xd6dddc, u, 1.9, .26, 4.51, 4.02, .17, 0, garage)
        face.box(ivory, u, 4.41, .22, .83, .17, .32, 0, bulb)
      }
    }
    for (const side of [-1, 1]) {
      const wall = a.at(w / 2 * side, 0, 0, halfPi * side)
      for (let j = 4; j < d; j += 8) {
        wall.box(color, j - d / 2, h * .43, .12, .31, h * .97, .37, 0, flute)
        if (h > 6) glazing(wall, j - d / 2 + 1.95, h - 2.31, 2.65, 1.19, 3, 1)
      }
      a.box(slate, side * w / 2, h + .24, 0, .24, .39, d + .66, 0, metal)
      for (let j = 8; j < d; j += 19) {
        const vent = a.at(w * .29 * side, h + .16, j - d / 2)
        vent.box(0x95a2a6, 0, .45, 0, 3.8, .88, 2.24, 0, flute)
        vent.box(0xcad2d4, 0, .92, 0, 4, .12, 2.49)
        vent.put('pillar', slate, 0, 1.04, 0, 1.68, .15, 1.68)
      }
    }
    if (name && i !== 0) {
      const labels = group(root, x, base, z)
      labels.rotation.y = angle
      sign(labels, name.toUpperCase(), 0, h - .89, d / 2 + .17, Math.min(15.4, w - 1), 1.68, '#1c3940')
    }
  }
  const base = ground(donuts.door.x, donuts.door.z)
  entrance(root, s, space, paving, donuts, base)
  const pastry = donut(root, 377, base + 11.55, -120, 3.1)
  s.box(ink, 377, base + 6.41, -121.6, 1.19, 3.48, .89)
  paving.rect(377, -113, 54, 15.8, 0, .082, 0xf6ede4, 'concrete')
  paving.path(5, [377, -95], [377, -115])
  paving.asphalt(11, [417, -95], [417, -153], [338, -153], [338, -113])
  parking(s, space, paving, 394, -104, 7)
  parking(s, space, paving, 360, -104, 7)
  parking(s, space, paving, 360, 54, 20)
  paving.asphalt(8, [360, 54], [422, 54])
  paving.asphalt(14, [485, -95], [517, -112], [651, -111])
  paving.asphalt(11, [442, -202], [653, -207])
  paving.asphalt(11, [448, -333], [654, -332])
  for (const x of [353, 362, 392, 401]) {
    const t = s.at(x, base, -113)
    t.put('pillar', slate, 0, 1.59, 0, .104, 3.12, .104)
    t.put('pillar', ivory, 0, .96, 0, 2.3, .14, 2.3)
    t.put('cone', x % 2 ? 0xf46175 : 0xffc640, 0, 3.26, 0, 4.84, .89, 4.84)
    for (const d of [-1, 1]) t.box(0xc57a56, 0, .47, d * 1.46, 2.24, .66, .47, 0, cedar)
    space.block(x, -113, 2.34, 3.2, base + 1.04)
    paving.pool(x, -113, 5)
  }
  for (const x of [424, 444]) {
    const z = x === 424 ? -105 : -84, y = ground(x, z), side = x === 424 ? 1 : -1
    const light = s.at(x, y, z, halfPi * side)
    light.put('taper', slate, 0, 4, 0, .3, 8.33, .3, 0, 0, 0, metal)
    light.bar(slate, [0, 8.04, 0], [0, 8.04, 15], .193)
    for (const v of [6, 12]) {
      light.box(ink, 0, 7.41, v, .39, 1.64, .62)
      for (let i = 0; i < 3; i++) light.put('pillar', i === 2 ? mint : 0x61413a, .233, 7.91 - i * .48, v,
        .32, .133, .32, 0, 0, halfPi, i === 2)
    }
    sign(root, 'Woodinville Snohomish Rd', x + side * 3.79, y + 6.18, z, 7.6, .82, '#085546', '#fffdf5', -side * halfPi)
  }
  return (time: number) => { pastry.rotation.y = Math.sin(time * .71) * .63 - .23 }
}

export function district(root: T.Group, s: Scenery, space: Space, paving: Paving) {
  elementary(root, s, space, paving)
  const rand = seeded(195)
  for (const [a, b, z] of [[-623, -543, 83], [-625, -570, -86], [338, 416, -315], [326, 396, 35], [510, 687, -190]]) {
    for (let x = a; x < b; x += 5.5 + rand() * 5) {
      const h = ground(x, z)
      evergreen(s.at(x, h, z), 7 + rand() * 14, rand)
      shrub(s, x + 2, h, z + 1, 2.8)
      paving.shade(x, z, 4, 4)
    }
  }
  for (const [x, z] of [[-510, -87], [-510, -76], [-611, -46], [-523, -21], [-522, 3], [369, -113], [385, -113]]) {
    const y = ground(x, z)
    s.box(0x877567, x, y + .4, z, 2.71, .85, 1.6, 0, blockwork)
    shrub(s, x, y + .67, z, 2.83)
    for (const d of [-1, 1]) tuft(s, x + d * .88, y + .79, z + .45, 1.02, true)
  }
  return eastSide(root, s, space, paving)
}
