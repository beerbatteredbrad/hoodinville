import * as T from 'three'
import { Scenery, glow, group, halfPi, ink, ivory, mint, part, ring, seeded, tau } from './art.ts'
import { arenaRadius, bindingRadius, contactPhase, novaRadius, reach, sweepRadius, type Battle, type Drone } from './battle.ts'
import { sites, Space } from './map.ts'

const pink = 0xff3568
export const magic = { combo: mint, gauntlet: 0xffb42e, vortex: 0xc182ff, nova: 0x52eaff }

function island(root: T.Group, index: number) {
  const theme = group(root)
  const { color } = sites[index]
  const rand = seeded(71 + index)
  const accent = [0x207f86, 0x994463, 0x6048af][index]
  const s = new Scenery()
  const disc = new T.Mesh(new T.CylinderGeometry(22.5, 18, 3.6, 64),
    new T.MeshStandardMaterial({ color: [0x375475, 0x583c68, 0x333461][index], roughness: .53 }))
  disc.position.y = -1.8
  disc.receiveShadow = true
  theme.add(disc)
  for (const radius of [3.6, 4.1, 11, 20.5, 21.4, 22.3])
    ring(theme, radius > 20 ? color : accent, radius, radius === 21.4 ? .15 : .055, 0, .018, 0, true)
  for (let i = 0; i < 24; i++) {
    const a = i * tau / 24
    const spoke = s.at(0, 0, 0, a)
    spoke.box(ink, 0, .013, 12.44, .15, .03, 16.02)
    spoke.light(color, 0, .035, 18.46, .14, .021, 3.02)
    spoke.box(accent, 0, .019, 10.07, 2.04, .03, .42)
    if (i % 3 === 0) {
      spoke.box(ink, 0, .31, 22.21, 1.49, .91, .91)
      spoke.light(color, 0, .83, 22.21, 1.29, .14, .77)
    }
    const r = rand() * 51 + 47, h = rand() * 29 - 7
    const p = s.at(r * Math.sin(a), h, r * Math.cos(a), a)
    const w = 5 + rand() * 12
    p.put('rock', 0x453050, 0, -4, 0, w, 10, w)
    p.put('pillar', ink, 0, .13, 0, w, 1.54, w)
    p.put('pillar', accent, 0, .96, 0, w, .23, w)
    p.put('pillar', color, 0, -.06, 0, w + .29, .24, w + .29, 0, 0, 0, true)
    if (index === 0) {
      for (let j = -1; j <= 1; j++) {
        p.put('box', ivory, j * 2, 4.15, 0, 1.08, 7.22 - Math.abs(j) * 3, 1.27, 0, 0, -.2 * j)
        p.light(color, j * 2, 4.15, -.68, .26, 5.2 - Math.abs(j) * 3, .13)
      }
    } else if (index === 1) {
      p.put('crystal', color, 0, 7, 0, 4.6, 10, 4.6, rand(), 0, .21)
      p.put('crystal', 0xff7248, 3.7, 4, .4, 2.6, 5, 2.9)
    } else {
      p.put('ball', 0x7d6ade, 0, 5, 0, 7, 7, 7)
      p.put('pillar', color, 0, 5, 0, 11, .36, 11, 0, .34, -.38, true)
    }
  }
  for (let j = 0; j < 120; j++) {
    const a = rand() * tau, r = 31 + rand() * 93, w = .48 + rand() * 3
    s.put('crystal', rand() < .4 ? color : accent, r * Math.sin(a), rand() * 56 - 11, r * Math.cos(a), w, 2 * w, w, a, .39, a)
  }
  s.build(theme)
  const arch = group(theme, 0, 14, -65)
  ring(arch, color, 27, .5)
  ring(arch, ivory, 23, .46, 0, 0, 0, false, Math.PI * 1.43)
  ring(arch, color, 22, .17)
  for (let j = 0; j < 6; j++) {
    const mount = group(arch)
    mount.rotation.z = j * tau / 6
    part(mount, 'crystal', color, 0, 27, 0, 3.8, 9.6, 3.8, true)
  }
  theme.visible = false
  return { theme, arch }
}

