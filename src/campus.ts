import * as T from 'three'
import { group, halfPi, Scenery, seeded, sign, tau } from './art.ts'
import { fields } from './fields.ts'
import { awning } from './homes.ts'
import { campus, ground, sites, type Space } from './map.ts'
import { blockwork, bulb, clerestory, flute, glass, metal, shingle } from './materials.ts'
import { sapling, shrub, tuft } from './plants.ts'
import type { Paving } from './roads.ts'
import { cars, parkedCar } from './vehicles.ts'

const spruce = 0x3e6867
const mullion = 0xd0d6d3
const masonry = 0xb29d8a
const pewter = 0x5a6267
const red = 0x9c3a31
const pane = new T.PlaneGeometry()

export function glazing(s: Scenery, x: number, y: number, w: number, h: number, columns: number, rows: number, warm = false) {
  const a = s.at(x, y, .035)
  a.box(0x293e42, 0, 0, .02, w + .16, h + .16, .13)
  a.put(pane, warm ? 0xffefcc : 0x7296a9, 0, 0, .095, w, h, 1, 0, 0, 0, warm ? clerestory : glass)
  for (let i = 0; i <= columns; i++)
    a.box(mullion, w * (i / columns - .5), 0, .14, .078, h + .11, .104, 0, metal)
  for (let j = 0; j <= rows; j++)
    a.box(mullion, 0, h * (j / rows - .5), .14, w + .075, .081, .095, 0, metal)
  a.box(0xe3dfce, 0, -h / 2 - .081, .139, w + .27, .128, .23)
}

function facade(s: Scenery, width: number, height: number, floors: number) {
  const bays = Math.max(2, Math.round(width / 7.1)), span = width / bays
  const trim = s.nearby()
  for (let i = 0; i < bays; i++) {
    const x = (i + .5) * span - width / 2
    for (let j = 0; j < floors; j++) {
      const y = (j + .5) * height / floors
      const offset = (i + j) % 3
      if (j) {
        s.box(offset === 2 ? 0xd1d3cc : 0x7b9393, x, y, .051, span - .038, height / floors, .116, 0, flute)
        trim.box(red, x + span * .36, y - 1.06, .114, span * .17, .34, .08, 0, flute)
      }
      glazing(s.at(x + (offset - 1) * .33, y, j ? .114 : 0), 0, 0, span * .594, 1.67, 3, 1, !offset)
      if (!j && i % 3 !== 1) awning(trim, x, y + 1.27, .55, span * .88, 1.24)
    }
    if (i && i % 2 === 0) trim.put('pillar', 0xa2a8a5, x - span * .5, height / 2, .206, .161, height, .161, 0, 0, 0, metal)
  }
}

