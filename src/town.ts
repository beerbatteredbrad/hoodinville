import * as T from 'three'
import { Scenery, coral, glow, group, halfPi, ink, ivory, mint, part, ring, sign, tau } from './art.ts'
import { highSchool } from './campus.ts'
import { district } from './district.ts'
import { residential, windowPane } from './homes.ts'
import { bounds, distance, ground, pavement, sites, Space, spots, start, streets, type Spot } from './map.ts'
import { bulb, halo, metal, siding, unlit } from './materials.ts'
import { bears as clearing } from './neighbors.ts'
import { landscape, shrub } from './plants.ts'
import { collected, type Progress } from './progress.ts'
import { along, Paving } from './roads.ts'
import { rotaryPark } from './rotary.ts'
import { highway } from './skyway.ts'

const trim = 0xffecd0

function landmark(root: T.Group, s: Scenery, space: Space, roads: Paving, i: number) {
  if (i === 0) return highSchool(root, s, space, roads)
  const { door: { x, z }, width: w, name, color } = sites[i]
  const y = ground(x, z)
  const wall = i === 1 ? 0xf19952 : 0x57408b
  const h = i === 1 ? 5.5 : 6.8
  const a = s.at(x, y, z - 2)
  roads.rect(x, z + 3, w + 3, 14, 0, .07, 0xf2ecdf, 'concrete')
  roads.rect(x, z + 10, 4.5, 17, 0, .082, 0xffeed7, 'concrete')
  roads.pool(x, z + 1.38, 9)
  space.block(x, z - 11, w, 18, y + h)
  a.box(wall, 0, h * .5, -9, w, h + .3, 18, 0, siding)
  a.box(ink, 0, h, -9, w + .83, .6, 18.69)
  a.light(color, 0, h - .39, .04, w, .17, .2)
  a.box(ink, 0, 2.01, .12, 6.13, 4.04, .36)
  for (const dir of [-1, 1]) {
    a.box(0xacf2ff, dir * 1.17, 1.86, .34, 2.22, 3.65, .15, 0, unlit)
    a.light(color, dir * 2.94, 2, .35, .14, 4, .24)
    a.light(ivory, dir * .33, 1.63, .5, .12, .88, .11)
    for (let offset = 5.3; offset < w / 2 - 1; offset += 3.2) {
      windowPane(a, dir * offset, 2.23, .04, 2.63, true, 2.68)
    }
    a.box(ink, dir * (w / 2 - 1), .43, 2.8, 2.7, .81, 2)
    shrub(a, dir * (w / 2 - 1), .58, 2.8, 2.62)
  }
  a.box(ink, 0, 4.27, 1.03, 9, .41, 4.07)
  a.light(color, 0, 4.22, 3.08, 9, .19, .09)
  a.box(ink, 0, 5.24, 2.63, 9.32, 1.74, .87)
  sign(root, name.toUpperCase(), x, y + 5.26, z + 1.09, 9.04, 1.6, '#182444', color)
  if (i === 1) {
    for (let j = -11; j <= 11; j++)
      a.put('box', j % 2 ? ivory : coral, j * .94, 4.25, 1.47, .94, .32, 3.63, 0, .23)
    a.put('taper', 0xffe4b7, -7.3, 7.51, -2, 3.36, 3.9, 3.36, 0, Math.PI)
    a.put('pillar', 0x513542, -7.3, 9.57, -2, 3.76, .58, 3.76)
    a.put('pillar', 0xe4473f, -7.3, 7.54, -2, 3.13, 1.5, 3.13)
  } else {
    for (let j = -2; j <= 2; j++) {
      a.light(j % 2 ? mint : color, j * 5.3, 7.56 - Math.abs(j) * .35, -.42, 4.7, .32, .6)
    }
    a.put('crystal', mint, 0, 10.2, -2.05, 3.6, 4, 3.6)
  }
}

