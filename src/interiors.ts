import * as T from 'three'
import { Scenery, coral, group, ink, ivory, mint, ring, sign } from './art.ts'
import { duck } from './hero.ts'
import { sites, Space } from './map.ts'

function gym(root: T.Group, s: Scenery, space: Space) {
  for (let row = 0; row < 22; row++) {
    s.box(row % 2 ? 0xd89857 : 0xe4ac66, 0, -.042, row - 10.5, 20, .092, 1)
  }
  for (const x of [-5.8, 5.8]) s.box(ivory, x, .013, 0, .095, .012, 17.9)
  for (const z of [-8.9, 0, 8.9]) s.box(ivory, 0, .016, z, 11.7, .012, .095)
  ring(root, ivory, 2.04, .049, 0, .041, 0, true)
  ring(root, 0xeb5638, 1.81, .11, 0, .024, 0, true)
  for (const dir of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      const y = .45 + row * .48
      s.box(0x11614e, dir * (7.63 + row * .91), y / 2, 0, .92, y, 11.2)
      s.box(0xf3bb6f, dir * (7.63 + row * .91), y, 0, .95, .11, 11.22)
    }
    space.block(dir * 8.6, 0, 2.91, 11.2, 1.5)
    for (let i = 0; i < 6; i++) {
      const x = dir * (4.2 + i * .91)
      s.box(i % 2 ? 0x136173 : 0x127d8a, x, 1.5, 10.4, .88, 3, 1.13)
      for (let n = 0; n < 3; n++) s.box(ink, x, 2.28 + n * .15, 9.81, .52, .044, .035)
      s.box(ivory, x + .29, 1.49, 9.81, .066, .23, .06)
    }
    space.block(dir * 6.46, 10.4, 5.46, 1.14, 3)
    s.box(0x115646, dir * 5.3, 4.55, -10.81, 2.75, 5.12, .12)
    sign(root, dir > 0 ? '26' : '88', dir * 5.3, 5, -10.72, 2.64, 2, '#115646', '#fff4dc')
    s.box(coral, dir * 5.3, 2.44, -10.72, 2.78, .32, .05)
  }
  s.box(ink, 0, 3.89, -9.41, 3.34, 1.94, .17)
  s.box(ivory, 0, 3.89, -9.29, 3.13, 1.74, .13)
  s.box(coral, 0, 3.71, -9.17, 1.35, .85, .1)
  s.box(ivory, 0, 3.71, -9.1, 1.13, .64, .1)
  ring(root, coral, .48, .053, 0, 3.27, -8.7, true)
  for (let j = 0; j < 8; j++) {
    const a = j * Math.PI / 4
    s.put('pillar', ivory, .42 * Math.sin(a), 3, -8.7 + .42 * Math.cos(a), .028, .55, .028)
  }
  sign(root, 'FALCONS   /   08 : 08', 0, 6.11, -10.76, 6.94, 1.15, '#132d2c', '#ffca4d')
}

function cafe(root: T.Group, s: Scenery, space: Space) {
  s.box(0x85423c, -3.6, .6, -1, 7.82, 1.2, 1.72)
  s.box(0xffce80, -3.6, 1.28, -1, 8, .16, 1.87)
  space.block(-3.6, -1, 8, 1.9, 1.36)
  s.box(ink, -1, 1.9, -1.2, 1.43, 1.23, .66)
  s.light(mint, -1, 2.1, -.85, 1.18, .35, .07)
  for (let i = 0; i < 5; i++) {
    const x = -6.57 + i * .91
    s.put('pillar', ivory, x, 1.39, -.6, .79, .074, .79)
    s.put('rock', [0xd67031, 0x954434, 0xe98b52][i % 3], x, 1.54, -.6, .65, .35, .47)
    s.put('taper', ivory, x, 1.65, -1.45, .43, .61, .43, 0, Math.PI)
    s.put('pillar', coral, x, 1.65, -1.45, .39, .21, .39)
  }
  for (const z of [-7.4, -.3, 6.2]) {
    const x = 5.6
    s.put('pillar', 0xfbb150, x, .91, z, 2.24, .16, 2.24)
    s.put('pillar', ink, x, .48, z, .21, .9, .21)
    space.block(x, z, 2.23, 2.23, .99)
    for (const side of [-1, 1]) {
      s.box(0xbf4935, x, .39, z + side * 1.72, 3.17, .77, .88)
      s.box(0x973535, x, 1.11, z + side * 2.11, 3.17, .87, .16)
      space.block(x, z + side * 1.72, 3.17, 1, 1.54)
    }
    s.put('pillar', ink, x, 6.81, z, .052, 3.76, .052)
    s.put('taper', 0xed6129, x, 5, z, 1.63, .87, 1.63)
    s.light(0xffec9d, x, 4.57, z, 1.17, .08, 1.17)
  }
  for (let row = 0; row < 3; row++) {
    s.box(0x795546, -4.8, 1.2 + row, -10.4, 8, .17, 1)
    for (let j = 0; j < 6; j++)
      s.put('pillar', j % 2 ? ivory : coral, -7.8 + 1.17 * j, 1.55 + row, -10.45, .59, .56, .59)
  }
  sign(root, 'COMET COFFEE', -4.8, 5.42, -10.77, 8.14, 1.73, '#702d3a', '#ffd886')
  sign(root, 'STAR LATTE   /   MOON CAKE', 3.52, 3.94, -10.76, 7.3, 1.05, '#193139')
}

