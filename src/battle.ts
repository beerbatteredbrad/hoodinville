import { MathUtils, Vector3 } from 'three'

export const arenaRadius = 21
export const arenaStart = { x: 0, z: 12 }
export const reach = 3.3
export const sweepRadius = 5.2
export const novaRadius = 11
export const bindingRadius = 15
export const contactPhase = .36
const recovery = { gauntlet: 2.6, vortex: 7, nova: 6 }
const duration = { gauntlet: .62, vortex: .48, nova: .54 }

export type Skill = 'combo' | keyof typeof recovery
export interface Move {
  skill: Skill
  beat: number
  yaw: number
  age: number
  duration: number
  origin?: Vector3
}

export interface Drone {
  pos: Vector3
  hp: number
  max: number
  cooldown: number
  hit: number
  bind: number
  anchor: Vector3
  boss: boolean
}

interface Rune {
  source: Drone
  pos: Vector3
  radius: number
  remaining: number
  duration: number
}

export function inRune(rune: Rune, player: Vector3) {
  return player.y < 1.04 && Math.hypot(player.x - rune.pos.x, player.z - rune.pos.z) < rune.radius
}

function onDisc(p: Vector3) {
  const r = Math.hypot(p.x, p.z)
  if (r > arenaRadius - 1) {
    p.x *= (arenaRadius - 1) / r
    p.z *= (arenaRadius - 1) / r
  }
}

export class Battle {
  readonly stage: number
  readonly drones: Drone[] = []
  readonly runes: Rune[] = []
  readonly cooldown = { gauntlet: 0, vortex: 0, nova: 0 }
  shield = 100
  damage = 0
  time = 0
  wave = 1
  move?: Move
  private queued?: Skill
  private lastBeat = 0
  private chain = 0
  private quiet = 0
  private intermission = 0
  private nextRune = 0

  constructor(stage: number) {
    this.stage = stage
    this.spawn()
  }

  get waveCount() { return this.stage === 2 ? 3 : 2 }
  get cleared() { return this.wave === this.waveCount && !this.remaining }
  get remaining() { return this.drones.reduce((n, d) => n + Number(d.hp > 0), 0) }
  get combo() { return this.chain > 0 ? this.lastBeat : 0 }

  private spawn(player = arenaStart, yaw = 0) {
    this.drones.length = 0
    const finale = this.wave === 3
    const count = finale ? 3 : this.stage && this.wave === 2 ? 5 : 4
    for (let i = 0; i < count; i++) {
      const boss = finale && i === 1
      const hp = boss ? 48 : 10 + this.stage * 2
      const spread = this.wave === 1 ? 2.26 : this.stage === 0 ? 3.04 : 4.65
      const angle = yaw + (i / (count - 1) - .5) * spread
      const radius = 11.6 + (i % 2) * 2.2
      const pos = new Vector3(player.x + Math.sin(angle) * radius, boss ? 1.96 : 1.4, player.z - Math.cos(angle) * radius)
      onDisc(pos)
      this.drones.push({
        pos,
        hp, max: hp, boss, cooldown: 1.52 + i * .49, hit: 0, bind: 0, anchor: new Vector3(),
      })
    }
  }

  // Auto-face a reachable opponent in the forward half-circle, not a camera ray.
  target(player: Vector3, yaw: number) {
    let best = Infinity, result: Drone | undefined
    for (const d of this.drones) {
      const dx = d.pos.x - player.x, dz = d.pos.z - player.z
      const distance = Math.hypot(dx, dz)
      if (!d.hp || distance > reach + (d.boss ? .83 : 0) || Math.abs(d.pos.y - player.y - 1.2) > 1.82) continue
      const forward = dx * Math.sin(yaw) - dz * Math.cos(yaw)
      const score = distance - forward * .45
      if (forward >= 0 && score < best) { result = d; best = score }
    }
    return result
  }

  request(skill: Skill) {
    if (!this.shield || !this.remaining || (skill !== 'combo' && this.cooldown[skill])) return false
    if (skill === 'combo' && this.queued) return false
    this.queued = skill
    return true
  }

  release() { this.queued = undefined }

  private begin(skill: Skill, player: Vector3, yaw: number) {
    this.queued = undefined
    if (skill === 'combo') {
      const beat = this.combo % 3 + 1
      const d = this.target(player, yaw)
      if (d) yaw = Math.atan2(d.pos.x - player.x, player.z - d.pos.z)
      this.lastBeat = beat
      this.chain = .86
      this.move = { skill, yaw, age: 0, beat, duration: beat === 3 ? .47 : .282 }
    } else {
      this.chain = 0
      this.cooldown[skill] = recovery[skill]
      this.move = { skill, yaw, age: 0, beat: 0, duration: duration[skill] }
    }
  }