function schoolWings(s: Scenery, space: Space, paving: Paving) {
  for (const [key, b] of Object.entries(campus)) {
    const { x, z, width: w, depth: d, angle, base, height: h } = b
    const a = s.at(x, base, z, angle)
    const cs = Math.cos(angle), sn = Math.sin(angle)
    const solid = (u: number, v: number, width: number, depth: number, height: number) =>
      space.block(x + u * cs + v * sn, z - u * sn + v * cs, width, depth, base + height, angle)
    const pitched = key === 'studio' || key === 'annex'
    const low = key === 'office' || pitched
    const wall = key === 'theater' ? 0x526d73 : key === 'academic' ? 0x80989b : spruce
    a.box(masonry, 0, -.56, 0, w, 9.6, d, 0, blockwork)
    a.box(wall, 0, (h + 4.16) / 2, 0, w, h - 4.16, d, 0, flute)
    a.box(0x414d51, 0, h, 0, w + .89, .47, d + .92)
    a.box(low ? 0x888684 : 0xd9dcd9, 0, h + .217, 0, w + .64, .15, d + .69, 0, low ? shingle : flute)
    for (const dir of [-1, 1]) {
      a.box(mullion, 0, h + .248, dir * (d / 2 + .436), w + 1, .21, .154)
      a.box(mullion, dir * (w / 2 + .38), h + .248, 0, .166, .21, d + .95)
      a.box(0xc4bfb0, 0, 4.136, dir * d / 2, w + .189, .154, .202)
    }
    if (!low) {
      for (let u = -w / 2 + 5.4; u < w / 2; u += 5.4)
        a.box(0x979f9e, u, h + .303, 0, .12, .042, d)
      for (let i = -1; i <= 1; i++) {
        const unit = a.at(i * 8.17, h + .289, .82)
        unit.box(0x818a89, 0, .449, 0, 5.65, .89, 3.84, 0, flute)
        unit.box(0xe0e0dd, 0, .96, 0, 5.8, .15, 3.94)
        solid(i * 8.17, .82, 5.8, 3.94, h + 1.33)
        for (const dir of [-1, 1])
          unit.put('pillar', pewter, 1.35 * dir, 1.05, 0, 1.62, .09, 1.62)
      }
    }
    space.block(x, z, w, d, pitched ? u => base + h + 2.91 - Math.abs(u) * 5.04 / w : base + h + .31, angle)
    paving.shade(x, z, w * .76, d * .76, angle, .83)
    const front = a.at(0, 0, d / 2)
    const rear = a.at(0, 0, -d / 2, Math.PI)
    const end = a.at(w / 2, 0, 0, halfPi)
    if (key === 'gym') {
      // Tall stepped shed roofs behind the low, masonry-clad public plaza.
      a.put('box', 0xe1e3df, 0, h + .28, -10, w + 1.7, .36, 22, 0, .091)
      a.box(0xd6d9d2, 0, h + .43, -10.8, w, 1.08, 18.56, 0, flute)
      space.block(x - 10.8 * sn, z - 10.8 * cs, w, 18.56, (_, v) => base + h + Math.max(.97, .53 - .091 * v), angle)
      rear.box(spruce, 7.25, 3.9, 2, 44.5, 7.9, 4.12, 0, flute)
      solid(-7.25, -d / 2 - 2, 44.5, 4.12, 8.8)
      rear.put('box', pewter, 7.25, 8.61, 2.32, 45.36, .28, 6.4, 0, .187, 0, metal)
      rear.box(mullion, 7.25, 7.99, 5.48, 45.46, .27, .2)
      for (let i = 0; i < 3; i++) {
        const u = -6.2 + 13.7 * i, depth = 6.4 + .95 * i, span = 12.73
        const wing = rear.at(u, 0, depth)
        wing.box(masonry, 0, 1, -2.34, span, 4.49, 4.75, 0, blockwork)
        wing.box(0xdadbd0, 0, 4.3, -2.34, span, 2.16, 4.75, 0, flute)
        wing.put('box', 0x687577, 0, 5.52, -1.73, span + .9, .234, 5.73, 0, .135, 0, metal)
        wing.box(mullion, 0, 5.06, 1.13, span + .97, .219, .166)
        for (const dir of [-1, 1])
          wing.put('pillar', mullion, dir * 6.36, 2.57, .163, .149, 5.22, .149, 0, 0, 0, metal)
        if (i !== 1) glazing(wing.at(0, 0, .071), 1.45, 2.37, 6.46, 2.66, 4, 2, i === 0)
        else wing.box(0xc1bbae, -4.22, 1.85, .08, 3.57, 3.67, .14, 0, flute)
        wing.box(0xffda99, -5.19, 4.19, .19, .38, .17, .21, 0, bulb)
        solid(-u, -d / 2 - depth / 2, span, depth, 5.55)
      }
      facade(front, w, 4.12, 1)
      facade(a.at(-w / 2, 0, 0, -halfPi), d, 7.9, 2)
    } else if (key === 'office') {
      facade(front, w - 2, 4.21, 1)
      front.put('box', 0x718185, 0, 5.51, .43, w + .68, .21, 3.52, 0, .17, 0, metal)
      front.box(mullion, 0, 5.19, 2.14, w + .84, .206, .21)
      facade(a.at(-w / 2, 0, 0, -halfPi), d, 4.28, 1)
    } else if (key === 'academic') {
      for (const face of [front, rear]) {
        facade(face, w, 13.42, 3)
        for (const dir of [-1, 1]) {
          const bay = face.at(dir * 21.3, 0, 0)
          bay.box(0x364f57, 0, 7.2, .77, 7.55, 14.62, 1.76, 0, flute)
          glazing(bay.at(0, 0, 1.66), .28, 7.6, 4.91, 12.63, 2, 11, dir === 1)
          bay.box(red, -2.72, 7.6, 1.79, .7, 12.86, .17)
          bay.box(mullion, 0, 14.53, 1, 7.65, .17, 2.23)
        }
      }
      facade(end, d, 13.42, 3)
      a.box(mullion, -2, 15.17, 0, 47.8, 1.26, 13.2, 0, flute)
      solid(-2, 0, 47.8, 13.2, 15.8)
    } else if (key === 'theater' || key === 'commons') {
      facade(front, w, 4.21, 1)
      facade(end, d, 8.7, 2)
      for (const dir of [-1, 1]) {
        const face = front.at(dir * w * .234, 0, 0)
        face.box(0xe1dfd5, 0, h - 1.12, .09, w * .454, 1.57, .19, 0, flute)
        glazing(face, 0, 7.07, w * .385, 3.61, 11, 3, dir === -1)
        face.box(red, w * .203, 7.23, .088, .7, 4.59, .19)
        awning(face, 0, 4.19, .59, w * .398, 1.58)
      }
    } else {
      facade(front, w, 4.88, 1)
      facade(end, d, 4.88, 1)
      facade(rear, w, 4.88, 1)
      a.put('roof', 0x665f5c, 0, h + 1.47, 0, w + 1.16, 2.52, d + 1.14)
      for (const dir of [-1, 1]) {
        const slope = Math.atan(5.04 / w)
        a.put('box', 0xa9a8a1, dir * w / 4, h + 1.57, 0, d + 1.59, .159, (w / 2 + .91) / Math.cos(slope),
          dir * halfPi, slope, 0, shingle)
      }
    }
  }
}