function arcade(root: T.Group, s: Scenery, space: Space) {
  for (let i = -9; i < 10; i += 2) {
    s.light(0x5d43ac, i, .011, 0, .053, .015, 22)
    s.light(0x5d43ac, 0, .011, i, 20, .015, .053)
  }
  for (const dir of [-1, 1]) {
    for (const z of [-5.8, .3, 6.4]) {
      space.block(dir * 5.8, z, 5.34, 1.88, 3.16)
      for (let j = -1; j <= 1; j++) {
        const cabinet = s.at(dir * 5.8 + j * 1.84, 0, z)
        const c = [0xf967ce, 0x61ffea, 0xffbc32][1 + j]
        cabinet.box(0x221243, 0, 1.52, 0, 1.72, 3.05, 1.38)
        cabinet.light(c, 0, 2.85, .71, 1.52, .21, .15)
        cabinet.box(0x050929, 0, 2, .74, 1.43, 1.14, .15)
        cabinet.light(c, 0, 2.29, .84, .72, .19, .07)
        for (const side of [-1, 1]) {
          cabinet.light(c, side * .44, 2.13, .84, .26, .22, .08)
          cabinet.light(c, side * .19, 1.83, .84, .13, .21, .08)
        }
        cabinet.box(c, 0, 1.31, .83, 1.72, .19, .54)
        cabinet.put('pillar', ivory, -.43, 1.5, .94, .13, .32, .13)
      }
    }
  }
  ring(root, 0xff81da, 3.39, .088, 0, 4.4, -10.72)
  ring(root, mint, 3.19, .035, 0, 4.4, -10.72)
  sign(root, '1 UP   /   2 UP', 0, 4.4, -10.49, 7.6, 1.71, '#1b123f', '#77ffe6')
}

export function interior(scene: T.Scene, index: number) {
  const root = group(scene)
  const s = new Scenery(), space = new Space({ west: -9.78, east: 9.78, north: -10.72, south: 10.38 })
  const { duck: spot, color } = sites[index]
  const wall = [0x74a3a7, 0xc4704c, 0x2d2459][index]
  s.box(index === 2 ? ink : 0x986147, 0, -.11, 0, 20.5, .21, 22.5)
  s.box(index === 2 ? ink : 0x394064, 0, 8.62, 0, 20.5, .31, 22.5)
  for (const side of [-1, 1]) {
    s.box(wall, 0, 4.2, side * 11.12, 20.3, 8.68, .28)
    s.box(wall, side * 10.12, 4.2, 0, .28, 8.68, 22.5)
    s.light(color, side * 9.93, 3.61, 0, .09, .13, 22)
    for (const z of [-7, 0, 7]) {
      s.box(ink, side * 9.92, 5.93, z, .24, 3, 5.4)
      s.light(index === 2 ? 0x744ddd : 0xffd599, side * 9.76, 5.93, z, .14, 2.65, 5.06)
      s.box(ink, side * 9.63, 5.93, z, .19, 2.65, .16)
      s.light(index === 2 ? color : 0xfff1ce, side * 4, 8.19, z, .37, .17, 4.7)
    }
  }
  s.box(ink, 0, 1.97, 10.86, 4.4, 4, .23)
  s.light(color, 0, 1.97, 10.71, 4.1, 3.88, .09)
  s.box(index === 2 ? 0x272747 : 0x376980, 0, 1.86, 10.61, 3.75, 3.72, .09)
  s.box(ink, 0, 1.9, 10.49, .13, 3.8, .14)
  sign(root, 'TO THE STREET', 0, 4.57, 10.74, 4.73, .92, '#101b38', color, Math.PI)
  const furnish = [gym, cafe, arcade][index]
  furnish(root, s, space)
  s.build(root)
  const prize = duck(root)
  prize.scale.setScalar(.87)
  prize.position.set(spot.x, .85, spot.z)
  const lamp = new T.PointLight(color, 21, 5.5)
  lamp.position.set(spot.x, 1.36, spot.z)
  root.add(lamp)
  root.visible = false
  return {
    root, space,
    update(t: number, found: boolean) {
      prize.visible = lamp.visible = !found
      prize.rotation.y = t * 1.7
      prize.position.y = .86 + Math.sin(t * 3.2) * .14
    },
  }
}