  private impact(player: Vector3, move: Move) {
    const { skill, yaw, beat } = move
    move.origin = player.clone()
    const hits: Drone[] = []
    const single = skill === 'combo' && beat < 3
    const target = single ? this.target(player, yaw) : undefined
    const sn = Math.sin(yaw), cs = Math.cos(yaw)
    if (skill === 'nova') this.runes.length = 0
    for (const d of this.drones) {
      if (!d.hp) continue
      const dx = d.pos.x - player.x, dz = d.pos.z - player.z
      const distance = Math.hypot(dx, dz)
      if (skill === 'vortex') {
        if (distance > bindingRadius) continue
        d.bind = 1.87
        hits.push(d)
        continue
      }
      if (skill === 'combo') {
        if (single && target !== d) continue
        if (!single && (distance > reach + .88 || dx * sn - dz * cs < -.29 * distance)) continue
      }
      if (skill === 'gauntlet' && distance > sweepRadius) continue
      if (skill === 'nova' && distance > novaRadius) continue
      if (skill !== 'nova' && Math.abs(d.pos.y - player.y - 1.2) > 1.82) continue
      const power = skill === 'gauntlet' ? 5 : skill === 'nova' ? 3 : single ? 2 : 4
      d.hp = Math.max(0, d.hp - power)
      d.hit = .137
      hits.push(d)
    }
    if (skill === 'vortex') hits.forEach((d, i) => {
      const angle = yaw + (i - (hits.length - 1) / 2) * .69
      const radius = d.boss ? 2.95 : 2.53
      d.anchor.set(player.x + radius * Math.sin(angle), d.boss ? 1.94 : 1.44, player.z - radius * Math.cos(angle))
      onDisc(d.anchor)
    })
    return { move, hits }
  }

  private approach(dt: number, player: Vector3) {
    this.drones.forEach((d, i) => {
      if (!d.hp) return
      d.hit = Math.max(0, d.hit - dt)
      if (d.bind > 0) {
        d.bind = Math.max(0, d.bind - dt)
        d.pos.lerp(d.anchor, 1 - Math.exp(-dt * 12))
        return
      }
      d.cooldown -= dt
      const offset = player.clone().sub(d.pos).setY(0)
      const range = offset.length()
      const speed = 3.46 + this.stage * .53 + i * .24
      const step = MathUtils.clamp(range - (d.boss ? 2.91 : 2.06), -speed * dt, speed * dt)
      d.pos.addScaledVector(offset.normalize(), step)
      d.pos.y = (d.boss ? 1.94 : 1.38) + Math.sin(this.time * 2.83 + i) * .26
      for (const other of this.drones) {
        if (d === other || !other.hp) continue
        const delta = d.pos.clone().sub(other.pos).setY(0)
        const overlap = (d.boss || other.boss ? 2.86 : 2.04) - delta.length()
        if (overlap > 0) d.pos.addScaledVector(delta.normalize(), overlap * Math.min(.54, dt * 7))
      }
      onDisc(d.pos)
      if (range > 5.65 || d.cooldown > 0 || this.time < this.nextRune) return
      const delay = d.boss ? 1.18 : 1.34 - this.stage * .096
      this.runes.push({
        source: d, pos: player.clone().setY(0), radius: d.boss ? 3.38 : 1.98 + this.stage * .17,
        remaining: delay, duration: delay,
      })
      d.cooldown = d.boss ? 2.32 : 4.92 - .27 * this.stage
      this.nextRune = this.time + 1.18 - .12 * this.stage
    })
  }

  step(dt: number, player: Vector3, yaw: number, dashing: boolean, holding = false) {
    if (this.cleared || !this.shield) return
    this.time += dt
    this.damage = Math.max(0, this.damage - dt)
    this.chain = Math.max(0, this.chain - dt)
    for (const key of ['gauntlet', 'vortex', 'nova'] as const)
      this.cooldown[key] = Math.max(0, this.cooldown[key] - dt)
    if (this.move && this.move.age >= this.move.duration) this.move = undefined
    if (!this.remaining) {
      this.runes.length = 0
      this.queued = undefined
      if (this.move) this.move.age += dt
      this.intermission += dt
      if (this.intermission >= 1.8) {
        this.wave++
        this.intermission = 0
        this.shield = Math.min(100, this.shield + 30)
        this.spawn(player, yaw)
      }
      return
    }
    this.quiet += dt
    if (this.quiet > 4) this.shield = Math.min(100, this.shield + dt * 6)
    this.approach(dt, player)
    if (!this.move && (this.queued || holding)) this.begin(this.queued ?? 'combo', player, yaw)
    let impact
    if (this.move) {
      const contact = contactPhase * this.move.duration
      const before = this.move.age
      this.move.age += dt
      if (before < contact && this.move.age >= contact) impact = this.impact(player, this.move)
    }
    for (let i = this.runes.length - 1; i >= 0; i--) {
      const rune = this.runes[i]
      rune.remaining -= dt
      if (rune.source.hp && rune.remaining > 0) continue
      if (rune.source.hp && inRune(rune, player) && !dashing && !this.damage) {
        this.shield = Math.max(0, this.shield - (rune.source.boss ? 24 : 13 + this.stage * 2))
        this.damage = .49
        this.quiet = 0
      }
      this.runes.splice(i, 1)
    }
    return impact
  }
}
