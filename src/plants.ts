import * as T from 'three'
import { Scenery, seeded, tau } from './art.ts'
import { bark, foliage } from './materials.ts'
import { ground, pond, Space, trees, turnaround } from './map.ts'
import type { Paving } from './roads.ts'

const fir = foliage('fir'), spruce = foliage('spruce')
const leaves = foliage('branch'), laurel = foliage('laurel')
const spray = foliage('spray')
const sedge = foliage('sedge'), bloom = foliage('bloom')
const frond = new T.PlaneGeometry()

// Crossed, slightly folded sprays retain their volume both at eye level and in flight.
function sprays(crown: boolean) {
  const xyz: number[] = [], uv: number[] = [], indices: number[] = []
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI / 3
    for (const v of [0, 1]) for (const u of [0, .5, 1]) {
      const x = u - .5, z = (u === .5 ? 0 : .045) + (crown ? (v - .5) * (i - 1) * .29 : 0)
      xyz.push(x * Math.cos(angle) + z * Math.sin(angle), v - .5, z * Math.cos(angle) - x * Math.sin(angle))
      uv.push(u, v)
    }
    for (const j of [i * 6, i * 6 + 1]) indices.push(j, j + 1, j + 3, j + 1, j + 4, j + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
const firBoughs = sprays(false), bush = sprays(true)

export function shrub(s: Scenery, x: number, y: number, z: number, size: number, color = 0xf1f3c3) {
  s.put(bush, color, x, y + size * .31, z, size, size * .81, size, x + z, 0, 0, laurel)
}

export function tuft(s: Scenery, x: number, y: number, z: number, size: number, flowers = false) {
  s.put(firBoughs, 0xffffff, x, y + size * .29, z, size, size * .71, size, x - z, 0, 0, flowers ? bloom : sedge)
}

export function evergreen(s: Scenery, h: number, rand: () => number) {
  const width = h * (.335 + rand() * .223)
  const trunk = .021 * h
  s.put('taper', 0xd2c0ab, 0, h * .23, 0, trunk, h * .56, trunk, 0, 0, 0, bark)
  const tint = rand() < .5 ? 0x909f92 : 0x849baf
  s.put(firBoughs, tint, 0, h / 2, 0, width, h, width, rand() * tau, 0, 0, rand() < .55 ? fir : spruce)
}

export function sapling(s: Scenery, h: number, rand: () => number) {
  const tint = [0xd5edc7, 0xf7eabb, 0xffda98, 0xe6f5ce][Math.floor(rand() * 4)]
  const girth = h * .016
  const lean = rand() * .091 - .046
  const spread = .106 + rand() * .065
  s.put('taper', 0xb6a189, h * lean * .42, h * .39, 0, girth, h * .83, girth, 0, 0, -lean)
  for (let j = 0; j < 17; j++) {
    const t = j / 17, angle = j * 2.4 + rand() * .21
    const start = h * (.277 + .5 * t)
    const rise = h * (.188 + rand() * .128) * (1 - .53 * t)
    const reach = h * spread * (.69 + rand() * .55) * (1 - .76 * t)
    const stem = s.at(start * lean, start, 0, angle)
    stem.put('taper', 0xb4a699, reach / 2, rise / 2, 0, girth * .32, Math.hypot(reach, rise),
      girth * .32, 0, 0, -Math.atan2(reach, rise), bark)
    for (let k = 0; k < 10; k++) {
      const u = .41 + k * .083
      const w = h * (.124 + .077 * rand())
      stem.put(frond, tint, reach * u + w * (rand() - .39) * .594, rise * u + w * .179, (rand() - .5) * w,
        w, w * 1.39, 1, rand() * tau, (rand() - .5) * 1.23, -.86 + rand() * 1.47, spray)
    }
  }
}

function broadleaf(s: Scenery, h: number, rand: () => number) {
  const w = h * (.57 + rand() * .29)
  const girth = h * .032
  const tint = [0xbed690, 0xade0be, 0xf6d88a, 0xb5ca94]
  const color = tint[Math.floor(rand() * tint.length)]
  s.put('taper', 0xeadbc9, 0, h * .31, 0, girth, h * .71, girth, 0, 0, 0, bark)
  const count = 6
  for (let j = 0; j < count; j++) {
    const t = j / count, angle = j * 2.399 + .36
    const lean = (.24 + .19 * rand()) * (1 - .42 * t)
    const radius = w * lean * .63
    const y = h * (.49 + .374 * t)
    const x = Math.cos(angle) * radius, z = -Math.sin(angle) * radius
    const b = h * .207
    s.nearby().put('taper', 0xb4a89f, x / 2, y - b / 2, z / 2, girth * .39, Math.hypot(radius, b), girth * .39,
      angle, 0, -Math.atan2(radius, b), bark)
    const extent = w * (.57 + rand() * .27) * (1 - t * .31)
    s.put(bush, color, x, y, z, extent, extent * .94, extent, angle, -.17 - .2 * rand(), rand() - .5, leaves)
  }
  s.put(bush, color, 0, h * .74, 0, w * .72, .52 * h, w * .7, rand() * tau, 0, 0, leaves)
}

export function landscape(s: Scenery, space: Space, paving: Paving) {
  const rand = seeded(963)
  for (const [x, z, h] of trees) {
    const y = ground(x, z)
    const street = h < 9 && x > -83 && x < 109 && z > -53 && z < -22
    const plant = s.at(x, y, z, rand() * tau)
    if (street) sapling(plant, h, rand)
    else if (h < 23 && rand() < .51) broadleaf(plant, h, rand)
    else evergreen(plant, h, rand)
    const trunk = Math.max(.14, h * .023)
    space.block(x, z, trunk, trunk, y + h * .71)
    paving.shade(x, z, h * .31, h * .31, 0, .44)
    if (street) {
      paving.rect(x, z, 1.37, 1.07, 0, .026, 0xbfb2a7, 'mulch')
      paving.shade(x, z, .92, .8)
      if (rand() < .5) tuft(s, x + .39, y, z, .62)
    } else if (rand() < .48) {
      shrub(s, x, y, z, Math.min(h * .31, 2.2 + rand() * 2.7), 0xa8b08f)
    }
  }
  const { x, z, island } = turnaround
  paving.shade(x, z, island, island)
  for (let i = 0; i < 116; i++) {
    const a = i * 2.4, d = (island - .48) * Math.sqrt(i / 116)
    const u = x + Math.cos(a) * d, v = z + Math.sin(a) * d
    const y = ground(u, v)
    if (d < 2.32) shrub(s, u, y, v, 1.15 + rand() * .71, i % 4 ? 0xecbd62 : 0xd27548)
    else tuft(s, u, y, v, .7 + rand() * .74, i % 3 === 0)
  }
  sapling(s.at(x, ground(x, z), z), 4.47, rand)
  space.block(x, z, .18, .18, ground(x, z) + 3.4)
  pond.forEach(([a, b], i) => {
    const [c, d] = pond[(i + 1) % pond.length]
    const length = Math.hypot(c - a, d - b)
    for (let j = 0; j < length; j += .44) {
      const u = a + ((c - a) * j + (d - b) * rand() * 2) / length
      const v = b + ((d - b) * j - (c - a) * rand() * 2) / length
      const y = ground(u, v)
      if (rand() < .17) shrub(s, u, y, v, 2 + rand() * 2)
      else tuft(s, u, y, v, 1.1 + rand() * 1.65)
    }
  })
}