function gate(root: T.Group, spot: Spot) {
  const { x, z, angle, color } = spot
  const duel = 'rival' in spot
  const base = group(root, x, ground(x, z) + .12, z)
  base.rotation.y = angle
  part(base, 'pillar', ink, 0, .02, 0, 5.45, .14, 5.45)
  ring(base, color, 2.52, .05, 0, .105, 0, true)
  const axis = group(base, 0, 2.89, 0)
  ring(axis, ink, 2.63, .24)
  ring(axis, color, 2.45, .085, 0, 0, .12)
  ring(axis, color, 2.45, .085, 0, 0, -.12)
  const spinner = group(axis)
  for (let n = 0; n < 12; n++) {
    const arm = group(spinner)
    arm.rotation.z = n * tau / 12
    part(arm, 'round', n % 3 ? 0x3a4466 : ivory, 0, 2.73, 0, .87, .41, .59)
    part(arm, 'box', color, 0, 2.78, 0, .51, .16, .65, true)
  }
  const disc = new T.Mesh(new T.CircleGeometry(2.47, 64), new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    uniforms: { time: { value: 0 }, tint: { value: new T.Color(color) } },
    vertexShader: `varying vec2 v;
      void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 v; uniform vec3 tint; uniform float time;
      void main(){
        float r=length(v),a=atan(v.y,v.x);
        float ripples=pow(.5+.5*sin(27.*r+3.*a+time*3.),5.);
        float rim=pow(r,4.)+.22*ripples;
        gl_FragColor=vec4(mix(vec3(.015,.035,.17),tint,rim),.67+.33*rim);
        #include <colorspace_fragment>
      }`,
  }))
  axis.add(disc)
  const star = part(axis, 'crystal', color, 0, 0, .26, 1.05, 1.64, 1.05, true)
  glow(star, color, 4)
  if (duel) {
    base.scale.setScalar(.81)
    for (const side of [-1, 1]) {
      const face = group(axis, 0, 0, side * .36)
      face.rotation.y = side > 0 ? 0 : Math.PI
      sign(face, 'VS', 0, 0, 0, 2.37, 1.57, '#13203e', color).material.side = T.FrontSide
      sign(face, spot.name.toUpperCase(), 0, 3.35, 0, 5.81, .81, '#13203e', color).material.side = T.FrontSide
      for (const dir of [-1, 1])
        part(face, 'box', color, dir * 1.45, 0, 0, .136, 1.59, .1, true).rotation.z = -.24
    }
  }
  const beam = new T.Mesh(new T.CylinderGeometry(.65, .23, 32, 12), new T.MeshBasicMaterial({
    color, transparent: true, depthWrite: false, opacity: .29, blending: T.AdditiveBlending,
  }))
  beam.position.y = 21
  base.add(beam)
  return (time: number, done: boolean, scenic: boolean) => {
    base.visible = !scenic
    spinner.rotation.z = time * (done ? .11 : .45)
    star.rotation.y = time * 2
    star.position.y = Math.sin(time * 2) * .27
    disc.material.uniforms.time.value = time
    beam.visible = !done
    star.visible = !duel && !done
    disc.visible = duel || !done
  }
}

function furniture(root: T.Group, s: Scenery) {
  const signs: [number, number, string, number][] = [
    [109, -41.5, 'Little Bear Creek Pl', -halfPi], [109, -103, 'NE 195th St', 0],
    [124, -88, '136th Ave NE', -halfPi], [-409, -88, '131st Ave NE', halfPi],
    [111, 152, 'NE 192nd St', 0], [-182, 148, 'Firefly Trail', 0],
    [-104, 134, 'Firefly Trail', halfPi], [110, 27, 'NE 193rd Pl', 0],
  ]
  for (const [x, z, label, angle] of signs) {
    const y = ground(x, z)
    s.put('pillar', 0xced9cd, x, y + 1.5, z, .11, 3.1, .11)
    sign(root, label, x, y + 3, z, 3.48, .59, '#087969', '#fff9df', angle)
  }
  for (const [x, z, angle] of [[105, -30.6, -halfPi], [123, -87, .04], [-409, -89, .3]]) {
    const y = ground(x, z)
    s.put('pillar', 0xcbc8bd, x, y + 1.21, z, .102, 2.5, .102)
    const pole = group(root, x, y + 2.41, z)
    pole.rotation.y = angle
    const octagon = new T.Mesh(new T.CircleGeometry(.51, 8, Math.PI / 8), new T.MeshBasicMaterial({ color: 0xdc3225, side: T.DoubleSide }))
    pole.add(octagon)
    sign(pole, 'STOP', 0, 0, .011, .82, .4, '#dc3225')
  }
}

