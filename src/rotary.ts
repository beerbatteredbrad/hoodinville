import * as T from 'three'
import { halfPi, Scenery, seeded, sign, tau } from './art.ts'
import { clamp, ground, lerp, rotary, skateEdge, type Space } from './map.ts'
import { blockwork, bulb, cedar, halo, metal, texture } from './materials.ts'
import { evergreen, shrub, tuft } from './plants.ts'
import type { Paving } from './roads.ts'

const iron = 0x24282b
const coping = 0x746f63
const slab = 0xbfb8a7
const flare = new T.PlaneGeometry()

function railSpan(s: Scenery, space: Space, from: number[], to: number[], diameter: number) {
  s.bar(iron, from, to, diameter, metal)
  const dx = to[0] - from[0], dz = to[2] - from[2], length = Math.hypot(dx, dz)
  space.block(from[0] + dx / 2, from[2] + dz / 2, length, diameter,
    u => lerp(from[1], to[1], clamp(u / length + .5, 0, 1)) + diameter / 2, Math.atan2(-dz, dx))
}

function skatepark(root: T.Group, s: Scenery, space: Space, paving: Paving) {
  // Use the same quarter-metre grid and triangle diagonals as the ground tile.
  const slabMesh = new T.PlaneGeometry(40, 28, 160, 112).rotateX(-halfPi).translate(rotary.x, 0, rotary.z)
  const vertices = slabMesh.getAttribute('position'), uv = slabMesh.getAttribute('uv')
  const colors: number[] = []
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), z = vertices.getZ(i)
    const y = ground(x, z)
    vertices.setY(i, y + .084)
    uv.setXY(i, x, -z)
    const joint = (x - 161) % 4 === 0 || (z + 150) % 5 === 0
    const wear = .98 + .043 * Math.sin(x * 1.4 + z * .13) - (joint ? .12 : 0)
    const edge = skateEdge(x, z)
    const slope = Math.hypot(ground(x + .4, z) - ground(x - .4, z), ground(x, z + .4) - ground(x, z - .4))
    const tint = wear * (.82 + .18 * clamp(-edge * 1.5, 0, 1)) * (1 - .32 * Math.min(1, slope))
    colors.push(tint, tint, tint * .98, clamp(.5 - edge, 0, 1))
  }
  slabMesh.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  slabMesh.computeVertexNormals()
  paving.surface(root, slabMesh, new T.MeshLambertMaterial({ map: texture('concrete', 3.2), vertexColors: true, alphaTest: .5 }))

  const ledge = (x: number, z: number, w: number, d: number, h: number) => {
    const y = ground(x, z) + h + .09
    s.box(0x938879, x, y - .48, z, w, .96, d)
    s.box(slab, x, y - .039, z, w + .038, .084, d + .032)
    for (const side of [-1, 1]) {
      if (d > w) s.box(iron, x + side * w / 2, y - .047, z, .06, .092, d + .05, 0, metal)
      else s.box(iron, x, y - .047, z + side * d / 2, w + .06, .092, .063, 0, metal)
    }
    space.block(x, z, w, d, y)
    paving.shade(x, z, w * .87 + .5, d * .83 + .52, 0, .84)
  }
  ledge(178.64, -151.76, 4.55, .77, .55)
  ledge(178.45, -146.8, .8, 3.6, .39)
  ledge(177.97, -138.48, 1.3, 2.29, .39)
  ledge(193.6, -139.2, .67, 5.1, .39)
  ledge(163.4, -131.95, 4.1, .72, .47)
  ledge(192.7, -130.45, 3.7, .73, .4)

  const rail = (x: number, z: number, u: number, v: number, h: number) => {
    const start = ground(x, z) + .09, end = ground(u, v) + .09
    railSpan(s, space, [x, start + h, z], [u, end + h, v], .088)
    for (const f of [.07, .93]) {
      const a = x + f * (u - x), b = z + f * (v - z)
      const y = ground(a, b) + .085
      s.bar(iron, [a, y, b], [a, start + h + f * (end - start), b], .078, metal)
      s.put('pillar', coping, a, y, b, .21, .052, .21, 0, 0, 0, metal)
      paving.shade(a, b, .45, .45)
    }
  }
  rail(163.53, -144.65, 163.53, -141.3, .77)
  rail(174.1, -134.25, 176.08, -134.25, .55)
  rail(176.08, -134.25, 179.78, -134.25, .55)
  rail(179.78, -134.25, 182.27, -134.25, .55)
  rail(189.88, -137.25, 189.88, -132.39, .52)
  rail(175.33, -149.24, 175.33, -146.39, .47)
  for (const z of [-142.25, -143, -143.75])
    s.box(coping, 163.5, ground(163.5, z) + .076, z, 3.02, .062, .063, 0, metal)

  const rim = (a: number) => {
    const x = 192 + Math.sin(a) * 5.47, z = -148.5 - Math.cos(a) * 5.47
    return [x, ground(x, z) + .11, z]
  }
  for (let i = 0; i < 27; i++) s.bar(coping, rim(i * halfPi / 27), rim((i + 1) * halfPi / 27), .112, metal)
  s.bar(coping, [166.94, -6.5, -150], [166.94, -6.5, -148.95], .097, metal)
  for (const [x, z] of [[161.27, -150.55], [160.63, -136.8], [183.7, -154.04], [199.9, -146.4], [185, -127.66]]) {
    const y = ground(x, z)
    const post = s.at(x, y, z, Math.atan2(180 - x, -142 - z))
    post.put('pillar', 0x948f87, 0, .24, 0, .46, .54, .46)
    post.put('pillar', iron, 0, 3.71, 0, .134, 6.53, .134, 0, 0, 0, metal)
    post.box(iron, 0, 7, .29, .43, .147, .86)
    post.box(0xffe5ab, 0, 6.92, .43, .365, .046, .52, 0, bulb)
    post.put(flare, 0xffd38d, 0, 6.93, .54, 4.1, 4.1, 1, 0, 0, 0, halo)
    paving.pool(x + (180 - x) * .29, z + (-142 - z) * .33, 13.7)
    space.block(x, z, .32, .32, y + 7)
  }
}

