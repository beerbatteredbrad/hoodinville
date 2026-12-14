import * as T from 'three'
import { halfPi, Scenery, seeded } from './art.ts'
import { clamp, curbAccess, ground, houses, nearestStreet, pavement, Space, type House } from './map.ts'
import { batten, blinds, bulb, cedar, garage, halo, lit, metal, shingle, shutter, siding, stone, study, unlit } from './materials.ts'
import { evergreen, sapling, shrub, tuft } from './plants.ts'
import type { Paving } from './roads.ts'
import { cars, parkedCar, type Vehicle } from './vehicles.ts'

const enamel = 0xf7f3e8, charcoal = 0x302e32
const palette = [0x53677a, 0x8a8b81, 0x747578, 0x977e69, 0x586260, 0xbab5a5, 0x425573, 0xc4bcaa]
const finishes = [0x4f6074, 0xcac5b7, 0x8e7d6c, 0x5a6165, 0x797e74, 0xb8ae9b]
const plane = new T.PlaneGeometry()
const court = { x: 72.3, z: -1.4, width: 4.9 }

export function windowPane(s: Scenery, x: number, y: number, z: number, w: number, warm: boolean, h = 1.54) {
  const trim = s.nearby()
  const view = Math.sin(x * 13 + y * 17 + w * 5)
  const casement = warm ? view < -.46 ? lit : view > .48 ? blinds : study : view < 0 ? shutter : unlit
  s.box(enamel, x, y, z + .042, w + .196, h + .193, .13)
  s.put(plane, 0xffffff, x, y, z + .114, w, h, 1, 0, 0, 0, casement)
  trim.box(0xc5c1b6, x, y + h * .5 + .072, z + .126, w + .32, .07, .062)
  trim.box(enamel, x, y - h * .5 - .074, z + .122, w + .29, .097, .198)
  trim.box(0xe8e5df, x, y + h * .146, z + .132, w, .038, .043)
  if (w > 1.18) trim.box(enamel, x, y, z + .139, .071, h, .069)
  if (w > 2.34) for (const side of [-1, 1])
    trim.box(enamel, x + side * w * .268, y, z + .138, .052, h, .054)
}

// Ridge along local Z. The gable fill, roof sheets, fascia and gutters all use
// the same pitch, including on the cross-gables that project over a porch.
export function gable(s: Scenery, w: number, d: number, rise: number, wall: number, roof: number, face: T.Material = siding) {
  const eave = w > 4 ? .345 : .22
  const slope = Math.atan2(rise, w / 2)
  const run = w / 2 + eave, length = run / Math.cos(slope)
  const y = rise - Math.tan(slope) * run * .5
  s.put('roof', wall, 0, rise * .5, 0, w, rise, d, 0, 0, 0, face)
  for (const side of [-1, 1]) {
    s.put('box', roof, side * run / 2, y + .06, 0, d + 2 * eave, .179, length + .085,
      side * halfPi, slope, 0, shingle)
    for (const front of [-1, 1]) {
      s.put('box', enamel, side * run / 2, y - .042, front * (d / 2 + eave), length + .074, .166, .095, 0, 0, -side * slope)
    }
    s.box(0xe6e1d2, side * run, -.065 - eave * Math.tan(slope), 0, .134, .17, d + 2 * eave)
  }
  s.box(0x3c3d42, 0, rise + .166, 0, .194, .09, d + 2 * eave + .04)
}

export function awning(s: Scenery, x: number, y: number, z: number, w: number, d: number) {
  const slope = .28
  s.put('box', 0x54585a, x, y, z, w, .108, d, 0, slope, 0, metal)
  const count = Math.ceil(w / .38)
  for (let i = 0; i <= count; i++)
    s.put('box', 0x2f3437, x - w / 2 + i * w / count, y + .065, z, .034, .058, d, 0, slope)
  s.box(enamel, x, y - .056 - d * .14, z + d * .48, w + .09, .138, .104)
}