function curbside(root: T.Group, s: Scenery, paving: Paving) {
  const iron = 0x564e49
  const grade = (x: number, z: number) => s.at(x, ground(x, z), z, 0, 0,
    Math.atan(ground(x + .5, z) - ground(x - .5, z)))
  for (const x of [4.6, 35.8, 80.3, 102]) for (const side of [-1, 1]) {
    const z = start.z + (pavement(streets[0]) - .208) * side
    const grate = grade(x, z)
    grate.box(0x201f23, 0, .037, 0, .817, .036, .353)
    for (let i = -5; i <= 5; i++) grate.box(iron, i * .073, .055, 0, .03, .025, .348, 0, metal)
    for (const k of [-1, 0, 1]) grate.box(iron, 0, .058, k * .162, .82, .02, .026, 0, metal)
  }
  for (const [x, z] of [[1.17, -37.39], [45.9, -34.79], [86.1, -37.17]]) {
    const cover = grade(x, z)
    cover.put('pillar', 0x292a2e, 0, .007, 0, .728, .034, .728)
    cover.put('pillar', iron, 0, .021, 0, .653, .019, .653, 0, 0, 0, metal)
    for (let i = -3; i <= 3; i++) cover.box(0x333134, 0, .033, i * .068, .53 - i * i * .021, .006, .019)
  }
  for (const [x, z, angle] of [[2.95, -40.72, halfPi], [39.1, -40.55, -halfPi], [53.5, -30.73, -halfPi]]) {
    const y = ground(x, z), post = s.at(x, y, z, angle)
    post.put('pillar', 0x99978c, 0, 1.17, 0, .06, 2.37, .06, 0, 0, 0, metal)
    post.box(0xecebe2, 0, 2.13, .04, .43, .591, .026)
    for (const dir of [-1, 1]) post.box(0x933632, 0, 2.13 + dir * .259, .055, .379, .025, .012)
    sign(root, 'NO', x + .063 * Math.sin(angle), y + 2.25, z, .292, .215, '#ecebe2', '#ac3029', angle)
    sign(root, 'PARKING', x + .063 * Math.sin(angle), y + 2.061, z, .38, .157, '#ecebe2', '#ac3029', angle)
  }
  const x = 2.34, z = -40.79, hydrant = s.at(x, ground(x, z), z)
  hydrant.put('pillar', 0xe3a934, 0, .432, 0, .238, .824, .238)
  for (const level of [.152, .637, .819]) hydrant.put('pillar', 0xe6ae3b, 0, level, 0, .314, .057, .314)
  hydrant.put('ball', 0xf9c24c, 0, .85, 0, .305, .223, .305)
  hydrant.put('pillar', 0xd29530, 0, .96, 0, .097, .09, .097)
  hydrant.put('pillar', 0xf0c14c, 0, .56, 0, .163, .49, .163, 0, 0, halfPi)
  hydrant.put('pillar', 0xb98322, 0, .495, .128, .204, .163, .204, 0, halfPi)
  paving.shade(x, z, .56, .49)
}

function streetlights(s: Scenery, paving: Paving) {
  const flare = new T.PlaneGeometry()
  const iron = 0x222630
  const lantern = (x: number, z: number, trail = false) => {
    const lamp = s.at(x, ground(x, z), z)
    const h = trail ? 1.31 : 4.57
    const color = trail ? mint : 0xffcb80
    lamp.put('pillar', iron, 0, h / 2, 0, .102, h, .102, 0, 0, 0, metal)
    lamp.put('taper', iron, 0, .23, 0, .24, .53, .24)
    lamp.put('pillar', iron, 0, h - .29, 0, .159, .27, .159)
    lamp.put('taper', color, 0, h, 0, .354, .5, .354, 0, Math.PI, 0, bulb)
    lamp.put('cone', iron, 0, h + .381, 0, .617, .298, .617)
    lamp.put('pillar', iron, 0, h + .235, 0, .591, .057, .591)
    lamp.put('pillar', iron, 0, h + .53, 0, .086, .17, .086)
    for (let j = 0; j < 4; j++) {
      const arm = lamp.at(0, h, 0, j * halfPi + .4)
      arm.put('box', iron, 0, 0, .16, .034, .52, .036, 0, .162)
      arm.put(flare, color, 0, 0, .245, 4.3, 4.3, 1, 0, 0, 0, halo)
    }
    paving.pool(x, z, trail ? 3.55 : 8.87)
  }
  for (const street of streets) {
    if (street === streets[0] || street.kind === 3) continue
    const trail = street.kind === 2
    along(street, trail ? 13 : 43, 8, (x, z, dx, dz, i) => {
      const offset = (pavement(street) + .47) * (i % 2 ? -1 : 1)
      lantern(x + dz * offset, z - dx * offset, trail)
    })
  }
  for (const [x, z] of [[-29, -48.7], [-11.5, -51.96], [-9.8, -24.4], [17.8, -40.55],
    [35.2, -30.64], [64.8, -40.55], [81.7, -30.64], [101.5, -40.55]]) lantern(x, z)
}