function entrance(root: T.Group, s: Scenery, space: Space, paving: Paving) {
  const { door, angle, width: w } = sites[0]
  const sn = Math.sin(angle), cs = Math.cos(angle)
  const x = door.x - sn * 2, z = door.z - cs * 2, base = campus.gym.base
  const entry = s.at(x, base, z, angle)
  const labels = group(root, x, base, z)
  labels.rotation.y = angle
  entry.box(spruce, 0, 4.31, -5.4, w, 11.32, 10.86, 0, flute)
  entry.box(0xe5e3de, -.33, 10.09, -4.74, w + .99, .29, 12.17)
  entry.box(0x3e5960, 5.94, 5.17, -.253, 4.36, 10.43, 1.57, 0, flute)
  entry.box(red, 3.054, 6.63, .16, 1.39, 6.48, .245)
  entry.box(masonry, 0, 1.44, .031, w, 3.91, .33, 0, blockwork)
  glazing(entry.at(0, 0, .254), -.74, 6.85, 6.28, 5.84, 4, 5, true)
  glazing(entry.at(0, 0, .26), -.74, 1.78, 8.02, 3.18, 8, 1, true)
  for (const dir of [-1, 1]) {
    entry.box(mullion, -.74 + dir * 4.12, 1.9, .626, .21, 3.74, .28, 0, metal)
    entry.box(mullion, -.74 + dir * .19, 1.26, .581, .069, .76, .16, 0, metal)
    entry.box(mullion, -.74 + dir * 1.87, 1.26, .58, .069, .76, .16, 0, metal)
    entry.bar(pewter, [dir * 4.76, 5.55, .13], [dir * 4.76, 3.71, 2.21], .063, metal)
  }
  entry.box(pewter, -.38, 3.51, 1.14, 11.72, .33, 2.89, 0, metal)
  entry.box(0x1e484a, -.38, 3.9, 2.51, 11.65, .91, .19)
  sign(labels, 'WOODINVILLE  HIGH  SCHOOL', -.38, 3.9, 2.613, 11.5, .87, '#1c4143')
  for (let j = -2; j <= 2; j++) entry.box(0xffe2ae, 2.23 * j, 3.333, 1.64, .73, .051, .265, 0, bulb)
  space.block(x - sn * 5.2, z - cs * 5.2, w, 11.34, base + 10.29, angle)
  space.block(x - .38 * cs + 1.14 * sn, z + .38 * sn + 1.14 * cs, 11.72, 2.89, base + 3.68, angle, base + 3.34)
  space.block(x - .38 * cs + 2.51 * sn, z + .38 * sn + 2.51 * cs, 11.65, .19, base + 4.36, angle, base + 3.44)
  paving.pool(door.x, door.z, 10.57)
  for (let k = -1; k <= 1; k++)
    paving.pool(door.x + cs * k * 12, door.z - sn * k * 12, 9.5, .69)
}