function sconce(s: Scenery, x: number, y: number, z: number) {
  s.box(charcoal, x, y, z, .197, .42, .194)
  s.box(0xffd286, x, y, z + .108, .128, .284, .062, 0, bulb)
  s.put(plane, 0xff992f, x, y, z + .17, 2.8, 3.2, 1, 0, 0, 0, halo)
}

function frontDoor(s: Scenery, x: number, z: number, color: number) {
  const trim = s.nearby()
  s.box(0x3e3431, x, 1.43, z, 1.51, 2.59, .16)
  trim.box(color, x, 1.398, z + .1, 1.11, 2.38, .12, 0, cedar)
  trim.box(0xdca361, x + .41, 1.31, z + .21, .056, .32, .082, 0, metal)
  for (const side of [-1, 1])
    trim.box(0xffdb9b, x + side * .637, 1.676, z + .083, .085, 1.735, .03, 0, blinds)
  trim.box(0xa19788, x, .099, z + .74, 2.33, .36, 1.64)
  trim.box(0xd0c7b9, x, .054, z + 1.67, 2.43, .21, .42)
  trim.box(0x583f2c, x, .291, z + .64, 1.1, .018, .54)
}

function mainHouse(s: Scenery, house: House, variant: number, wall: number, roof: number, rand: () => number) {
  const { width: w, depth: d, peak } = house
  const upper = peak > 6.4 && d > 8
  const h = upper ? clamp(peak - 2.14, 5.68, 6.59) : clamp(peak - 1.82, 2.94, 3.79)
  const compact = w < 9.7 || d < 8 || !upper
  const recess = compact ? .32 : 2.12
  const z = -(d + recess) / 2
  const trim = s.nearby()
  s.box(0x80776c, 0, -1.355, z, w + .074, 3.17, d - recess + .077, 0, stone)
  s.box(wall, 0, h / 2 + .085, z, w, h - .158, d - recess, 0, siding)
  const height = clamp(peak - h, 1.08, 3.56)
  gable(s.at(0, h, z, halfPi), d - recess, w, height, wall, roof)
  const rear = s.at(0, 0, -d, Math.PI)
  const levels = upper ? [1.69, h - 1.46] : [1.73]
  for (const side of [-1, 1]) {
    const end = s.at(side * w / 2, 0, z, side * halfPi)
    for (const y of levels) {
      if (d > 6) windowPane(end, d * .16, y, 0, 1.39, rand() < .29, 1.25)
      if (d > 10) windowPane(end, -d * .24, y + .2, 0, .96, rand() < .32, 1.01)
      windowPane(rear, side * w * .257, y, 0, Math.min(2.02, w * .28), rand() < .41, 1.38)
    }
    trim.box(enamel, side * (w / 2 - .056), h * .5, -recess, .126, h, .116)
    trim.box(0xd9d8d1, side * (w / 2 + .065), h * .5, -.45 - recess, .088, h, .078)
    if (upper) end.box(0xe0dcd4, 0, 3.13, 0, d - recess, .074, .057)
  }
  if (rand() < .55 && d > 7) {
    const a = w * (rand() - .5) * .7
    trim.put('pillar', 0x353738, a, h + height, z - .36, .21, 1.16, .21)
    trim.put('pillar', 0x262c30, a, h + height + .58, z - .36, .31, .107, .31)
  }
  if (compact) {
    frontDoor(s, 0, -.255, 0x74392e)
    if (w > 5.4) for (const side of [-1, 1]) {
      if (w > 10 && !upper && side === 1) {
        const x = w / 2 - 2.11
        s.box(enamel, x, 1.347, -.29, 3.55, 2.67, .155)
        s.box(0xd7cec3, x, 1.33, -.177, 3.31, 2.45, .112, 0, garage)
        for (const dir of [-1, 1]) sconce(trim, x + dir * 1.891, 2.02, -.235)
        gable(s.at(x, 2.898, -.956), 3.83, 1.99, .891, wall, roof)
      } else windowPane(s, side * w * .302, 1.68, -.31, Math.min(w * .235, 2.24), rand() < .68, 1.44)
    }
    if (upper) windowPane(s, 0, h - 1.45, -.31, 1.8, rand() < .5)
    if (w > 4) gable(s.at(0, 2.98, .074), 2.75, 2.45, .81, wall, roof)
    sconce(trim, .936, 2.05, -.213)
  } else if (variant === 3) {
    windowPane(s, 0, h - 1.48, -recess, 1.45, rand() < .75)
  }
  return { h, compact, upper }
}