function shelter(s: Scenery, space: Space, paving: Paving, x: number, z: number, enclosed: boolean) {
  const y = ground(x, z), w = enclosed ? 7.5 : 9.6, d = enclosed ? 10.4 : 8.6
  const roof = new T.CylinderGeometry(.146, .707, 1, 4, 1, false, Math.PI / 4)
  const a = s.at(x, y, z)
  paving.rect(x, z, w + 1.8, d + 1.8, 0, .092, 0xf7e2cd, 'concrete')
  paving.shade(x, z, w * .85, d * .85, 0, .88)
  paving.pool(x, z, 6)
  a.put(roof, 0x4b6668, 0, 3.95, 0, w + .82, 1.86, d + .82, 0, 0, 0, metal)
  a.box(iron, 0, 3, 0, w + .85, .19, d + .85)
  a.box(0xa7b2af, 0, 4.92, 0, w * .23, .14, d * .23, 0, metal)
  space.block(x, z, w + .82, d + .82, (u, v) => {
    const edge = Math.max(2 * Math.abs(u) / (w + .82), 2 * Math.abs(v) / (d + .82))
    return y + 3.095 + 1.895 * clamp((1 - edge) / .79, 0, 1)
  }, 0, y + 2.905)
  a.box(0xffda8a, 0, 2.87, 0, .4, .1, 1.59, 0, bulb)
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const u = side * (w / 2 - .77), v = end * (d / 2 - .77)
      a.box(iron, u, 1.5, v, .18, 3, .18, 0, metal)
      a.box(0xd4ae90, u, .5, v, .79, 1.1, .79, 0, blockwork)
      a.box(slab, u, 1.08, v, .88, .1, .88)
      space.block(x + u, z + v, .8, .8, y + 3)
      a.bar(0x829591, [u * 1.26, 3.1, v * 1.29], [u * .25, 4.9, v * .25], .102, metal)
    }
    if (enclosed) {
      a.box(0x295357, side * 1.68, 1.29, d / 2 - .95, 1.27, 2.58, .2)
      a.box(0xf5e6b3, side * 1.68, 2.67, d / 2 - .88, .48, .12, .24, 0, bulb)
    } else {
      const table = a.at(side * 2.05, .1, 0, halfPi)
      for (const k of [-1, 1]) {
        table.box(iron, k * .86, .39, 0, .09, .78, 1.62)
        table.box(0xb78255, 0, .43, k * .78, 2.53, .091, .36, 0, cedar)
      }
      table.box(0xaf7c57, 0, .83, 0, 2.53, .119, .88, 0, cedar)
      space.block(x + side * 2.05, z, 1.83, 2.48, y + .95)
    }
  }
  if (enclosed) {
    a.box(0xcda980, 0, 1.17, 0, w - 1.8, 3.53, d - 2, 0, blockwork)
    space.block(x, z, w - 1.8, d - 2, y + 3)
  }
}

