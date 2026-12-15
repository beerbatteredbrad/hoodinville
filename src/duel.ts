import { MathUtils } from 'three'

export const edge = 4.8
export const strikes = {
  jab:   { windup: .11, active: .09, recovery: .21, reach: 1.52, height: 1.65, damage: 7,  stun: .32 },
  cross: { windup: .14, active: .1,  recovery: .26, reach: 1.74, height: 1.55, damage: 10, stun: .38 },
  body:  { windup: .13, active: .1,  recovery: .23, reach: 1.43, height: .97,  damage: 8,  stun: .26 },
  kick:  { windup: .23, active: .12, recovery: .34, reach: 1.99, height: 1.19, damage: 16, stun: .36 },
  sweep: { windup: .26, active: .11, recovery: .41, reach: 1.89, height: .32,  damage: 14, stun: .51 },
  dive:  { windup: .13, active: .19, recovery: .31, reach: 1.71, height: .48,  damage: 13, stun: .36 },
}
type Strike = keyof typeof strikes
type Command = 'punch' | 'kick' | 'jump'
interface Stance { axis: number; low: boolean; guard: boolean }
interface Swing { kind: Strike; age: number; contact?: 'hit' | 'block' }
const neutral = { axis: 0, low: false, guard: false }

export class Fighter {
  x: number
  y = 0
  face: number
  walk = 0
  low = false
  guard = false
  hp = 100
  stun = 0
  hits = 0
  swing?: Swing
  private rise = 0
  private leap = 0
  private push = 0
  private queued?: Command
  private buffer = 0

  constructor(side: number) {
    this.face = side
    this.x = -side * 2.12
  }

  request(command: Command) {
    this.queued = command
    this.buffer = .18
  }

  release() { this.queued = undefined }

  advance(dt: number, other: Fighter, stance: Stance) {
    this.stun = Math.max(0, this.stun - dt)
    if (!this.stun) this.hits = 0
    if (this.swing) {
      const { windup, active, recovery } = strikes[this.swing.kind]
      this.swing.age += dt
      if (this.swing.age >= windup + active + recovery) this.swing = undefined
    }
    // Only a clean jab or cross can cancel its recovery into the next strike.
    const chain = this.swing?.contact === 'hit' && this.swing.age >= strikes[this.swing.kind].windup + .07 &&
      (this.swing.kind === 'jab' || (this.swing.kind === 'cross' && this.queued === 'kick'))
    this.walk = 0
    if (!this.stun && (!this.swing || (chain && this.queued && this.queued !== 'jump'))) {
      if (!this.y) this.face = other.x > this.x ? 1 : -1
      const back = stance.axis * this.face < -.2
      this.low = !this.y && stance.low
      this.guard = !this.y && (stance.guard || back)
      if (this.queued === 'jump' && !this.y) {
        this.rise = 8.7
        this.leap = stance.axis * 4.14
        this.low = this.guard = false
      } else if (this.queued === 'punch' || this.queued === 'kick') {
        const kick = this.queued === 'kick'
        const kind = this.y ? 'dive' : this.low ? kick ? 'sweep' : 'body' :
          kick ? 'kick' : chain ? 'cross' : 'jab'
        this.swing = { kind, age: 0 }
        this.guard = false
      } else if (!this.y && !this.low && !stance.guard) this.walk = stance.axis * (back ? 2.32 : 3.54)
      this.queued = undefined
    }
    this.buffer -= dt
    if (this.buffer <= 0) this.queued = undefined
    if (this.y || this.rise) {
      this.rise -= 21.5 * dt
      this.y = Math.max(0, this.y + this.rise * dt)
      if (!this.y) {
        this.leap = this.rise = 0
        if (this.swing?.kind === 'dive') this.swing = undefined
      }
    }
    this.x = MathUtils.clamp(this.x + (this.walk + this.leap + this.push) * dt, -edge, edge)
    this.push *= Math.exp(-11 * dt)
  }

  contact(target: Fighter) {
    const swing = this.swing
    if (!swing || swing.contact) return
    const { kind, age } = swing
    const { windup, active, height, reach } = strikes[kind]
    if (age < windup || age >= windup + active) return
    const gap = (target.x - this.x) * this.face
    const h = this.y + height - target.y
    if (gap < 0 || gap > reach || h < .08 || h > (target.low ? 1.37 : 2.13)) return
    const blocked = target.guard && (kind !== 'sweep' || target.low) && (kind !== 'dive' || !target.low)
    swing.contact = blocked ? 'block' : 'hit'
    return { target, blocked, kind, direction: this.face, y: this.y + height }
  }