function sentinel(parent: T.Group) {
  const root = group(parent)
  const core = part(root, 'ball', ink, 0, 0, 0, 1.66, 1.56, 1.55)
  part(root, 'ball', 0xff6728, 0, .19, -.06, 1.81, 1.32, 1.49)
  part(root, 'round', 0x190f35, 0, .04, .65, 1.44, .86, .49)
  const eye = part(root, 'ball', pink, 0, .04, .89, .54, .54, .21, true)
  part(root, 'ball', 0xfff5b5, 0, .04, 1, .22, .22, .09, true)
  const flare = glow(eye, pink, 5, 0, 0, .3)
  const rotor = group(root)
  for (const dir of [-1, 1]) {
    const wing = group(root, dir * 1.06, .09, -.04)
    wing.rotation.z = -dir * .41
    part(wing, 'round', ivory, 0, .17, 0, .49, 1.42, .82)
    part(wing, 'round', ink, 0, .61, .07, .56, .44, .78)
    part(wing, 'box', pink, 0, .44, .47, .39, .1, .09, true)
    part(wing, 'cone', 0xffc73b, 0, -.76, 0, .27, .73, .27, true).rotation.x = Math.PI
    const half = ring(rotor, pink, 1.46, .043, 0, 0, 0, false, 2.11)
    half.rotation.z = dir * halfPi
  }
  const warning = ring(root, 0xffd32b, .71, .048, 0, .04, 1.03)
  const bind = group(root)
  for (const dir of [-1, 1]) {
    const loop = ring(bind, magic.vortex, 1.33, .056, 0, .24 * dir, 0, true)
    loop.rotation.y = dir * .29
    part(loop, 'crystal', ivory, dir * 1.33, 0, 0, .19, .25, .42, true)
  }
  const crown = group(root)
  for (let n = -1; n < 2; n++)
    part(crown, 'crystal', 0xffcd3e, n * .36, 1.12, 0, .32, n === 0 ? .91 : .57, .3, true).rotation.z = -.32 * n
  return {
    root,
    sync(drone: Drone | undefined, player: T.Vector3, time: number, casting: boolean) {
      root.visible = !!drone && drone.hp > 0
      if (!drone || !root.visible) return
      root.position.copy(drone.pos)
      root.lookAt(player.x, player.y + 1.1, player.z)
      root.scale.setScalar((drone.boss ? 1.4 : .74) * (1 - drone.hit * 1.3))
      core.visible = drone.hit < .049
      crown.visible = drone.boss
      rotor.rotation.z = time * 2
      flare.material.opacity = drone.hit ? 1 : casting ? .88 : .29
      warning.visible = casting
      warning.scale.setScalar(.74 + .12 * Math.sin(time * 19))
      bind.visible = drone.bind > 0
      bind.rotation.y = time * 5
    },
  }
}

function hazard(root: T.Group) {
  const base = group(root)
  const fill = new T.Mesh(new T.CircleGeometry(1, 48),
    new T.MeshBasicMaterial({ color: pink, transparent: true, depthWrite: false }))
  fill.rotation.x = -halfPi
  base.add(fill)
  ring(base, pink, 1, .028, 0, 0, 0, true)
  const timer = ring(base, 0xffce7f, 1, .019, 0, .02, 0, true)
  for (let i = 0; i < 8; i++) {
    const mark = group(base)
    mark.rotation.y = i * tau / 8
    part(mark, 'crystal', pink, 0, 0, .92, .07, .077, .24, true)
  }
  return { base, fill, timer }
}

function crescent(root: T.Group, color: number, arc: number, width: number) {
  const points = [], indices = []
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, a = (t - .5) * arc
    const outer = .78 + .22 * t
    for (const r of [outer, outer - width * Math.sin(t * Math.PI)])
      points.push(r * Math.sin(a), 0, -r * Math.cos(a))
    const k = i * 2
    if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setIndex(indices)
  const ribbon = new T.Mesh(geometry, new T.MeshBasicMaterial({
    color, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  }))
  root.add(ribbon)
  return ribbon
}

