import * as T from 'three'
import { Scenery, contactShadow, glow, group, ink, ivory, mint, part, ring, seeded, sign, tau } from './art.ts'
import { edge, type Duel } from './duel.ts'
import { FighterModel } from './hero.ts'
import { portals } from './map.ts'

function rooftop(root: T.Group) {
  const s = new Scenery(), rand = seeded(154)
  s.box(ink, 0, -.43, 0, 15, .78, 7)
  for (let i = -10; i <= 10; i++) {
    s.box(i % 2 ? 0x47506e : 0x535c79, i * .7, -.066, 0, .69, .13, 6.84)
    s.light(i % 3 ? 0x65799b : ivory, i * .7, .007, 1.36, .09, .01, .25)
  }
  for (const side of [-1, 1]) {
    s.light(mint, 0, .008, side * 1.56, 12, .012, .041)
    s.light(0xffb751, side * (edge + .42), .011, 0, .09, .016, 3.16)
    for (let i = 0; i < 3; i++) {
      const post = s.at(side * (5.69 + i * .48), 0, -2.85)
      post.box(ink, 0, 1.7, 0, .36, 5.21 + i, .51)
      post.light(i === 1 ? ivory : mint, 0, 2, .27, .104, 3.68 + i, .04)
    }
  }
  for (let i = -5; i <= 5; i++) s.box(ink, i * 1.35, .49, -3.22, .085, 1.08, .085)
  for (const y of [.32, .64, 1]) s.box(ink, 0, y, -3.22, 14, .059, .059)
  for (let row = 0; row < 3; row++) for (let i = -14; i <= 14; i++) {
    const h = rand() * (4 + row * 5) + row * 1.7 - 1.7
    const tower = s.at(i * 4.9 + rand() * 2, h, -16 - row * 17 - 5 * rand())
    tower.box([0x182842, 0x263d61, 0x415080][row], 0, -13, 0, 4.5, 26, 4.6)
    tower.box(ink, 0, .32, 0, 2.64, .7, 2.14)
    if (i % 3 === 0) {
      tower.box(ink, 0, 1, 0, .11, 3, .12)
      tower.light(0xff5364, 0, 2.57, 0, .19, .18, .19)
    }
    for (let j = 1; j < 10; j++) for (const x of [-1.43, 0, 1.43]) {
      if (rand() > .55) tower.light(rand() > .5 ? 0xffbe70 : 0x85beee, x, -j * 1.21, 2.32, .89, .39, .06)
    }
  }
  s.build(root)
  for (const r of [1.17, 1.25]) ring(root, ivory, r, .016, 0, .018, 0, true)
}

export class DuelRing {
  readonly root = new T.Group()
  private player = new FighterModel()
  private shadows = [contactShadow(this.root), contactShadow(this.root)]
  private stages = portals.map(({ name, color }) => {
    const stage = group(this.root)
    const rival = new FighterModel(color)
    stage.add(rival.root)
    const dial = group(stage, 0, 1.8, -9)
    ring(dial, color, 4.14, .072)
    ring(dial, ivory, 4.33, .031)
    for (let i = 0; i < 12; i++) {
      const tick = group(dial)
      tick.rotation.z = i * tau / 12
      part(tick, 'box', color, 0, 4.26, 0, .38, .42, .18, true)
    }
    glow(stage, color, 12, 0, 2, -9.5, .32)
    sign(stage, name.toUpperCase(), 0, 4.7, -8.67, 5.29, .79, '#122044', color)
    return { stage, rival, dial }
  })

  constructor(scene: T.Scene) {
    rooftop(this.root)
    this.root.add(this.player.root)
    this.root.visible = false
    scene.add(this.root)
  }

  update(match: Duel, camera: T.PerspectiveCamera, time: number) {
    const { player, rival, stage } = match
    this.stages.forEach((s, i) => { s.stage.visible = i === stage })
    this.stages[stage].dial.rotation.z = time * .17
    this.player.pose(player, time, player.hp ? 0 : match.fall)
    this.stages[stage].rival.pose(rival, time, rival.hp ? 0 : match.fall)
    this.shadows.forEach((shadow, i) => {
      const f = i ? rival : player
      shadow.position.set(f.x, .028, 0)
      shadow.material.opacity = .89 / (1 + f.y)
    })
    const center = (player.x + rival.x) / 2
    const air = Math.max(player.y, rival.y) * (1 - match.fall)
    const height = Math.max(5.41 + air * .58, (Math.abs(player.x - rival.x) + 3.61) / camera.aspect)
    const y = 1.18 + air * .44
    const recoil = match.phase === 'fight' ? match.freeze * Math.sin(time * 132) : 0
    camera.position.set(center + recoil, y + .85, height / (2 * Math.tan(camera.fov * Math.PI / 360)))
    camera.lookAt(center, y + recoil * .35, 0)
  }
}
