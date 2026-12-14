import * as T from 'three'
import { halfPi, Scenery, sign } from './art.ts'
import { ground, track, type Space } from './map.ts'
import { bulb, halo, metal, texture } from './materials.ts'
import type { Paving } from './roads.ts'

const aluminum = 0xc5cacc
const pine = 0x164e40
const steel = 0x424d52
const white = 0xeff1da
const flare = new T.PlaneGeometry()

function pitch(root: T.Group, paving: Paving, name: string, x: number, z: number, w: number, d: number, angle = 0) {
  const geo = new T.PlaneGeometry(w, d, w, d).rotateX(-halfPi).rotateY(angle).translate(x, 0, z)
  const p = geo.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)) + .085)
  geo.computeVertexNormals()
  const map = texture(name)
  map.anisotropy = 8
  paving.surface(root, geo, new T.MeshLambertMaterial({ map, alphaTest: .45 }))
}

function light(s: Scenery, space: Space, paving: Paving, x: number, z: number, angle: number, height = 19) {
  const y = ground(x, z)
  const mast = s.at(x, y, z, angle)
  mast.put('taper', aluminum, 0, height / 2, 0, .39, height + .1, .39, 0, 0, 0, metal)
  mast.put('pillar', 0x948974, 0, .42, 0, .68, 1, .68)
  for (const j of [0, 1]) {
    mast.box(steel, 0, height - j * .63, .14, 3.67, .16, .17)
    for (let i = -2; i <= 2; i++) {
      const lamp = mast.at(i * .739, height - j * .63, .47, -.12 * i, .55 + j * .21)
      lamp.put('taper', 0x65717a, 0, 0, 0, .66, .51, .66, 0, -halfPi, 0, metal)
      lamp.put('pillar', 0xffeed5, 0, 0, .257, .57, .028, .57, 0, halfPi, 0, bulb)
    }
  }
  mast.put(flare, 0xd6edff, 0, height - .3, .97, 9.7, 7.9, 1, 0, 0, 0, halo)
  paving.pool(x + Math.sin(angle) * 20, z + Math.cos(angle) * 20, 46, .76)
  space.block(x, z, .54, .54, y + height)
}

function stadium(root: T.Group, s: Scenery, space: Space, paving: Paving) {
  const { x, z, angle } = track
  pitch(root, paving, 'track', x, z, 90, 186, angle)
  const cs = Math.cos(angle), sn = Math.sin(angle)
  const field = s.at(x, ground(x, z) + .09, z, angle)
  const gold = 0xffbf31
  const path: number[][] = []
  for (const side of [-1, 1]) for (let i = 0; i <= 40; i++) {
    const a = Math.PI * i / 40
    const u = side * (track.radius + 1.64) * Math.cos(a)
    const v = side * (track.straight / 2 + (track.radius + 1.64) * Math.sin(a))
    path.push([x + u * cs + v * sn, z - u * sn + v * cs])
  }
  paving.path(2.95, ...path, path[0])
  for (const side of [-1, 1]) {
    const goal = field.at(0, 0, side * 55)
    goal.bar(gold, [0, 0, 0], [0, 3.04, 0], .154)
    goal.bar(gold, [-3, 3.04, 0], [3, 3.04, 0], .139)
    for (const k of [-1, 1]) {
      goal.bar(gold, [3 * k, 3, 0], [3 * k, 9.4, 0], .103)
      goal.box(0xf5502b, 3 * k + .25, 9.31, 0, .52, .19, .045)
      field.box(0xff671b, k * 24.5, .23, side * 54.9, .14, .48, .14)
      field.box(white, k * 27.5, .49, side * 13, 1, .15, 11.4)
      for (const o of [-4.9, 0, 4.9])
        field.box(steel, k * 27.5, .24, side * 13 + o, .82, .49, .14)
    }
    goal.put('pillar', pine, 0, .91, 0, .52, 1.83, .52)
    for (const v of [-38, 37])
      light(s, space, paving, x + 47 * side * cs + v * sn, z - 47 * side * sn + v * cs, angle - side * halfPi, 23)
    const a = angle - side * halfPi
    const u = x + side * 46.2 * cs, v = z - side * 46.2 * sn
    const base = ground(u, v) + .11
    const seats = s.at(u, base, v, a)
    paving.rect(u, v, 32.4, 5.3, a, .065, 0xb9b6aa, 'concrete')
    for (let j = 0; j < 7; j++) {
      const h = .43 + j * .305, d = 1.89 - j * .65
      seats.box(steel, 0, h - .207, d, 30, .115, .65)
      for (const k of [-1, 1])
        seats.box(j === 6 ? pine : aluminum, k * 7.76, h, d + .16, 14.4, .128, .43, 0, metal)
      for (let i = -14; i <= 14; i += 4)
        seats.box(steel, i, h / 2 - 1.75, d, .103, h + 3.5, .104)
    }
    for (let i = -15; i <= 15; i += 2)
      seats.box(steel, i, 2.69, -2.52, .064, 1.27, .064)
    for (const h of [2.71, 3.31]) seats.box(aluminum, 0, h, -2.52, 30.2, .075, .075)
    space.block(u, v, 30, 4.6, base + 2.3, a)
    paving.shade(u, v, 23, 5.5, a, .89)
  }
  const u = x - 75 * sn, v = z - 75 * cs
  const board = s.at(u, 7.24, v, angle)
  for (const k of [-1, 1]) board.box(steel, 4 * k, 3, 0, .35, 6, .33)
  board.box(pine, 0, 5.83, 0, 11.56, 4.52, .51)
  board.box(white, 0, 8.12, 0, 11.71, .14, .64)
  sign(root, 'WOODINVILLE   FALCONS', u + sn * .27, 14.39, v + cs * .27, 11.17, 1.5, '#11483f', '#eeeedd', angle)
  sign(root, '08     19 : 03     08', u + sn * .27, 12.4, v + cs * .27, 10.98, 2.23, '#182b32', '#ffb139', angle)
}