function picnic(root: T.Group, s: Scenery, paving: Paving) {
  const { x, z } = clearing
  const y = ground(x, z)
  for (let u = -3; u <= 3; u++) for (let v = 0; v < 4; v++)
    paving.rect(x + u * .61, z + v * .61, .61, .61, 0, .092, (u + v) % 2 ? 0xf4433c : 0xffeacf)
  const table = s.at(x, y, z)
  table.box(0xab5832, .1, .4, 1.31, 1.06, .59, .72)
  table.box(ivory, .1, .7, 1.31, 1.14, .09, .79)
  for (const i of [-1, 0, 1]) table.put('rock', i ? 0xff3816 : 0x66b04c, .1 + i * .28, .88, 1.31, .31, .31, .31)
  const bears = [-1, 1].map((side, i) => {
    const bx = x + side * .96
    const base = ground(bx, z) + .09
    const bear = group(root, bx, base, z)
    bear.scale.setScalar(i ? .83 : 1.22)
    const fur = i ? 0xb66438 : 0x60343b
    part(bear, 'ball', fur, 0, .55, 0, 1.04, 1.14, .93)
    part(bear, 'ball', trim, 0, .49, .28, .72, .76, .42)
    part(bear, 'ball', fur, 0, 1.44, 0, 1.34, 1.2, 1.16)
    part(bear, 'ball', trim, 0, 1.29, .51, .53, .39, .3)
    part(bear, 'ball', ink, 0, 1.37, .66, .21, .15, .14)
    part(bear, 'round', i ? mint : coral, 0, .96, 0, 1.07, .17, .94)
    for (const d of [-1, 1]) {
      part(bear, 'ball', ink, d * .25, 1.51, .535, .12, .15, .084)
      part(bear, 'ball', fur, d * .48, 1.88, 0, .49, .51, .41)
      part(bear, 'ball', 0xff9874, d * .48, 1.88, .12, .3, .34, .23)
      part(bear, 'ball', fur, d * .373, .22, .38, .43, .43, .52)
    }
    const paw = group(bear, side * .468, .82, .12)
    part(paw, 'ball', fur, 0, -.27, 0, .41, .73, .41)
    return { bear, paw, side, base }
  })
  let greeting = false
  return (time: number, player: T.Vector3) => {
    const d = distance(player, clearing)
    const near = d < 6 && Math.abs(player.y - y) < 4
    const found = near && !greeting
    if (near) greeting = true
    else if (d > 14) greeting = false
    for (const { bear, paw, side, base } of bears) {
      bear.visible = d < 105
      bear.position.y = base + (near ? .29 * Math.abs(Math.sin(time * 7 + side)) : 0)
      bear.rotation.y = d < 20 ? Math.atan2(player.x - bear.position.x, player.z - z) : 0
      paw.rotation.z = side * (d < 20 ? 2.32 + .47 * Math.sin(time * 9) : .31)
    }
    if (found) return new T.Vector3(x, y + 2.5, z)
  }
}

export function neighborhood(parent: T.Scene) {
  const root = group(parent)
  const staticArt = group(root)
  const space = new Space(bounds, (x, z) => ground(x, z) + .11)
  const s = new Scenery(), paving = new Paving()
  sites.forEach((_, i) => landmark(root, s, space, paving, i))
  rotaryPark(root, s, space, paving)
  highway(root, s, space, paving)
  const festival = district(root, s, space, paving)
  furniture(root, s)
  curbside(root, s.nearby(), paving)
  streetlights(s, paving)
  const greet = picnic(root, s, paving)
  residential(s, space, paving)
  landscape(s, space, paving)
  const animate = paving.build(root)
  s.build(staticArt)
  const gates = spots.filter(s => s.gate).map(spot => ({ spot, update: gate(root, spot) }))
  return {
    root, space,
    update(time: number, position: T.Vector3, save: Progress, eye: T.Vector3, night: boolean, scenic: boolean) {
      animate(time, night, eye)
      festival(time)
      for (const m of staticArt.children) {
        if (m instanceof T.InstancedMesh && m.boundingSphere)
          m.visible = m.boundingSphere.distanceToPoint(eye) < m.userData.range
      }
      gates.forEach(({ spot, update }) => update(time, collected(save, spot), scenic))
      return scenic ? undefined : greet(time, position)
    },
  }
}