function gestures(root: T.Group) {
  const cut = group(root), sweep = group(root), pull = group(root), burst = group(root)
  const strike = crescent(cut, magic.combo, 2.23, .17)
  const edge = crescent(cut, ivory, 1.87, .043)
  edge.scale.setScalar(1.07)
  for (let i = 0; i < 3; i++) {
    const arc = crescent(sweep, i ? magic.gauntlet : ivory, 3.34, i ? .108 : .044)
    arc.rotation.set(.05 * i, i * 2.13, .107, 'YXZ')
    arc.scale.setScalar(1 - i * .09)
    const twist = crescent(pull, i === 2 ? ivory : magic.vortex, 3.61, .079)
    twist.rotation.set(.07, i * tau / 3, 0, 'YXZ')
  }
  ring(burst, magic.nova, 1, .016, 0, 0, 0, true)
  ring(burst, ivory, .92, .006, 0, .04, 0, true)
  for (let i = 0; i < 16; i++) {
    const star = group(burst)
    star.rotation.y = i * tau / 16
    part(star, 'crystal', mint, 0, .07, .97, .05, i % 2 ? .19 : .35, .06, true)
  }
  return (move: Battle['move'], player: T.Vector3) => {
    cut.visible = move?.skill === 'combo'
    sweep.visible = move?.skill === 'gauntlet'
    pull.visible = move?.skill === 'vortex' && !!move.origin
    burst.visible = move?.skill === 'nova' && !!move.origin
    if (!move) return
    const t = Math.min(1, move.age / move.duration)
    const after = Math.max(0, (t - contactPhase) / (1 - contactPhase))
    if (cut.visible) {
      const dir = move.beat === 2 ? -1 : 1
      const size = (move.beat === 3 ? reach : 1.83) * (.23 + .77 * Math.sin(Math.PI * t) ** .68)
      cut.position.copy(player).y += 1.29
      cut.rotation.set(.09, -move.yaw + dir * (t - contactPhase) * 2.83, dir * .33, 'YXZ')
      cut.scale.set(size * dir, size, size)
      strike.material.opacity = edge.material.opacity = Math.sin(Math.PI * t)
    } else if (sweep.visible) {
      sweep.position.copy(player).y += 1.13
      sweep.rotation.y = -move.yaw + tau * t
      sweep.scale.setScalar(sweepRadius * Math.sin(Math.PI * t) ** .65)
    } else if (move.origin) {
      const spell = pull.visible ? pull : burst
      spell.position.copy(move.origin).y += pull.visible ? .5 + after : .16
      spell.rotation.y = after * (pull.visible ? -5 : 1)
      spell.scale.setScalar(pull.visible ? 1 + (bindingRadius - 1) * (1 - after) ** 2 :
        .4 + (novaRadius - .4) * (1 - (1 - after) ** 2))
    }
  }
}

export class Arena {
  readonly root = new T.Group()
  readonly space = new Space({ west: -28, east: 28, north: -28, south: 28 })
  private stages = sites.map((_, i) => island(this.root, i))
  private bots = Array.from({ length: 6 }, () => sentinel(this.root))
  private warnings: ReturnType<typeof hazard>[] = []
  private gesture = gestures(this.root)

  constructor(parent: T.Scene) {
    parent.add(this.root)
    this.root.visible = false
    for (let i = 0; i < 3; i++)
      ring(this.root, 0x74ddfb, arenaRadius + 1.13, .025, 0, .25 + i * .28, 0, true)
  }

  update(fight: Battle, player: T.Vector3) {
    this.stages.forEach(({ theme, arch }, i) => {
      theme.visible = i === fight.stage
      arch.rotation.z = fight.time * .16
    })
    this.bots.forEach((bot, i) => bot.sync(fight.drones[i], player, fight.time,
      fight.runes.some(r => r.source === fight.drones[i])))
    this.gesture(fight.move, player)
    while (this.warnings.length < fight.runes.length) this.warnings.push(hazard(this.root))
    this.warnings.forEach(({ base, fill, timer }, i) => {
      const rune = fight.runes[i]
      base.visible = !!rune
      if (!rune) return
      const progress = 1 - rune.remaining / rune.duration
      base.position.copy(rune.pos).y = .124 + i * .012
      base.scale.setScalar(rune.radius)
      base.rotation.y = fight.time * 1.68
      fill.material.opacity = .17 + .48 * progress ** 2
      timer.scale.setScalar(progress)
    })
  }
}

export class Particles {
  private mesh = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), 240)
  private bits: { p: T.Vector3; v: T.Vector3; color: T.Color; life: number }[] = []
  private frame = new T.Object3D()

  constructor(scene: T.Scene) {
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    scene.add(this.mesh)
  }

  add(p: T.Vector3, color: T.ColorRepresentation, count: number, power = 4) {
    for (let i = 0; i < count; i++) {
      const v = new T.Vector3().randomDirection().multiplyScalar(power * (.32 + Math.random()))
      v.y += power * .48
      this.bits.push({ p: p.clone(), v, color: new T.Color(color), life: .32 + Math.random() * .4 })
    }
    if (this.bits.length > 240) this.bits.splice(0, this.bits.length - 240)
  }

  clear() { this.mesh.count = this.bits.length = 0 }

  update(dt: number) {
    this.bits = this.bits.filter(bit => (bit.life -= dt) > 0)
    this.mesh.count = this.bits.length
    this.bits.forEach(({ p, v, color, life }, i) => {
      v.y -= dt * 11
      p.addScaledVector(v, dt)
      this.frame.position.copy(p)
      this.frame.scale.set(.19 * life, .32 * life, .21 * life)
      this.frame.rotation.set(life * 5, p.y, life * 8)
      this.frame.updateMatrix()
      this.mesh.setMatrixAt(i, this.frame.matrix)
      this.mesh.setColorAt(i, color)
    })
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }
}