const net = new T.MeshLambertMaterial({ color: 0x122f2b, transparent: true, opacity: .46, side: T.DoubleSide })

function fence(s: Scenery, space: Space, x: number, z: number, u: number, v: number, height: number, fabric: boolean) {
  const length = Math.hypot(u - x, v - z), n = Math.ceil(length / 3.4)
  const angle = Math.atan2(z - v, u - x)
  for (let i = 0; i <= n; i++) {
    const a = x + (u - x) * i / n, b = z + (v - z) * i / n
    const y = ground(a, b)
    s.put('pillar', steel, a, y + height / 2, b, .09, height + .28, .09)
    if (!i) continue
    const dx = (u - x) / n, dz = (v - z) / n
    const h = ground(a - dx, b - dz)
    s.bar(fabric ? white : steel, [a, y + height, b], [a - dx, h + height, b - dz], .09)
    const center = s.at(a - dx / 2, (y + h) / 2, b - dz / 2, angle)
    if (fabric) center.put(flare, 0xabcbbb, 0, height / 2, 0, length / n, height - .09, 1, 0, 0, 0, net)
    else center.box(pine, 0, .44, 0, length / n, 1.15, .109)
    space.block(a - dx / 2, b - dz / 2, length / n, .12, (y + h) / 2 + (fabric ? height : 1.02), angle)
  }
}

export function fields(root: T.Group, s: Scenery, space: Space, paving: Paving) {
  stadium(root, s, space, paving)
  pitch(root, paving, 'diamond', 26, -167, 112, 108, .026)
  pitch(root, paving, 'courts', 66, -265, 52, 72)
  for (const x of [49, 66, 83]) for (const z of [-283, -247]) fence(s, space, x - 6.23, z, x + 6.23, z, 1.04, true)
  for (const x of [40, 92]) {
    fence(s, space, x, -301, x, -268, 2.95, true)
    fence(s, space, x, -262, x, -229, 2.95, true)
  }
  for (const z of [-301, -229]) fence(s, space, 40, z, 92, z, 2.95, true)
  for (const [x, z, u, v] of [[-26, -202, -24, -174], [-25, -167, -19, -115], [-19, -115, 31, -117],
    [38, -117, 66, -119], [79, -139, 81, -212], [-17, -219, 33, -219], [42, -218, 81, -212]])
    fence(s, space, x, z, u, v, 1.57, false)
  for (const [x, z, angle] of [[-15, -223, .74], [64, -117, -2.7], [81, -210, -.8],
    [-15, -121, 2.6], [-32, -275, 1.24], [35, -296, -.72]]) light(s, space, paving, x, z, angle)
  for (const [x, z, angle] of [[3, -222, 0], [-28, -181, halfPi], [-1, -299, 0]]) {
    const y = ground(x, z), dugout = s.at(x, y, z, angle)
    dugout.box(pine, 0, 1.29, -1.53, 12.3, 3.2, .12)
    dugout.box(aluminum, 0, .54, -.97, 12, .13, .63)
    dugout.put('box', pine, 0, 2.87, 0, 13, .24, 3.9, 0, -.09)
    for (const d of [-1, 1]) dugout.box(steel, d * 6, 1.53, 1.27, .14, 3.04, .14)
    space.block(x, z, 12.3, 3.27, y + 3, angle)
    paving.shade(x, z, 10, 4.66, angle, .84)
  }
  const infield = new T.CircleGeometry(24, 42, -halfPi, halfPi).rotateX(-halfPi).translate(-20, 0, -294)
  const p = infield.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)) + .15)
  paving.surface(root, infield, new T.MeshLambertMaterial({ color: 0xc7a079 }))
  for (const [x, z] of [[-20, -294], [-20, -276], [-2, -294], [-2, -276]])
    s.box(white, x, ground(x, z) + .22, z, .58, .17, .58)
  for (let j = 0; j < 12; j++)
    paving.rect(41, -380 + 5.27 * j, 95, 5.28, 0, .078, j % 2 ? 0x639050 : 0x729f59)
  paving.path(3.2, [-30, -103], [-33, -144], [-35, -213], [-44, -265], [-34, -303], [-58, -322])
  paving.path(2.6, [-42, -310], [35, -308], [84, -308], [103, -311])
  paving.path(2.4, [-36, -226], [32, -225], [101, -222])
}