function frontage(s: Scenery, w: number, h: number, side: number, garageX: number, style: number,
  base: number, accent: number, roof: number, rand: () => number) {
  const trim = s.nearby()
  const porch = side * (w * .5 - 7.12)
  const gw = 5.84, bayWidth = w - 8.24, bay = -side * (w - bayWidth) / 2
  const battenFront = style === 0
  const fullBay = style === 1 || style === 2 || style === 4
  const garageHeight = style === 1 ? h : 3.19
  const garageColor = style === 1 ? accent : base
  s.box(0x897e73, garageX, -.78, -1.14, gw, 1.94, 2.26, 0, stone)
  s.box(garageColor, garageX, garageHeight / 2, -1.146, gw, garageHeight, 2.28, 0, siding)
  s.box(0x3a3634, garageX, 1.42, .014, 5.18, 2.754, .121)
  trim.box(0xf0eee6, garageX, 2.772, .098, 5.28, .14, .14)
  s.box(style === 2 ? 0xa8a29b : enamel, garageX, 1.404, .078, 5.008, 2.583, .062, 0, garage)
  for (const dir of [-1, 1]) {
    trim.box(enamel, garageX + dir * 2.546, 1.46, .118, .139, 2.65, .119)
    sconce(trim, garageX + dir * 2.758, 2.17, .086)
    trim.box(0xebe6db, bay + dir * (bayWidth / 2 - .075), 1.56, -.406, .152, 3.126, .106)
  }
  if (style === 3) for (let i = 0; i < 8; i++)
    trim.box(0x526174, garageX + (i - 3.5) * .633, 2.39, .119, .437, .245, .041, 0, unlit)

  const bayTop = fullBay ? h : 3.02
  const tower = style === 1 && bayWidth > 3.36 ? bayWidth * .436 : 0
  s.box(0x927f70, bay, -.705, -1.31, bayWidth, 1.94, 1.737, 0, stone)
  s.box(battenFront ? accent : base, bay, bayTop * .5, -1.321, bayWidth, bayTop, 1.738, 0, battenFront ? batten : siding)
  windowPane(s, bay - side * tower / 2, 1.79, -.443, Math.min(battenFront ? 1.35 : 2.16, bayWidth - tower - .53), true, 1.62)
  if (bayWidth > 2.92 && !battenFront && style !== 4) {
    const width = tower || .806, top = tower ? h - 1.35 : 4.04
    const pillar = bay + side * (bayWidth - width) / 2
    s.box(0xdecbb5, pillar, (top - .21) / 2, -.285, width, top + .21, .81, 0, stone)
    s.box(0xb09d88, pillar, top, -.285, width + .083, .093, .89)
  }
  if (!fullBay) gable(s.at(bay, 3.01, -1.72), bayWidth, 2.97, 1.37, battenFront ? accent : base, roof, battenFront ? batten : siding)
  frontDoor(s, porch, -2.073, [0x7d4a2b, 0x73342e, 0x67371e, 0x155355, 0x332c27][style])
  trim.box(0xffecbf, porch, 2.861, -1.45, .38, .076, .38, 0, bulb)
  trim.box(enamel, porch - side * 1.046, 1.53, -.69, .202, 3.06, .21)
  trim.box(0xc6bba5, porch - side * 1.046, .411, -.69, .39, .786, .41, 0, stone)

  function wing(x: number, width: number, front: number, color: number, material: T.Material, windowWidth: number, pier = 0) {
    const depth = 6.4
    s.box(color, x, (h + 3.1) / 2, front - 1.573, width, h - 3.1, 3.146, 0, material)
    gable(s.at(x, h, front - depth / 2), width, depth, Math.min(2.14, width * .323), color, roof, material)
    const warm = battenFront ? x * side < 0 : rand() < .61
    windowPane(s, x - side * pier / 2, h - 1.376, front, windowWidth - pier, warm, battenFront ? 1.27 : 1.54)
    if (pier) windowPane(s, x + side * (width - pier) / 2, h - .84, front, pier - .44, warm, .49)
    for (const dir of [-1, 1])
      trim.box(enamel, x + dir * (width / 2 - .046), (h + 3.1) / 2, front, .11, h - 3.1, .113)
    trim.box(enamel, x, 3.114, front, width + .078, .107, .166)
  }
  if (battenFront) {
    wing(garageX + side * .39, 4.12, -.55, accent, batten, 1.28)
    wing(porch - side * .17, 3.82, -.82, accent, batten, 1.31)
    awning(trim, garageX - side * 1.16, 3.277, -.492, 8.216, 2.124)
    awning(trim, porch - side * .17, h - .382, -.27, 2.137, 1.204)
    awning(trim, bay, 2.837, -.036, 2.193, 1.087)
    for (const dir of [-1, 1]) {
      trim.put('box', enamel, bay + dir * .928, 2.56, -.136, .066, .71, .07, 0, .954)
      trim.put('box', enamel, porch - side * .17 + dir * .907, h - .665, -.493, .066, .75, .07, 0, .954)
    }
  } else if (style === 4) {
    s.box(accent, garageX, h * .5 + 1.54, -1.448, 5.72, h - 3.08, 2.28, 0, siding)
    windowPane(s, garageX + .73 * side, h - 1.38, -.307, 1.48, false)
    windowPane(s, bay, h - 1.36, -.422, 1.98, true)
    s.put('box', roof, 0, h + .219, -1.61, w + .96, .184, 3.91, 0, .168, 0, shingle)
    s.box(0xe5dfd2, 0, h - .176, .318, w + .94, .145, .096)
    s.box(base, garageX + side * .966, 3.347, -.094, 3.78, .874, .622, 0, siding)
    s.box(enamel, garageX + side * .966, 3.816, -.094, 3.81, .089, .677)
    s.put('box', roof, garageX - side * 1.06, 3.134, -.64, 8.56, .14, 2.69, 0, .194, 0, shingle)
    s.box(0xeee7d8, bay + side * 1.14, 2.049, -.234, 1.25, 4.38, .81, 0, stone)
  } else {
    if (style === 1) {
      wing(garageX, gw + .078, .175, accent, siding, 2.083)
      wing(bay, bayWidth, -.216, accent, siding, bayWidth - .57, tower)
      for (const level of [h - .833, h - 1.753]) for (const dir of [-1, 1])
        windowPane(s, porch + dir * .489, level, -2.11, .557, false, .596)
    } else if (style === 2) {
      wing(bay, bayWidth, -.245, accent, siding, Math.min(2.31, bayWidth - .63))
      windowPane(s, garageX, h - 1.368, -2.111, 2.43, true)
      awning(trim, garageX, 3.24, -.943, 6.39, 3.015)
    } else {
      wing(-side * (w / 2 - 2.984), 5.81, -1.654, accent, siding, 2.039)
      windowPane(s, garageX, h - 1.401, -2.112, 2.28, rand() < .42)
      gable(s.at(garageX, 3.14, -1.027), 5.986, 2.75, 1.254, base, roof)
    }
    gable(s.at(porch, 3, -1.084), 2.464, 2.491, .81, base, roof)
  }
  return porch
}

