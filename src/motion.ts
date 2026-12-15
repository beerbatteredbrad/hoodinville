import { PerspectiveCamera, Vector3, MathUtils } from 'three'
import { arenaRadius } from './battle.ts'
import { chimes } from './corridor.ts'
import { clamp, distance, type Point, type Space } from './map.ts'
import { glideGravity, type Ride } from './rides.ts'

export const dashCooldown = 1.45
export const flightDuration = 25
const rideSpeed = { bike: [20, 30], board: [10, 17], glider: [20, 26] }

interface Input {
  has(code: string): boolean
  stick?: { right: number; forward: number }
}

export class Runner {
  readonly pos = new Vector3()
  readonly velocity = new Vector3()
  yaw = 0
  face = 0
  pitch = -.13
  dash = 0
  cooldown = 0
  flying = false
  gliding = false
  flightLeft = flightDuration
  altitude = 0
  atCeiling = false
  rush = 0
  ride?: Ride
  flip = 0
  private endless = false
  private jumps = 0
  private lastNote = -1
  grounded = true

  get speed() { return Math.hypot(this.velocity.x, this.velocity.z) }
  get wingsReady() { return this.flightLeft >= 2 }
  get wingsOpen() { return this.flying || this.gliding }
  get canClimb() { return this.flying || this.ride === 'glider' }
  get boosted() { return this.rush > 0 && !this.ride && !this.wingsOpen }

  moveTo(p: Point, yaw: number, space: Space) {
    this.pos.set(p.x, space.floor(p.x, p.z), p.z)
    this.velocity.set(0, 0, 0)
    this.yaw = this.face = yaw
    this.pitch = -.13
    this.flying = this.gliding = this.endless = false
    this.flightLeft = flightDuration
    this.altitude = 0
    this.atCeiling = false
    this.grounded = true
    this.ride = undefined
    this.lastNote = -1
    this.dash = this.cooldown = this.jumps = this.flip = 0
  }

  mount(ride?: Ride) {
    this.ride = ride
    this.dash = this.flip = 0
    this.flying = this.gliding = this.endless = false
    if (ride === 'glider') {
      this.velocity.y = this.grounded ? 23 : Math.max(-3, this.velocity.y)
      this.grounded = false
      this.pitch = -.27
    } else if (ride) {
      this.pitch = -.19
      if (this.speed < .25) this.face = this.yaw - .8
    }
  }

  playNote() {
    const note = chimes.findIndex(p => distance(this.pos, p) < 2.08)
    if (note < 0) this.lastNote = -1
    else if (this.grounded && note !== this.lastNote) {
      this.lastNote = note
      this.bounce(12)
      return note
    }
  }

  bounce(speed: number) {
    this.dash = 0
    this.grounded = false
    this.jumps = 1
    this.velocity.y = speed
  }

  jump() {
    if (this.wingsOpen || this.jumps >= 2 || this.dash > 0) return false
    if (this.ride && !this.grounded) return false
    if (this.ride === 'board') this.flip = 1
    this.jumps++
    this.grounded = false
    this.velocity.y = this.flip ? 10.1 : this.boosted ? 11 : this.jumps === 1 ? 8.7 : 8.1
    return true
  }

  toggleFlight(endless: boolean) {
    if (this.flying) {
      this.flying = false
      this.gliding = true
      this.velocity.y = Math.min(0, this.velocity.y)
    } else {
      if (!endless && !this.wingsReady) return false
      this.ride = undefined
      this.flip = 0
      this.endless = endless
      this.flying = true
      this.gliding = false
      this.grounded = false
      this.dash = 0
      this.velocity.y = 24
    }
    return true
  }

