import * as T from 'three'
import { coral, glow, group, halfPi, ink, ivory, mint, part, ring, Scenery, tau } from './art.ts'
import type { TimeTrial } from './rides.ts'

const mango = 0xffae24
const pink = 0xff447c

export function bicycle(parent: T.Group) {
  const root = group(parent)
  const s = new Scenery()
  const wheels = [-.81, .78].map(z => {
    const axle = group(root, 0, .44, z)
    ring(axle, 0x131b31, .38, .063).rotation.y = halfPi
    ring(axle, mint, .332, .018).rotation.y = halfPi
    for (let i = 0; i < 8; i++)
      s.put('pillar', ivory, 0, 0, 0, .014, .68, .014, 0, i * Math.PI / 8)
    s.put('pillar', mango, 0, 0, 0, .14, .23, .14, 0, 0, halfPi)
    s.build(axle)
    return axle
  })
  const hub = [0, .38, -.07], seat = [0, 1.02, .2], stem = [0, 1.04, -.617]
  s.bar(coral, seat, hub, .1)
  s.bar(0x16c8bb, seat, stem, .095)
  s.bar(coral, stem, hub, .124)
  s.bar(ink, stem, [0, 1.27, -.737], .091)
  s.bar(ink, [-.51, 1.27, -.737], [.51, 1.27, -.737], .058)
  s.put('round', ink, 0, 1.026, .2, .34, .114, .48)
  s.light(ivory, 0, 1.19, -.815, .18, .129, .12)
  s.light(coral, 0, .96, .443, .19, .096, .07)
  const crank = group(root, 0, hub[1], hub[2])
  for (const side of [-1, 1]) {
    const back = [side * .1, .44, .78]
    s.bar(0x18c4bb, back, seat, .049)
    s.bar(ink, back, hub, .048)
    s.bar(mango, [side * .1, .44, -.81], stem, .073)
    s.put('pillar', mint, side * .396, 1.27, -.737, .095, .216, .095, 0, 0, halfPi)
    part(crank, 'round', ink, side * .13, .066 * side, 0, .042, .17, .047)
    part(crank, 'pillar', mango, side * .222, .13 * side, 0, .076, .242, .076).rotation.z = halfPi
  }
  ring(root, 0xff8b42, .126, .034, .119, hub[1], hub[2]).rotation.y = halfPi
  s.build(root)
  return { root, wheels, crank }
}

export function skateboard(parent: T.Group) {
  const root = group(parent, 0, .192)
  const s = new Scenery()
  s.put('round', pink, 0, 0, 0, .45, .081, 1.24)
  s.put('round', ink, 0, .042, 0, .433, .035, 1.21)
  for (const dir of [-1, 1]) {
    s.put('round', mint, 0, .038, .655 * dir, .431, .072, .255, 0, -dir * .37)
    s.put('pillar', ivory, 0, -.1, .446 * dir, .08, .41, .08, 0, 0, halfPi)
    s.box(ink, 0, -.072, .446 * dir, .21, .11, .12)
    for (const side of [-1, 1]) {
      s.put('pillar', mango, side * .2, -.105, .446 * dir, .175, .112, .175, 0, 0, halfPi)
      s.put('pillar', ink, side * .26, -.105, .446 * dir, .08, .014, .08, 0, 0, halfPi)
    }
    s.box(ivory, 0, .062, dir * .51, .414, .008, .031)
  }
  s.put('box', ivory, 0, -.044, 0, .289, .015, .289, Math.PI / 4)
  s.put('box', ink, 0, -.056, 0, .16, .015, .16, Math.PI / 4)
  s.build(root)
  return root
}

export function glider(parent: T.Group) {
  const root = group(parent)
  const s = new Scenery(), positions: number[] = [], colors: number[] = []
  const nose = [0, 3.04, -1.95]
  for (const d of [-1, 1]) {
    const tips = [[0, 2.81, .65], [.94 * d, 2.59, 1.1], [2.13 * d, 2.52, .88],
      [3.21 * d, 2.33, 1.34], [4.49 * d, 2.07, 1.44], [4.55 * d, 2.19, 1.04]]
    const stripes = [ink, mint, ivory, mango, coral]
    for (let i = 0; i < stripes.length; i++) {
      const a = tips[i], b = tips[i + 1]
      positions.push(...nose, ...a, ...b)
      const paint = new T.Color(stripes[i])
      for (let k = 0; k < 3; k++) colors.push(...paint.toArray())
      s.bar(ink, nose, b, i === 4 ? .093 : .032)
      s.bar(i === 4 ? coral : ink, a, b, .048)
    }
    const grip = [d * .87, 1.51, -.845]
    s.bar(ink, grip, [0, 2.93, -.24], .069)
    s.bar(ink, grip, tips[3], .026)
    s.bar(ivory, grip, nose, .021)
    s.put('ball', mint, d * 4.55, 2.19, 1.04, .18, .18, .18, 0, 0, 0, true)
    glow(root, mint, 1.45, d * 4.55, 2.19, 1.04)
  }
  s.bar(ink, nose, [0, 2.81, .82], .105)
  s.bar(mango, [-.92, 1.51, -.845], [.92, 1.51, -.845], .083)
  s.build(root)
  const cloth = new T.BufferGeometry()
  cloth.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  cloth.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  cloth.computeVertexNormals()
  const kite = new T.Mesh(cloth, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }))
  kite.castShadow = true
  root.add(kite)
  return root
}

export function courseMarkers(parent: T.Group) {
  const hoops = [0xffbf3f, mint].map((color, i) => {
    const hoop = group(parent)
    ring(hoop, ink, 1.02, .042)
    ring(hoop, color, 1, i ? .021 : .04)
    for (let j = 0; j < 8; j++) {
      const tick = group(hoop)
      tick.rotation.z = j * tau / 8
      part(tick, 'crystal', color, 0, 1.09, 0, .072, .151, .055, true)
    }
    return hoop
  })
  return (time: number, trial?: TimeTrial) => {
    hoops.forEach((hoop, i) => {
      const next = trial && trial.course.rings[trial.passed + i]
      hoop.visible = !!next
      if (!next || !trial) return
      const from = trial.course.rings[trial.passed + i - 1] ?? trial.course.start
      hoop.position.copy(next)
      hoop.scale.setScalar(trial.course.radius)
      hoop.rotation.set(0, Math.atan2(from.x - next.x, from.z - next.z), time * .64, 'YXZ')
    })
  }
}