function lot(s: Scenery, space: Space, paving: Paving, house: House, rand: () => number) {
  const { x, z, width: w, depth: d, angle, peak } = house
  const block = x > -91 && x < 101 && z > -80 && z < 7
  const north = z < -50
  const row = block && x > 3 && x < 66
  const corner = block && x > -6 && x < 0 && !north
  const shared = block && x > court.x && z > -25
  const side = shared ? (z < -10 ? 1 : -1) : row ? (north ? -1 : 1) : corner || rand() < .5 ? -1 : 1
  const index = Math.round((x - 11) / 15.5)
  const firstRow = row && index === 0
  const style = row ? (north ? [1, 2, 3, 1] : [0, 1, 2, 3])[index] : corner ? 4 : Math.floor(rand() * 4)
  const base = firstRow ? 0x68686b : corner ? 0x555455 : palette[Math.floor(rand() * palette.length)]
  const accent = firstRow ? north ? 0x53677c : 0xd1cbbf :
    row && index === 1 ? 0x445b77 : corner ? 0x4f6062 : finishes[Math.floor(rand() * finishes.length)]
  const roof = rand() < .82 ? 0xc0c3cb : 0xe4d9cd
  const sn = Math.sin(angle), cs = Math.cos(angle)
  const place = (u: number, v: number) => ({ x: x + u * cs + (v + d / 2) * sn, z: z - u * sn + (v + d / 2) * cs })
  const gx = (w / 2 - 2.92) * side
  const entrance = place(gx, 0)
  const y = ground(entrance.x, entrance.z) + .123
  const home = s.at(x, y, z, angle).at(0, 0, d / 2)
  const { h, compact, upper } = mainHouse(home, house, style, base, roof, rand)
  const porch = compact ? 0 : frontage(home, w, h, side, gx, style, base, accent, roof, rand)
  space.block(x, z, w, d, y + peak, angle)
  paving.shade(x, z, w * .86, d * .87, angle, .85)
  const door = place(porch, .188)
  paving.pool(door.x, door.z, 3.9, .86)
  if (block) {
    home.box(0xa37952, w / 2 + .737, .846, -4.42, 1.69, 1.97, .145, 0, cedar)
    home.box(0x70472a, w / 2 + .737, 1.864, -4.42, 1.75, .106, .213)
    home.box(0x956f4c, 0, .7, -d - 1.17, w + 2.34, 2.22, .121, 0, cedar)
  }
  if (compact) {
    const footway = curbAccess(door, angle)
    if (footway) {
      const d = Math.max(1, footway.length - 1.08)
      paving.rect(door.x + Math.sin(footway.direction) * d / 2, door.z + Math.cos(footway.direction) * d / 2,
        1.53, d + .42, footway.direction, .092, 0xeadac9, 'concrete')
    }
    if (w > 10 && !upper) {
      const start = place(w / 2 - 2.11, -.24)
      const drive = curbAccess(start, angle)
      if (drive) paving.driveway(start, 3.68, drive)
    }
    for (let k = 1.83; k < w / 2 - .35; k += 1.256) {
      const p = place(-k, .48 + rand())
      if (nearestStreet(p.x, p.z).distance > 6) {
        shrub(s, p.x, ground(p.x, p.z), p.z, 1.36 + .82 * rand())
        paving.shade(p.x, p.z, 1.52, 1.44)
      }
    }
    return
  }

  const beds = place(-side * (w / 2 - 2.09), 1.14)
  paving.rect(beds.x, beds.z, w - 8.13, 2.61, angle, .055, 0xd3b7a2, 'mulch')
  for (let n = 0; n < 10; n++) {
    const p = place(-side * (w / 2 - .26 - rand() * (w - 8.79)), .55 + 1.61 * rand())
    const height = ground(p.x, p.z)
    if (n < 4) shrub(s, p.x, height, p.z, .91 + rand() * .84, n % 2 ? 0xd9e882 : 0xc06d52)
    else tuft(s.nearby(), p.x, height, p.z, .72 + rand() * .48, n % 2 === 0)
  }
  const step = place(porch + side * .76, .68)
  paving.rect(step.x, step.z, 3.29, 2.296, angle, .105, 0xfff9ec, 'concrete')
  for (const offset of [-2.758, 2.758]) {
    const light = place(gx + offset, .24)
    paving.pool(light.x, light.z, 3.48, .89)
  }
  if (shared) {
    const end = court.x + court.width / 2
    paving.rect((end + entrance.x) / 2, entrance.z, entrance.x - end + .136, 5.39, 0, .11, 0xf4eddd, 'concrete')
    return
  }
  const drive = curbAccess(entrance, corner ? angle + .18 : angle)
  if (!drive) return
  paving.driveway(entrance, 5.38, drive)
  const { length, direction } = drive
  const nx = Math.sin(direction), nz = Math.cos(direction)
  const along = (u: number, v: number) => ({
    x: entrance.x + nx * v + u * nz, z: entrance.z + nz * v - u * nx,
  })
  if (firstRow && north) {
    const garden = place(2.77, (length - 3.36) / 2)
    paving.rect(garden.x, garden.z, w - 5.54, length - 3.36, angle, .041, 0xffefd7, 'mulch')
  }
  if (length > 7.2 && (rand() < .48 || row)) {
    const p = place(-side * (w / 2 - 1.11), style === 0 ? 1.76 : 3.65)
    if (nearestStreet(p.x, p.z).distance > 6.2) {
      const h = 2.53 + rand() * 1.61
      sapling(s.at(p.x, ground(p.x, p.z), p.z), h, seeded(Math.round(x * 219 + z)))
      paving.shade(p.x, p.z, 1.49, 1.28)
    }
  }
  if (block && length > 6.8) {
    const bed = place(side * (w / 2 + .68), (length - 3.44) / 2)
    paving.rect(bed.x, bed.z, 1.49, length - 3.44, angle, .044, 0xbeb1a5, 'mulch')
    if (firstRow && !north) {
      const fir = place(w / 2 + .93, 5.65)
      evergreen(s.at(fir.x, ground(fir.x, fir.z), fir.z), 2.47, seeded(687))
      paving.shade(fir.x, fir.z, 1.13, 1.37)
    }
    for (let j = 0; j < length - 3.44; j += 1.16) {
      const p = place(side * (w / 2 + .57), j)
      tuft(s.nearby(), p.x, ground(p.x, p.z), p.z, .46 + .29 * Math.cos(j), j > 4)
    }
  }
  if (firstRow && north) return
  if (length < 7.4 || Math.abs(direction - angle) > .52 || (!firstRow && rand() > (block ? .61 : .52))) return
  const pair = length > 9 && (firstRow || (!row && rand() < .15))
  for (const offset of pair ? [-1.27, 1.27] : [rand() < .6 ? 1.17 : -.92]) {
    const p = along(offset, 3.04 + rand() * .76)
    const type = rand()
    const model: Vehicle = firstRow ? (offset < 0 ? 'wagon' : 'pickup') :
      type < .17 ? 'pickup' : type < .45 ? 'wagon' : 'sedan'
    const noseIn = firstRow || rand() < .48
    const yaw = direction + (noseIn ? Math.PI : 0) + (rand() - .5) * .081
    const road = nearestStreet(p.x, p.z)
    if (road.distance < pavement(road.road) + 2.52) continue
    const color = firstRow ? (model === 'wagon' ? 0x384552 : 0x253549) : cars[Math.floor(rand() * cars.length)]
    parkedCar(s, space, paving, p, yaw, color, model, !firstRow && rand() < .23)
  }
}

export function residential(s: Scenery, space: Space, paving: Paving) {
  // The last two west-facing garages share a single entrance off the downhill street.
  const drive = curbAccess(court, Math.PI)
  if (drive) paving.driveway(court, court.width, drive)
  for (const house of houses) lot(s, space, paving, house, seeded(Math.round(9199 * house.x + 397 * house.z)))
}