  receive(kind: Strike, direction: number, blocked: boolean) {
    const { damage, stun } = strikes[kind]
    this.swing = undefined
    this.guard = blocked
    this.stun = blocked ? .16 : stun
    this.leap = 0
    this.push = direction * (blocked ? 3 : damage <= 10 ? 1.55 : 6.3)
    if (!blocked) {
      this.hp = Math.max(0, this.hp - damage)
      this.hits++
    }
  }
}

export class Duel {
  readonly stage: number
  player = new Fighter(1)
  rival = new Fighter(-1)
  wins = 0
  losses = 0
  round = 1
  seconds = 45
  freeze = 0
  phase: 'ready' | 'fight' | 'end' = 'ready'
  result?: 'win' | 'loss'
  private delay = 1.25
  private decision = 0
  private plan = neutral
  private rand: () => number

  constructor(stage: number, random = Math.random) {
    this.stage = stage
    this.rand = random
  }

  get banner() {
    if (this.phase === 'ready') return this.delay > .4 ? `Round ${this.round}` : 'Fight!'
    if (this.phase === 'end') return this.player.hp === this.rival.hp ? 'Draw' : this.seconds ? 'K.O.' : 'Time!'
    return ''
  }

  get fall() { return this.phase === 'end' ? MathUtils.smoothstep(1.45 - this.delay, .08, .61) : 0 }

  request(command: Command) {
    if (this.phase === 'fight') this.player.request(command)
  }

  release() { this.player.release() }

  private think(dt: number) {
    const { rival, player, stage } = this
    this.decision -= dt
    if (this.decision > 0 || rival.stun || rival.swing) return this.plan
    this.decision = .26 + this.rand() * .17 - .069 * stage
    const distance = Math.abs(player.x - rival.x), toward = Math.sign(player.x - rival.x)
    const roll = this.rand()
    if (distance > 1.89) {
      if (stage === 2 && distance < 3.8 && !rival.y && roll < .32) rival.request('jump')
      this.plan = { ...neutral, axis: toward * (.56 + .12 * stage) }
    } else if (!rival.y && roll < .13 + .08 * stage) {
      this.plan = { axis: 0, guard: true, low: player.low || this.rand() < .26 }
    } else if (roll > .88 && !rival.y) {
      this.plan = { ...neutral, axis: -toward * .65 }
    } else {
      const low = this.rand() < (stage === 1 ? .55 : .21)
      this.plan = { ...neutral, low }
      rival.request(distance > 1.41 || this.rand() < .37 ? 'kick' : 'punch')
      this.decision += .65 - .19 * stage
    }
    return this.plan
  }

  step(dt: number, input: Stance) {
    if (this.result) return []
    const { player, rival } = this
    if (this.phase !== 'fight') {
      this.delay -= dt
      if (this.delay > 0) return []
      if (this.phase === 'ready') this.phase = 'fight'
      else if (this.wins === 2 || this.losses === 2) this.result = this.wins === 2 ? 'win' : 'loss'
      else {
        this.round++
        this.player = new Fighter(1)
        this.rival = new Fighter(-1)
        this.seconds = 45
        this.phase = 'ready'
        this.delay = 1.25
        this.decision = this.freeze = 0
      }
      return []
    }
    if (this.freeze > 0) {
      this.freeze = Math.max(0, this.freeze - dt)
      return []
    }
    this.seconds = Math.max(0, this.seconds - dt)
    const plan = this.think(dt)
    player.advance(dt, rival, input)
    rival.advance(dt, player, plan)
    if (Math.abs(player.y - rival.y) < 1.18 && Math.abs(player.x - rival.x) < .96) {
      const center = MathUtils.clamp((player.x + rival.x) / 2, .48 - edge, edge - .48)
      const side = player.x < rival.x ? 1 : -1
      player.x = center - .48 * side
      rival.x = center + .48 * side
    }
    // Sample both sides before applying stun so simultaneous strikes can trade.
    const contacts = [player.contact(rival), rival.contact(player)].filter(c => c !== undefined)
    for (const { target, kind, direction, blocked } of contacts) {
      target.receive(kind, direction, blocked)
      this.freeze = Math.max(this.freeze, blocked ? .042 : strikes[kind].damage > 10 ? .094 : .063)
    }
    if (!player.hp || !rival.hp || !this.seconds) {
      this.phase = 'end'
      this.delay = 1.45
      if (player.hp > rival.hp) this.wins++
      if (player.hp < rival.hp) this.losses++
    }
    return contacts
  }
}