function playground(s: Scenery, space: Space, paving: Paving) {
  const blue = 0x184675, lime = 0x83c932
  paving.rect(144, -165.7, 22, 18, 0, .046, 0x34797b)
  for (const [x, z, angle] of [[140, -168, -.6], [149, -163, 1.07]]) {
    const y = ground(x, z) + .09, tower = s.at(x, y, z, angle)
    tower.put('pillar', blue, 0, -.07, 0, 8.4, .13, 8.4)
    tower.box(blue, 0, 1.32, 0, 2.3, .16, 2.3)
    space.block(x, z, 2.3, 2.3, y + 1.4, angle)
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) tower.put('pillar', blue, side, 1.36, end, .15, 2.87, .15)
      tower.bar(lime, [side, 2.51, -1], [side, 2.51, 1], .12)
      for (let i = -3; i <= 3; i++) tower.put('pillar', lime, side, 1.92, i / 4, .075, 1.1, .075)
    }
    for (let j = 0; j < 7; j++) {
      const a = j / 7, b = (j + 1) / 7
      const path = (t: number) => .24 + .57 * (1 + Math.cos(Math.PI * t))
      const slope = Math.atan2(path(a) - path(b), .5)
      const slide = tower.at(0, (path(a) + path(b)) / 2, 1.25 + j * .5, 0, slope)
      slide.box(0xe7eaef, 0, 0, 0, 1.2, .095, .546 / Math.cos(slope))
      for (const dir of [-1, 1]) slide.box(0xd2e1eb, dir * .55, .11, 0, .1, .29, .63 / Math.cos(slope))
      tower.box(lime, 0, .19 + j * .2, -2.1 + j * .16, 1.17, .071, .24)
    }
  }
  s.put('rock', 0x827766, 144, ground(144, -135) + .45, -135, 4.48, 3.64, 4.13, .32, .23, -.39)
  space.block(144, -135, 3.49, 3.52, ground(144, -135) + 2.16)
  paving.shade(144, -135, 3.96, 3.57)
}

function railing(s: Scenery, space: Space, x: number, z: number, u: number, v: number) {
  const n = Math.ceil(Math.hypot(x - u, z - v) / 2.4)
  const pt = (f: number, h: number) => {
    const a = x + f * (u - x), b = z + f * (v - z)
    return [a, ground(a, b) + h, b]
  }
  for (let j = 0; j < n; j++) {
    railSpan(s, space, pt(j / n, 1.09), pt((j + 1) / n, 1.09), .074)
    s.bar(iron, pt(j / n, .18), pt((j + 1) / n, .18), .074, metal)
    s.bar(iron, pt(j / n, -.13), pt(j / n, 1.16), .098, metal)
    for (let i = 1; i < 12; i++) {
      const t = (j + i / 12) / n
      s.nearby().bar(iron, pt(t, .15), pt(t, 1.11), .036)
    }
  }
}

export function rotaryPark(root: T.Group, s: Scenery, space: Space, paving: Paving) {
  skatepark(root, s, space, paving)
  shelter(s, space, paving, 132.3, -150.3, true)
  shelter(s, space, paving, 159.7, -160.4, false)
  playground(s, space, paving)
  paving.path(4, [118, -140.5], [138, -140.5], [153, -146.3], [161, -146.3])
  paving.path(3, [148, -144.3], [143, -157.5], [140, -177])
  paving.path(2.4, [157.5, -146.2], [159, -158.8])
  paving.path(2.3, [130, -141], [135, -126], [154, -126], [183, -124.9], [198, -126.6], [201, -147])
  railing(s, space, 137, -122.8, 196, -122.8)
  railing(s, space, 201, -130, 201, -158)
  railing(s, space, 201, -158, 182, -158)
  railing(s, space, 127, -159, 128, -177)
  const signY = ground(155.5, -143)
  const board = s.at(155.5, signY, -143, -halfPi)
  for (const d of [-1, 1]) board.box(0x564e3b, d * 1.41, .87, 0, .166, 2.02, .17, 0, cedar)
  board.box(0x203734, 0, 1.33, 0, 3.58, 1.14, .18)
  sign(root, 'ROTARY PARK', 155.39, signY + 1.49, -143, 3.44, .67, '#204b42', '#fff7d5', -halfPi)
  sign(root, 'SKATE  /  BMX', 155.39, signY + 1, -143, 3.44, .3, '#204b42', '#c4db87', -halfPi)
  sign(root, 'ROTARY PARK', 155.61, signY + 1.33, -143, 3.44, .67, '#204b42', '#fff7d5', halfPi)
  const rand = seeded(324)
  for (let j = 0; j < 36; j++) {
    const x = 233 + rand() * 52, z = -155 + rand() * 71
    evergreen(s.at(x, ground(x, z), z), 12 + rand() * 16, rand)
  }
  for (let j = 0; j < 134; j++) {
    const a = rand() * tau, x = 180 + 22.7 * Math.cos(a), z = -142 + 17.8 * Math.sin(a)
    if (x < 161 || (z > -128 && z < -123)) continue
    const y = ground(x, z)
    if (j % 4) tuft(s.nearby(), x, y, z, .42 + rand() * .83, j % 7 === 0)
    else shrub(s, x, y, z, .74 + rand() * 1.19)
  }
}