  private movement(keys: Input) {
    let f = Number(keys.has('KeyW')) - Number(keys.has('KeyS'))
    let r = Number(keys.has('KeyD')) - Number(keys.has('KeyA'))
    const stick = f || r ? undefined : keys.stick
    if (stick) {
      f = stick.forward
      r = stick.right
    }
    const sprint = !!stick || keys.has('ShiftLeft') || keys.has('ShiftRight')
    const speed = this.ride ? rideSpeed[this.ride][sprint ? 1 : 0] : this.flying ? (sprint ? 24 : 15) :
      (sprint ? 12.4 : 6.7) * (this.boosted ? 1.6 : 1)
    if (this.ride === 'glider' && !f && !r) f = 14 / speed
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw)
    return new Vector3(s * f + c * r, 0, s * r - c * f).clampLength(0, 1).multiplyScalar(speed)
  }

  burst(keys: Input) {
    if (this.cooldown > 0) return false
    this.dash = .205
    this.cooldown = dashCooldown
    const dir = this.movement(keys).normalize()
    if (!dir.lengthSq()) dir.set(Math.sin(this.yaw), 0, -Math.cos(this.yaw))
    const lift = this.canClimb ? this.velocity.y : 0
    this.velocity.copy(dir).multiplyScalar(this.ride === 'bike' ? 39 : 30).setY(lift)
    return true
  }

  step(dt: number, keys: Input, space: Space, inArena: boolean) {
    this.rush = Math.max(0, this.rush - dt)
    if (this.flying && !this.endless) {
      this.flightLeft = Math.max(0, this.flightLeft - dt)
      if (!this.flightLeft) this.toggleFlight(false)
    } else if (this.grounded && !this.wingsOpen && this.flightLeft < flightDuration) {
      this.flightLeft = Math.min(flightDuration, this.flightLeft + dt * 5)
    }
    this.yaw += (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * dt * 2.37
    const up = keys.has('ArrowUp'), down = keys.has('ArrowDown')
    if (!this.canClimb) this.pitch = clamp(this.pitch + (Number(up) - Number(down)) * dt * 1.4, -.85, .68)
    this.dash = Math.max(0, this.dash - dt)
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.flip = Math.max(0, this.flip - dt / .7)
    const v = this.velocity
    if (!this.dash) {
      const dir = this.movement(keys)
      const grip = this.ride === 'board' ? (dir.lengthSq() ? 8 : 2.8) : this.ride ? 5.5 : 18
      v.x = MathUtils.damp(v.x, dir.x, grip, dt)
      v.z = MathUtils.damp(v.z, dir.z, grip, dt)
    }
    const climb = Number(up || keys.has('Space')) - Number(down || keys.has('KeyC'))
    if (this.flying) {
      v.y = climb ? climb * 17 : MathUtils.damp(v.y, 0, 10, dt)
    } else if (this.ride === 'glider') {
      if (climb < 0) v.y = -13
      else if (climb > 0) v.y = Math.max(6, v.y - glideGravity * dt)
      else v.y = v.y > 0 ? v.y - glideGravity * dt : MathUtils.damp(v.y, -2.65, 5, dt)
    } else if (!this.dash) {
      if (this.gliding) v.y = MathUtils.damp(v.y, -11, 5, dt)
      else v.y -= 23 * dt
    }
    const angle = inArena ? this.yaw : this.speed > .25 ? Math.atan2(v.x, -v.z) : this.face
    const delta = angle - this.face
    this.face += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 19))
    const p = this.pos
    const steps = Math.max(1, Math.ceil(this.speed * dt / .29))
    for (let i = 0; i < steps; i++) {
      // Follow a steep concrete bank, but fall normally when stepping off a roof or ledge.
      const followSlope = this.grounded && p.y === space.floor(p.x, p.z)
      p.x += v.x * dt / steps
      p.z += v.z * dt / steps
      if (inArena) {
        const r = Math.hypot(p.x, p.z)
        if (r > arenaRadius) { p.x *= arenaRadius / r; p.z *= arenaRadius / r }
      }
      const { floor, ceiling } = space.resolve(p)
      p.y += v.y * dt / steps
      const limit = this.canClimb ? Math.min(73, ceiling) : ceiling
      this.atCeiling = p.y >= limit
      if (p.y > limit) { p.y = limit; v.y = 0 }
      if (v.y <= 0 && (followSlope || p.y <= floor + (this.grounded ? .26 : 0))) {
        p.y = floor
        this.flying = this.gliding = false
        if (this.ride === 'glider') this.ride = undefined
        this.grounded = true
        this.jumps = v.y = this.flip = 0
      } else {
        p.y = Math.max(floor, p.y)
        this.grounded = false
      }
      this.altitude = p.y - floor
    }
  }

  camera(camera: PerspectiveCamera, space: Space, zone: 'street' | 'room' | 'arena') {
    const anchor = this.pos.clone()
    const street = zone === 'street', fighting = zone === 'arena'
    const kite = this.ride === 'glider'
    anchor.y += kite ? 2.39 : this.wingsOpen ? 2.07 : street ? 1.76 : 1.49
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw)
    const reach = kite ? 8.7 : this.wingsOpen ? 6.75 : this.ride ? 5.95 : fighting ? 5.88 : street ? 4.8 : 4.06
    const shoulder = fighting ? .46 : .61
    const back = reach * Math.cos(this.pitch)
    camera.position.set(c * shoulder - s * back, -Math.sin(this.pitch) * reach, s * shoulder + c * back).add(anchor)
    space.camera(anchor, camera.position)
    camera.rotation.set(this.pitch, -this.yaw, 0, 'YXZ')
    return camera.position.distanceTo(anchor)
  }
}