function plaza(s: Scenery, space: Space, paving: Paving) {
  const rand = seeded(414)
  const x = -144, z = -403
  const curve = Array.from({ length: 45 }, (_, i) => [x + 12.48 * Math.cos(i * tau / 44), z + 12.48 * Math.sin(i * tau / 44)])
  paving.asphalt(7.3, ...curve)
  paving.asphalt(7.3, [-100, -479], [-114, -444], [-132, -399])
  paving.asphalt(7.3, [-126, -481], [-138, -444], [-155.9, -406.7])
  paving.asphalt(7.5, [-237, -468], [-210, -480], [-110, -481], [-46, -478], [56, -469], [72, -462], [83, -441], [90, -409], [108, -402])
  paving.asphalt(6.8, [-221, -323], [-237, -331], [-247, -323], [-260, -284], [-256, -272], [-234, -270], [-183, -246])
  paving.rect(-149, -374.4, 69, 25.6, 0, .086, 0xf2f0e9, 'concrete')
  paving.rect(-120.5, -390, 12, 32, .024, .083, 0xede9e4, 'concrete')
  for (let i = -9; i <= 9; i++) paving.rect(-149 + i * 3.6, -374.4, .027, 24, 0, .094, 0x928b7a)
  for (let j = -3; j <= 3; j++) paving.rect(-149, -374.4 + j * 3.6, 69, .026, 0, .095, 0x938a80)
  paving.path(3.67, [-191, -334], [-177, -351], [-172, -377], [-149, -385])
  paving.path(3.3, [-60, -320], [-68, -294], [-83, -287], [-116, -302], [-172, -325], [-197, -335], [-179, -380])
  paving.path(4, [-83, -287], [-57, -305], [-49, -333], [-51, -361], [-14, -447], [-19, -466])
  paving.path(3.7, [-115, -412], [-93, -398], [-52, -474], [-23, -466])
  paving.path(3.2, [-245, -345], [-218, -328], [-197, -335])
  paving.path(2.5, [-137, -271], [-122, -291], [-110, -298])
  paving.path(2.9, [-83, -287], [-56, -294], [-38, -282])
  paving.asphalt(6.4, [-161, -254], [-174, -234], [-215, -219], [-235, -186], [-238, -146], [-246, -121], [-249, -96])
  const island = s.at(x, ground(x, z), z)
  island.put(new T.CylinderGeometry(.5, .5, 1, 64), 0x71543c, 0, -.08, 0, 17.8, .4, 17.8)
  for (let j = 0; j < 56; j++) {
    const a = tau * j / 56, b = a + tau / 56
    const edge = (t: number) => {
      const u = x + 8.87 * Math.sin(t), v = z + 8.87 * Math.cos(t)
      return [u, ground(u, v) + .095, v]
    }
    s.bar(0xecbd44, edge(a), edge(b), .248)
    const r = 5.2 + 3 * rand()
    shrub(island, r * Math.sin(a), .14, r * Math.cos(a), .78 + rand() * .86, j % 4 ? 0xd9dc97 : 0xde875b)
  }
  for (const [u, v] of [[-148, -399], [-140, -407], [-175, -384], [-183, -395], [-110, -422],
    [-106, -435], [-101, -446], [-96, -456], [-91, -466], [-189, -326],
    [-77, -116], [-69, -115], [-57, -114], [-48, -114], [-41, -115],
    [2, -401], [19, -400], [41, -399], [61, -398], [74, -401]]) {
    const y = ground(u, v)
    sapling(s.at(u, y, v), 4.27 + rand() * 1.43, rand)
    space.block(u, v, .163, .163, y + 3.68)
    paving.shade(u, v, 2.34, 2.18)
  }
  for (const [u, v] of [[-145, -403], [-122, -416], [-168, -388], [-220, -368], [-182, -241], [10, -424], [57, -424]]) {
    const light = s.at(u, ground(u, v), v)
    light.put('pillar', pewter, 0, 3.37, 0, .143, 6.75, .143)
    light.box(0x293336, 0, 6.8, 0, 2.4, .17, .76)
    for (const dir of [-1, 1]) light.box(0xffdfac, dir * .67, 6.7, 0, .79, .05, .56, 0, bulb)
    paving.pool(u, v, 12)
  }
  for (const [u, v] of [[-159, -382], [-154.4, -381.7]]) {
    const pole = s.at(u, ground(u, v), v)
    pole.put('taper', mullion, 0, 6.7, 0, .151, 13.4, .151, 0, 0, 0, metal)
    pole.put('ball', 0xe0a840, 0, 13.5, 0, .234, .234, .234, 0, 0, 0, metal)
    const flag = pole.at(0, 12.32, 0, .34)
    for (let i = 0; i < 12; i++) {
      const piece = flag.at(.13 + i * .25, -.025 * i, .213 * Math.sin(i * .66), -.47 * Math.cos(i * .66))
      piece.box(i < 4 ? 0x24594e : 0x186451, 0, 0, 0, .294, 1.7, .041)
      piece.box(mullion, 0, -.29 + .08 * i, 0, .293, .27, .056)
    }
  }
  for (const [u, v, a] of [[-164, -381, -.25], [-127, -394, 1.3], [-180, -393, 1.3],
    [-151, -379.3, -.24], [-129.7, -383.2, 1.31], [-52, -339, 1.28]]) {
    const bed = s.at(u, ground(u, v), v, a)
    bed.box(0xc4baa4, 0, .19, 0, 7, .58, 2)
    bed.box(0x735540, 0, .488, 0, 6.68, .05, 1.67)
    for (let j = 0; j < 21; j++) tuft(bed, rand() * 6.45 - 3.21, .49, rand() - .5, .68 + rand() * .58, j % 3 === 0)
    space.block(u, v, 7, 2, ground(u, v) + .5, a)
  }
  for (const [u, v, a] of [[-146, -380.5, -.59], [-131, -388.7, 1.29], [-81, -290, -.46], [-45, -361, 1.09]]) {
    const y = ground(u, v), bench = s.at(u, y, v, a)
    for (const d of [-1, 1]) bench.box(pewter, .86 * d, .317, 0, .11, .47, .57, 0, metal)
    for (let j = -2; j <= 2; j++) bench.box(0x97683e, 0, .562, j * .125, 2.48, .089, .108)
    space.block(u, v, 2.47, .61, y + .61, a)
    paving.shade(u, v, 2.07, 1, a)
  }
  for (const [u, v, a] of [[-56, -327, 1.34], [-40, -370, 1.11], [-26, -394, 1.11],
    [-95, -287, -.47], [-154, -316, -.28], [-179, -378, -.27], [-187, -414, 1.09]]) {
    for (let i = -8; i <= 8; i++) {
      const x = u + i * 1.39 * Math.cos(a), z = v - i * 1.39 * Math.sin(a)
      const y = ground(x, z)
      if (i % 7 === 0) sapling(s.at(x, y, z), 5.18 + rand(), rand)
      else shrub(s, x, y, z, 1.67 + rand() * .62, i % 3 ? 0xb0ce8f : 0xfab678)
      paving.shade(x, z, 1.84, 1.42)
    }
  }
}

