import * as T from 'three'
import { activities, type Activity, type FreeThrow } from './activities.ts'
import { contactShadow, coral, donut, glow, group, halfPi, ink, ivory, mint, part, ring, Scenery, tau } from './art.ts'
import type { Zone } from './charts.ts'
import { bicycle, glider, skateboard } from './gear.ts'
import { clamp, distance, ground, type Space } from './map.ts'
import type { Runner } from './motion.ts'
import { neighbors, type Neighbor } from './neighbors.ts'

const honey = 0xffb533
const cream = 0xffe7ae

function basketball(parent: T.Object3D) {
  const ball = group(parent)
  part(ball, 'ball', 0xd56623, 0, 0, 0, .54, .54, .54)
  ring(ball, ink, .27, .011, 0, 0, 0, true)
  ring(ball, ink, .27, .011).rotation.y = halfPi
  return ball
}

function speechBubble() {
  const canvas = document.createElement('canvas')
  canvas.width = 192
  canvas.height = 144
  const pen = canvas.getContext('2d')!
  pen.fillStyle = '#ffc356'
  pen.beginPath()
  pen.roundRect(6, 6, 180, 106, 50)
  pen.fill()
  pen.beginPath()
  pen.moveTo(72, 100); pen.lineTo(78, 140); pen.lineTo(123, 100)
  pen.fill()
  pen.fillStyle = '#13203e'
  for (const x of [54, 96, 138]) {
    pen.beginPath()
    pen.arc(x, 58, 12, 0, tau)
    pen.fill()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.SpriteMaterial({ map, transparent: true, depthWrite: false })
}

const outfits = {
  mechanic: [0x138e89, coral, 0xf5af79, 0x662d23],
  skater: [0x7135bf, 0xa6ef50, 0xc67245, 0x422033],
  filmer: [0x24395d, 0xff8ab1, 0xf4a172, 0x402133],
  student: [0xffb131, 0x266197, 0x965037, 0x26152d],
  hooper: [0x156353, ivory, 0xbc6943, 0x301935],
  dj: [0x984ebe, mint, 0xf5b17d, 0x663823],
  pilot: [0x286cc1, honey, 0xa5573c, 0x291e33],
  baker: [0xd94569, ivory, 0xf4a172, 0x713f33],
}

function person(root: T.Group, kind: keyof typeof outfits) {
  const baker = kind === 'baker', pilot = kind === 'pilot', skater = kind === 'skater'
  const [shirt, trim, skin, hair] = outfits[kind]
  const head = group(root, 0, 1.62)
  const suit = new Scenery()
  suit.put('round', ink, 0, .67, 0, .58, .32, .429)
  suit.put('round', shirt, 0, 1.018, 0, .69, .72, .474)
  suit.put('round', trim, 0, .956, .238, .49, .537, .036)
  suit.put('round', shirt, 0, .937, .261, .342, .229, .026)
  suit.put('round', ivory, 0, 1.27, 0, .59, .122, .491)
  suit.put('round', trim, 0, 1.305, 0, .55, .093, .522)
  const arms = [-1, 1].map(d => {
    suit.put('round', ink, d * .17, .398, 0, .24, .62, .293)
    suit.put('round', trim, d * .188, .134, .04, .308, .2, .458)
    suit.put('round', ivory, d * .188, .054, .04, .318, .089, .473)
    const arm = group(root, d * .392, 1.21)
    part(arm, 'round', shirt, 0, -.141, 0, .246, .397, .341)
    part(arm, 'round', trim, 0, -.324, 0, .253, .105, .324)
    part(arm, 'round', skin, 0, -.441, 0, .194, .256, .23)
    part(arm, 'ball', skin, 0, -.572, .015, .253, .261, .273)
    return arm
  })
  if (kind === 'student') {
    suit.put('round', trim, 0, 1.04, -.32, .72, .74, .42)
    for (const side of [-1, 1]) suit.put('round', trim, side * .253, 1.14, .225, .084, .52, .11)
  } else if (kind === 'filmer') {
    part(arms[0], 'round', ink, 0, -.69, .12, .42, .056, .24)
    part(arms[0], 'ball', mint, -.128, -.72, .166, .073, .04, .073, true)
  } else if (kind === 'hooper') {
    basketball(arms[0]).position.set(0, -.64, .22)
    for (const side of [-1, 1]) suit.box(trim, side * .064, .94, .28, .055, .146, .022)
  }
  suit.build(root)
  const face = new Scenery()
  face.put('round', skin, 0, 0, 0, .693, .632, .623)
  face.put('round', hair, 0, .058, -.164, .751, .651, .439)
  face.put('ball', skin, 0, -.039, .324, .131, .112, .107)
  face.put('round', ivory, 0, -.147, .312, .174, .067, .026)
  for (const d of [-1, 1]) {
    face.put('ball', skin, d * .35, -.037, 0, .13, .187, .115)
    face.put('round', ink, d * .147, .037, .317, .062, .098, .031)
    face.put('round', hair, d * .148, .134, .319, .135, .038, .032, 0, 0, d * .19)
    face.put('round', 0xf37c69, d * .221, -.055, .302, .108, .04, .047)
    if (baker) face.put('ball', hair, d * .088, -.091, .342, .222, .091, .083, 0, 0, -d * .32)
    if (pilot) {
      face.put('round', honey, d * .155, .055, .331, .335, .228, .134)
      face.put('round', 0x164570, d * .155, .055, .364, .288, .188, .104)
      face.put('round', mint, d * .155 - .075, .086, .415, .048, .08, .017, 0, 0, -.49)
    }
  }
  if (baker) {
    face.put('pillar', ivory, 0, .375, 0, .76, .345, .743)
    for (let i = -1; i <= 1; i++) face.put('ball', ivory, i * .279, .566 - Math.abs(i) * .064, 0, .521, .497, .79)
    const pastry = donut(arms[0], 0, -.624, .171, .181)
    pastry.rotation.y = -.33
  } else if (kind === 'hooper' || kind === 'dj') {
    face.put('ball', hair, 0, .28, 0, .84, .47, .77)
    face.put('round', trim, 0, .22, 0, .843, .099, .765)
    if (kind === 'dj') for (const d of [-1, 1]) {
      face.put('pillar', ink, d * .403, .01, 0, .39, .162, .39, 0, 0, halfPi)
      face.put('pillar', trim, d * .481, .01, 0, .265, .049, .265, 0, 0, halfPi)
    }
  } else {
    face.put('ball', trim, 0, .219, -.026, .878, .554, .879)
    face.put('round', ink, 0, .233, skater ? -.342 : .342, .74, .082, .494)
    face.put('round', shirt, 0, .33, .352, .263, .177, .057)
    face.put('box', ivory, 0, .332, .386, .094, .096, .026, 0, 0, Math.PI / 4)
    if (kind === 'mechanic') for (const dir of [-1, 1])
      face.put('ball', hair, dir * .352, -.258, -.19, .24, .57, .32, 0, 0, dir * .19)
  }
  face.build(head)
  return (t: number, close: boolean, dancing: boolean) => {
    head.rotation.z = .069 * Math.sin(t * 2.3) + (close ? .078 : 0)
    const lift = kind === 'filmer' ? -1.93 : kind === 'hooper' ? -.88 : baker ? -1.23 : -.22
    arms[0].rotation.set(lift, 0, dancing ? -2 + .54 * Math.cos(t * 8) : -.21)
    arms[1].rotation.z = close || dancing ? 2.37 + .413 * Math.sin(8 * t) : .18
  }
}

function mammal(root: T.Group, dog: boolean) {
  const fur = dog ? 0xd98029 : 0x727891
  const paws = dog ? cream : ink
  const head = group(root, 0, dog ? .742 : 1.089, dog ? .305 : .034)
  const tail = group(root, 0, .346, -.359)
  const s = new Scenery()
  s.put('ball', fur, 0, dog ? .432 : .563, 0, .788, dog ? .621 : .931, dog ? 1.23 : .752)
  s.put('ball', cream, 0, dog ? .37 : .5, .287, .57, .588, .541)
  s.put('round', dog ? coral : mint, 0, dog ? .619 : .803, dog ? .258 : .041, .754, .177, .651)
  for (const d of [-1, 1]) {
    s.put('ball', paws, d * .218, .169, .336, .242, .327, .326)
    if (dog) s.put('ball', paws, d * .218, .169, -.345, .242, .327, .326)
    else s.put('ball', ink, d * .355, .587, .209, .207, .49, .297, 0, .144, -d * .44)
  }
  s.build(root)
  for (let i = 0; i < (dog ? 2 : 6); i++)
    part(tail, 'ball', i % 2 ? paws : fur, 0, i * .103, -i * .14, .311, .328, .277)
  s.put('round', fur, 0, 0, 0, .914, .706, .716)
  s.put('round', dog ? cream : ink, 0, .03, .293, dog ? .185 : .889, .364, .211)
  s.put('ball', cream, 0, -.116, .348, .549, .356, .366)
  s.put('ball', ink, 0, -.07, .523, .166, .119, .108)
  s.put('round', 0xf66c85, 0, -.244, .473, .136, .18, .083)
  for (const d of [-1, 1]) {
    s.put('cone', fur, d * .317, .408, -.026, .354, .514, .373, 0, 0, -d * .33)
    s.put('cone', 0xff9f96, d * .32, .409, .029, .235, .351, .338, 0, 0, -d * .33)
    s.put('ball', dog ? ink : honey, d * .223, .071, dog ? .367 : .399, .118, .153, .089)
    s.put('ball', ivory, d * .223 + .02, .103, dog ? .407 : .439, .035, .042, .024)
  }
  if (!dog) {
    s.put('pillar', honey, 0, .394, 0, .486, .161, .471)
    for (let i = -1; i <= 1; i++) s.put('cone', honey, i * .151, .533, 0, .184, .272, .215)
  }
  s.build(head)
  return (t: number, close: boolean, dancing: boolean) => {
    tail.rotation.y = (close ? .926 : .431) * Math.sin(t * (dog ? 12 : 4))
    head.rotation.z = .14 * Math.sin(t * (dancing ? 12 : 2.4)) + (close ? .22 : 0)
  }
}

function librarian(root: T.Group) {
  const s = new Scenery()
  for (let i = 0; i < 4; i++) {
    const book = s.at(0, .093 + i * .177, 0, Math.sin(i * 4) * .36)
    book.box([coral, 0x3c75d4, honey, mint][i], 0, 0, 0, 1.17, .177, .77)
    book.box(ivory, 0, 0, .029, 1.12, .105, .746)
  }
  s.put('ball', 0x865342, 0, 1.24, 0, 1.029, 1.14, .933)
  s.put('ball', cream, 0, 1.172, .286, .824, .918, .549)
  const head = group(root, 0, 1.822)
  for (const d of [-1, 1]) {
    s.put('ball', honey, d * .243, .781, .174, .284, .158, .439)
    s.put('ball', 0x582b34, d * .457, 1.232, 0, .318, .772, .632, 0, 0, d * .263)
    part(head, 'cone', 0x865342, d * .426, .335, 0, .43, .48, .469).rotation.z = -d * .36
    part(head, 'ball', cream, d * .276, 0, .263, .64, .659, .41)
    part(head, 'ball', ink, d * .235, .041, .464, .224, .271, .096)
    part(head, 'ball', ivory, d * .235 + .042, .092, .513, .065, .079, .03)
    ring(head, 0x12bba7, .263, .035, d * .269, .034, .493)
  }
  part(head, 'round', 0x865342, 0, 0, 0, 1.22, .871, .786)
  part(head, 'cone', honey, 0, -.133, .481, .189, .237, .231).rotation.x = Math.PI
  s.build(root)
  return (t: number, close: boolean) => {
    head.rotation.z = .114 * Math.sin(t * 2.2) - (close ? .147 : 0)
    head.rotation.y = close ? 0 : .42 * Math.sin(t * 2)
  }
}

function castMember(parent: T.Object3D, who: Neighbor, bubble: T.SpriteMaterial) {
  const { x, z, kind } = who
  const y = who.room === undefined ? ground(x, z) + .1 : .025
  const root = group(parent, x, y, z)
  const model = group(root)
  const dog = kind === 'dog'
  const animate = kind === 'bears' ? undefined : kind === 'owl' ? librarian(model) :
    dog || kind === 'raccoon' ? mammal(model, dog) : person(model, kind)
  const board = dog ? skateboard(root) : undefined
  if (board) board.scale.setScalar(.84)
  if (kind !== 'bears') contactShadow(root).position.y = .023
  const height = dog ? .69 : kind === 'raccoon' ? 1.03 : kind === 'owl' ? 1.61 : 1.41
  const marker = new T.Sprite(bubble)
  root.add(marker)
  if (kind === 'mechanic' || kind === 'skater' || kind === 'pilot') {
    const prop = kind === 'mechanic' ? bicycle(root).root : kind === 'skater' ? skateboard(root) : glider(root)
    prop.scale.setScalar(.872)
    if (kind === 'mechanic') prop.position.set(.95, -.04, -.21)
    if (kind === 'skater') prop.position.set(-.73, .697, .035)
    if (kind === 'pilot') prop.position.set(-2.72, -1.36, -2.66)
    prop.rotation.set(kind === 'skater' ? halfPi : 0, kind === 'mechanic' ? .23 : .97, kind === 'skater' ? -.21 : .08)
  }
  root.visible = false
  return { who, root, model, height, y, marker, board, animate }
}

export class Playthings {
  private stations: ReturnType<Playthings['station']>[]
  private ball: T.Group
  shot?: FreeThrow
  streak = 0

  constructor(scene: T.Scene) {
    this.stations = activities.map(p => this.station(scene, p))
    this.ball = basketball(scene)
  }

  private station(scene: T.Scene, item: Activity) {
    const { x, z, use } = item
    const root = group(scene, x, item.room === undefined ? ground(x, z) + .11 : .03, z)
    const high = use === 'coffee' || use === 'arcade'
    const marker = part(root, 'crystal', mint, 0, 0, 0, .31, .48, .31, true)
    glow(marker, mint, 4)
    const base = high ? 1.37 : .05
    const pulse = ring(root, mint, high ? .39 : 1.19, .028, 0, base, 0, true)
    const prop = group(root)
    if (use === 'hoops') {
      basketball(prop)
      prop.position.y = .6
    } else if (use === 'bounce') {
      part(root, 'pillar', ink, 0, .043, 0, 2.47, .14, 2.47)
      donut(prop, 0, 0, 0, .77).rotation.x = -halfPi
      pulse.position.y = .22
    } else if (use === 'jam') {
      prop.rotation.y = -.35
      part(prop, 'round', ink, 0, .61, 0, 1.82, 1.08, .63)
      part(prop, 'round', honey, 0, 1.19, 0, .89, .24, .16)
      for (const side of [-1, 1]) {
        part(prop, 'pillar', 0x412351, side * .48, .56, .32, .68, .073, .68).rotation.x = halfPi
        ring(prop, mint, .31, .036, side * .48, .56, .38)
        part(prop, 'ball', coral, side * .48, .56, .35, .29, .29, .15, true)
      }
      for (let n = -4; n <= 4; n++) part(prop, 'box', n % 2 ? honey : mint, n * .158, 1, .32, .113, .074, .07, true)
    } else if (use === 'coffee') {
      prop.position.y = base + .33
      part(prop, 'taper', ivory, 0, 0, 0, .49, .66, .49).rotation.x = Math.PI
      part(prop, 'pillar', coral, 0, 0, 0, .47, .24, .47)
      part(prop, 'pillar', ink, 0, .34, 0, .56, .086, .56)
      part(prop, 'crystal', mint, 0, 0, .235, .21, .21, .045, true)
    } else {
      for (let i = -2; i <= 2; i++)
        part(prop, 'box', i % 2 ? honey : mint, i * .19, 2.78, .027, .16, .16, .071, true)
    }
    return { root, prop, marker, pulse, item, base }
  }

  update(t: number, player: Runner, zone: Zone, scenic: boolean, dancing: boolean) {
    const room = zone.kind === 'room' ? zone.index : undefined
    for (const { item, root, prop, marker, pulse, base } of this.stations) {
      const d = distance(player.pos, item)
      root.visible = !scenic && !('fight' in zone) && item.room === room && d < 65
      if (!root.visible) continue
      const party = item.use === 'jam' && dancing && d < 12
      marker.visible = d > 1.65
      marker.position.y = base + 1.92 + .17 * Math.sin(3.4 * t)
      marker.rotation.y = 3 * t
      pulse.scale.setScalar(party ? 1 + (t * 4) % 3 : 1 + .064 * Math.cos(t * 4))
      if (item.use === 'hoops') {
        prop.visible = this.shot?.rim !== item.rim
        prop.position.y = .31 + .56 * Math.abs(Math.sin(3.36 * t))
      } else if (item.use === 'bounce') {
        prop.rotation.y = t
        prop.position.y = .48 + .046 * Math.sin(4 * t)
      } else if (item.use === 'jam') prop.scale.y = party ? 1 + .2 * Math.sin(13 * t) : 1
    }
    this.ball.visible = !!this.shot
    if (!this.shot) return
    this.ball.rotation.x = -9 * t
    if (this.shot.position(t, this.ball.position) < 1.21) return
    const result = this.shot
    this.shot = undefined
    this.streak = result.swish ? this.streak + 1 : 0
    return result
  }
}

export class Neighbors {
  private cast: ReturnType<typeof castMember>[]
  danceUntil = 0
  petUntil = 0

  constructor(scene: T.Scene) {
    const bubble = speechBubble()
    this.cast = neighbors.map(who => castMember(scene, who, bubble))
  }

  update(t: number, player: Runner, zone: Zone, follow: boolean, scenic: boolean, chat?: Neighbor) {
    const room = zone.kind === 'room' ? zone.index : undefined
    const p = player.pos
    for (const { who, root, model, marker, board, animate, height, y } of this.cast) {
      const buddy = !!board && follow
      const d = distance(who, p)
      root.visible = !scenic && !('fight' in zone) && room === who.room && (buddy || d < 89)
      if (!root.visible) continue
      if (board) board.visible = buddy
      if (buddy) {
        const cs = Math.cos(player.face), sn = Math.sin(player.face)
        const x = p.x + 1.34 * cs - .78 * sn, z = p.z + 1.34 * sn + .78 * cs
        const onTerrain = player.grounded && p.y === ground(p.x, p.z) + .11
        const h = onTerrain ? clamp(ground(x, z) + .11, p.y - .35, p.y + .35) : p.y
        root.position.set(x, h, z)
      } else root.position.set(who.x, y, who.z)
      const close = buddy || (d < 10 && Math.abs(y - p.y) < 4)
      const angle = Math.atan2(p.x - root.position.x, p.z - root.position.z)
      model.rotation.y = buddy && player.speed > 1 && !chat ? Math.PI - player.face : angle
      if (board) board.rotation.y = Math.PI - player.face
      const dance = close && t < this.danceUntil
      const wiggle = board && t < this.petUntil
      model.rotation.z = wiggle ? .31 * Math.sin(t * 24) : dance ? .24 * Math.sin(t * 10) : 0
      model.position.y = (buddy ? .23 : 0) + (dance || wiggle ? .46 * Math.abs(Math.sin(t * 9)) : 0)
      model.scale.y = 1 + .017 * Math.sin(t * 3.43)
      animate?.(t, close, dance)
      marker.visible = !chat && !buddy && d < 47
      const size = clamp(d * .12, .79, 3.2)
      marker.scale.set(size, size * .75, 1)
      marker.position.y = height + 1.03 + size * .31 + .074 * Math.sin(3.1 * t)
    }
  }

  portrait(camera: T.PerspectiveCamera, space: Space, who: Neighbor) {
    const { root, model, height } = this.cast.find(a => a.who === who)!
    const aim = root.position.clone()
    aim.y += height
    const angle = model.rotation.y
    const wide = camera.aspect >= 1.2
    const reach = (who.kind === 'bears' ? 5.4 : who.kind === 'dog' ? 2.42 : 3.1) * (wide ? 1 : 1.47)
    camera.position.set(reach * Math.sin(angle), .39, reach * Math.cos(angle)).add(aim)
    space.camera(aim, camera.position)
    camera.lookAt(aim)
    camera.setViewOffset(innerWidth, innerHeight, wide ? .23 * innerWidth : 0, wide ? 0 : .246 * innerHeight, innerWidth, innerHeight)
  }
}