function parking(s: Scenery, space: Space, paving: Paving) {
  const rand = seeded(54)
  const lot = (x: number, z: number, angle: number, n: number, rows: number) => {
    const w = 2.76 * n, depth = rows * 17.3
    const at = (u: number, v: number) => [x + u * Math.cos(angle) + v * Math.sin(angle), z - u * Math.sin(angle) + v * Math.cos(angle)]
    paving.asphalt(depth, at(-w / 2 - 2.5, 0), at(w / 2 + 2.5, 0))
    for (let j = 0; j < rows; j++) for (const side of [-1, 1]) {
      const d = (j + .5) * 17.3 - depth / 2 + side * 5.74
      for (let i = 0; i <= n; i++) {
        const [a, b] = at(i * 2.76 - w / 2, d)
        paving.rect(a, b, .109, 5.19, angle, .049, 0xd5d1b8)
        if (!i || rand() > .154) continue
        const [x, z] = at((i - .5) * 2.76 - w / 2, d)
        parkedCar(s, space, paving, { x, z }, angle + (side > 0 ? Math.PI : 0),
          cars[Math.floor(rand() * cars.length)], rand() < .29 ? 'wagon' : 'sedan')
      }
    }
  }
  lot(25, -433, -.027, 28, 3)
  paving.asphalt(6.6, [61, -449], [70, -449], [82, -441])
  paving.asphalt(6.6, [61, -414], [80, -414], [91, -409])
  lot(-213, -406, 1.134, 36, 2)
  paving.asphalt(7.2, [-179, -481], [-193, -450])
  paving.asphalt(7.2, [-234, -361], [-241, -349], [-222, -336], [-221, -323])
  lot(-58, -127, -.087, 14, 1)
  paving.asphalt(6.4, [-42, -126], [-36, -125], [-37, -113], [-38, -99])
  lot(-152, -266, .91, 20, 1)
  paving.asphalt(6.6, [-184, -246], [-163, -253])
  paving.path(3.1, [-133, -289], [-125, -295], [-110, -298])
}

export function highSchool(root: T.Group, s: Scenery, space: Space, paving: Paving) {
  parking(s, space, paving)
  plaza(s, space, paving)
  schoolWings(s, space, paving)
  entrance(root, s, space, paving)
  fields(root, s, space, paving)
}
