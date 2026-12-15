import * as T from 'three'
import type { FreeThrow } from './activities.ts'
import { coral, donut, glow, group, halfPi, ink, ivory, mint, part, ring, tau } from './art.ts'
import { contactPhase, type Battle } from './battle.ts'
import { strikes, type Fighter } from './duel.ts'
import { bicycle, glider, skateboard } from './gear.ts'
import { clamp } from './map.ts'
import type { Runner } from './motion.ts'

const aqua = 0x0cbaad
const deep = 0x10182e
const buckle = 0xffb737

export function duck(parent: T.Object3D) {
  const root = group(parent)
  part(root, 'ball', 0xffb617, 0, .06, .05, .83, .65, .99)
  part(root, 'ball', 0xffda26, 0, .49, -.22, .69, .67, .68)
  part(root, 'round', 0xff6633, 0, .43, -.55, .42, .15, .28)
  part(root, 'cone', 0xffb617, 0, .19, .48, .37, .58, .37).rotation.x = 1
  for (const dir of [-1, 1]) {
    part(root, 'ball', deep, dir * .19, .58, -.49, .093, .115, .069)
    part(root, 'ball', 0xffe540, dir * .36, .1, .05, .26, .41, .61).rotation.x = -.21
  }
  ring(root, mint, .29, .026, 0, .94, -.21, true)
  glow(root, 0xffba26, 2.24, 0, .38, 0, .36)
  return root
}

function limb(body: T.Group, dir: number, armor: T.ColorRepresentation) {
  const hip = group(body, dir * .17, 0, 0)
  part(hip, 'round', ink, 0, -.2, 0, .255, .46, .295)
  part(hip, 'round', armor, dir * .108, -.21, -.035, .11, .25, .25).rotation.z = .11 * dir
  const knee = group(hip, 0, -.39, 0)
  part(knee, 'round', deep, 0, -.19, 0, .224, .45, .259)
  part(knee, 'round', ivory, 0, -.12, -.076, .28, .34, .236).rotation.x = .12
  part(knee, 'round', coral, 0, -.316, 0, .283, .127, .309)
  const foot = group(knee, 0, -.399, 0)
  part(foot, 'round', ink, 0, -.043, -.07, .313, .204, .474)
  part(foot, 'round', ivory, 0, -.091, -.181, .326, .108, .271)
  part(foot, 'round', mint, 0, -.13, -.06, .316, .052, .489, true)
  const shoulder = group(body, dir * .392, .533, 0)
  part(shoulder, 'round', ink, 0, -.145, 0, .225, .385, .259)
  part(shoulder, 'round', ivory, dir * .04, -.014, 0, .326, .256, .381).rotation.z = -dir * .24
  part(shoulder, 'round', coral, dir * .073, -.091, 0, .278, .083, .35)
  const elbow = group(shoulder, 0, -.317, 0)
  part(elbow, 'round', armor, 0, -.153, 0, .297, .336, .326)
  part(elbow, 'round', ivory, dir * .12, -.173, 0, .104, .26, .313)
  part(elbow, 'round', mint, 0, -.29, 0, .304, .047, .333, true)
  const palm = group(elbow, 0, -.394, 0)
  part(palm, 'round', deep, 0, 0, 0, .267, .245, .288)
  part(palm, 'round', armor, -dir * .113, -.013, -.08, .117, .173, .17)
  for (const i of [-1, 0, 1]) part(palm, 'round', armor, .04 * dir, -.093, i * .09, .186, .114, .081)
  const flash = glow(palm, mint, 1.9, 0, -.1, 0)
  const wing = group(body, dir * .25, .51, .378)
  for (let i = 0; i < 4; i++) {
    const feather = group(wing)
    feather.rotation.set(-.13, dir * (-.22 - i * .146), -dir * (.99 + i * .263), 'YXZ')
    const h = 1.85 - i * .293
    part(feather, 'crystal', i === 0 ? ivory : 0x22c9d0, 0, h * .61, 0, .244, h, .156, true)
    part(feather, 'crystal', i === 0 ? buckle : mint, 0, h * .614, .063, .139, h * .93, .083, true)
  }
  glow(wing, mint, 2.66, dir * .67, .1, .17, .41)
  return { hip, knee, foot, shoulder, elbow, palm, dir, flash, wing }
}

function starGauntlet(hand: T.Group) {
  const cuff = group(hand)
  part(cuff, 'pillar', deep, 0, .122, 0, .561, .476, .561)
  for (const y of [-.12, .29]) {
    part(cuff, 'pillar', buckle, 0, y, 0, .634, .106, .634)
    ring(cuff, 0xfff9bd, .33, .023, 0, y, 0, true)
  }
  part(cuff, 'round', coral, 0, -.269, 0, .69, .49, .68)
  part(cuff, 'round', deep, 0, -.34, 0, .706, .254, .72)
  for (let i = -1; i <= 1; i++) part(cuff, 'round', buckle, .094, -.449, i * .235, .56, .42, .211)
  part(cuff, 'round', buckle, -.272, -.32, -.23, .291, .39, .32)
  ring(cuff, buckle, .288, .063, .344, -.1, 0).rotation.y = halfPi
  part(cuff, 'crystal', 0xffef88, .41, -.1, 0, .25, .5, .39, true)
  glow(cuff, 0xff8b21, 2.21, .18, -.44, 0, .96)
  return cuff
}

export class FighterModel {
  readonly root = new T.Group()
  protected body = group(this.root, 0, .96, 0)
  protected head = group(this.body, 0, .97, -.026)
  protected limbs: ReturnType<typeof limb>[]
  protected tails: T.Group[] = []
  protected eyes: T.Mesh[] = []

  constructor(rival?: string) {
    const body = this.body, head = this.head
    const armor = rival ?? aqua
    this.limbs = [limb(body, -1, armor), limb(body, 1, armor)]
    part(body, 'round', deep, 0, .11, 0, .53, .39, .37)
    part(body, 'round', armor, 0, .39, 0, .645, .459, .41)
    part(body, 'round', rival ? ink : ivory, 0, .466, -.151, .568, .317, .204)
    part(body, 'round', rival ?? coral, 0, .453, -.264, .203, .186, .052).rotation.z = Math.PI / 4
    part(body, 'round', deep, 0, .08, 0, .59, .137, .421)
    part(body, 'round', buckle, 0, .093, -.232, .189, .115, .055)
    part(body, 'round', 0x344565, 0, .342, .221, .525, .61, .266)
    part(body, 'round', ivory, 0, .404, .32, .455, .458, .121)
    part(body, 'pillar', deep, 0, .396, .379, .354, .074, .354).rotation.x = halfPi
    ring(body, mint, .141, .027, 0, .396, .428)
    part(body, 'crystal', mint, 0, .398, .438, .15, .203, .07, true)
    part(body, 'round', coral, 0, .677, 0, .673, .196, .55).rotation.z = -.09
    part(body, 'round', 0xff8235, 0, .73, -.044, .587, .123, .527).rotation.z = .12
    part(head, 'round', rival ? ink : ivory, 0, .02, 0, .772, .653, .685)
    part(head, 'round', armor, 0, .135, .021, .805, .45, .721)
    part(head, 'round', 0x06213c, 0, .014, -.249, .775, .412, .373)
    part(head, 'round', 0x165372, 0, .103, -.335, .705, .161, .214)
    part(head, 'round', ivory, 0, .241, -.233, .708, .091, .45).rotation.x = -.13
    part(head, 'round', ink, 0, -.204, -.267, .305, .157, .205)
    part(head, 'round', armor, 0, -.195, -.341, .17, .075, .082)
    part(head, 'round', ivory, 0, .26, .01, .205, .238, .739)
    part(head, 'round', coral, 0, .269, .033, .093, .246, .73)
    part(head, 'round', ink, 0, -.027, .322, .537, .178, .094)
    part(head, 'round', mint, 0, -.019, .375, .393, .047, .036, true)
    for (const dir of [-1, 1]) {
      if (rival) {
        part(head, 'round', deep, dir * .28, .295, .14, .21, .42, .54).rotation.x = -.62
        part(head, 'round', armor, dir * .28, .355, .15, .224, .22, .55, true).rotation.x = -.62
      } else {
        const ear = group(head, dir * .288, .317, .058)
        ear.rotation.z = -dir * .37
        part(ear, 'cone', ink, 0, .071, 0, .28, .426, .286)
        part(ear, 'cone', coral, 0, .086, -.046, .216, .354, .255)
        part(ear, 'cone', ivory, 0, .204, 0, .122, .169, .114)
      }
      const eye = part(head, 'round', rival ?? mint, dir * .159, .009, -.444, rival ? .25 : .085, rival ? .077 : .162, .029, true)
      eye.rotation.z = dir * (rival ? .32 : .11)
      this.eyes.push(eye)
      part(head, 'pillar', ink, dir * .407, -.023, .014, .283, .094, .283).rotation.z = halfPi
      part(head, 'pillar', buckle, dir * .461, -.023, .014, .181, .042, .181).rotation.z = halfPi
      part(head, 'round', coral, dir * .247, -.166, -.352, .144, .04, .053).rotation.z = dir * .21
      const tail = group(body, -.219, .688, .213)
      part(tail, 'round', dir === 1 ? coral : 0xff862e, 0, 0, .433, .174, .064, .89)
      part(tail, 'box', ivory, 0, 0, .736, .179, .066, .067)
      this.tails.push(tail)
    }
  }

  pose(f: Fighter, t: number, fall: number) {
    const { swing, face, low, guard } = f
    const kind = swing?.kind
    const kick = kind === 'kick' || kind === 'sweep' || kind === 'dive'
    const lead = kind === 'cross' || kick ? -face : face
    let load = 0, extend = 0
    if (swing) {
      const { windup, active, recovery } = strikes[swing.kind]
      load = Math.sin(Math.PI * Math.min(1, swing.age / windup))
      extend = T.MathUtils.smoothstep(swing.age, windup * .36, windup) *
        (1 - T.MathUtils.smoothstep(swing.age, windup + active, windup + active + recovery))
    }
    const step = Math.sin(t * 13) * f.walk * .09
    const recoil = guard ? 0 : Math.min(1, f.stun * 4)
    const crouch = low ? 1 : 0
    this.root.position.set(f.x, f.y * (1 - fall) + .36 * fall, 0)
    this.root.rotation.set(0, -face * (halfPi + .22), face * 1.48 * fall, 'ZXY')
    this.body.position.set(0, .847 - .447 * crouch + .029 * Math.sin(t * 5) - .091 * load,
      .16 * (recoil + load) - (kick ? .51 : .32) * extend)
    this.body.rotation.set(-.15 - crouch * .38 + .47 * recoil + (kick ? .42 : -.17) * extend,
      .34 * face + lead * (.49 * extend - .46 * load), 0, 'YXZ')
    this.head.rotation.set(.12 + .39 * crouch + .24 * recoil, -.74 * this.body.rotation.y, 0)
    this.tails.forEach((tail, i) => tail.rotation.set(.32 * i + .13 * Math.sin(t * 6), -.32, -.29))
    for (const { hip, knee, foot, shoulder, elbow, palm, flash, wing, dir } of this.limbs) {
      wing.visible = false
      const front = dir === face
      const strike = lead === dir ? extend : 0
      const leg = kick ? strike : 0, arm = kick ? 0 : strike
      const lift = f.y ? .58 : 0
      const bend = -.7 - lift - 1.29 * crouch - (front ? step : -step)
      const angle = (front ? .76 + step : -.18 - step) + .6 * crouch + lift
      const aim = kind === 'dive' ? 1.19 : low ? 1.52 : 1.99
      hip.rotation.set(T.MathUtils.lerp(angle, aim, leg) - this.body.rotation.x, 0, dir * .14)
      knee.rotation.x = bend * (1 - leg)
      foot.rotation.x = .05 - (hip.rotation.x + knee.rotation.x + this.body.rotation.x) * (1 - leg)
      shoulder.rotation.set((guard ? 1.13 : front ? .73 : .24) * (1 - arm) + 2.09 * arm - recoil * .54, 0, dir * .13)
      elbow.rotation.x = (guard ? 1.58 : 2.1) * (1 - arm) + .08 * arm
      palm.scale.setScalar(1.29 + .22 * arm)
      flash.material.opacity = guard && f.stun ? .87 : arm * .26
    }
  }
}

export class Hero extends FighterModel {
  private stride = 0
  private gauntlet = starGauntlet(this.limbs[1].palm)
  private bike = bicycle(this.root)
  private board = skateboard(this.root)
  private kite = glider(this.root)
  readonly hat = donut(this.head, 0, .554, .05, .368)
  readonly buddy = duck(this.root)

  constructor() {
    super()
    this.buddy.scale.setScalar(.56)
    this.hat.rotation.x = -halfPi - .14
  }

  animate(dt: number, t: number, player: Runner, fight?: Battle, dancing = false, shot?: FreeThrow) {
    const { speed, dash, wingsOpen: flying, ride, flip } = player
    const bike = this.bike.root.visible = ride === 'bike'
    const board = this.board.visible = ride === 'board'
    const kite = this.kite.visible = ride === 'glider'
    if (bike) {
      this.bike.wheels.forEach(wheel => { wheel.rotation.x -= speed * dt / .36 })
      this.bike.crank.rotation.x -= dt * Math.min(14, speed * .9)
    }
    if (board) {
      this.board.rotation.z = tau * T.MathUtils.smoothstep(flip, .08, .94)
      this.board.rotation.x = .34 * Math.sin(flip * tau)
      this.board.position.y = .192 + Math.sin(flip * Math.PI) * .124
    }
    if (kite) this.kite.rotation.z = .04 * Math.sin(3 * t) + .22 * Math.sin(player.face - player.yaw)
    const airborne = !player.grounded
    const release = shot && !airborne && !ride ? 1 - T.MathUtils.smoothstep(t - shot.start, .23, .64) : 0
    const move = fight?.move
    const progress = move ? Math.min(1, move.age / move.duration) : 0
    const swingTime = progress < contactPhase ? progress / contactPhase : (1 - progress) / (1 - contactPhase)
    const strength = Math.sin(swingTime * halfPi) ** 2
    const punch = move?.skill === 'combo'
    const heavy = move?.skill === 'gauntlet'
    const casting = move?.skill === 'nova' || move?.skill === 'vortex'
    const hand = move?.beat === 2 ? -1 : 1
    const moving = clamp(speed / 5, 0, 1)
    this.stride += dt * (5 + speed * .97)
    const wave = Math.sin(this.stride)
    const stride = airborne ? 0 : moving
    this.body.position.y = .96 + .018 * Math.sin(t * 3.6) + .067 * wave * wave * stride + (flying ? .09 * Math.sin(4 * t) : 0)
    this.body.position.z = punch ? -.34 * strength : 0
    this.body.rotation.x = dash ? -.65 : flying ? -.23 - .56 * moving : punch ? -.38 * strength : -.15 * moving
    this.body.rotation.y = heavy ? tau * T.MathUtils.smoothstep(progress, .05, .82) :
      punch ? hand * strength * .72 : .12 * wave * stride
    this.body.rotation.z = dancing ? .24 * Math.sin(t * 9) : 0
    this.head.rotation.x = flying ? -this.body.rotation.x * .81 : .043 * Math.sin(t * 2)
    this.head.rotation.y = punch ? -.49 * hand * strength : .093 * Math.sin(t * 1.43)
    if (ride) {
      this.body.position.set(0, bike ? 1.14 : board ? 1.13 + .21 * Math.sin(flip * Math.PI) : 1.02, bike ? .2 : 0)
      this.body.rotation.set(bike ? -.32 : board ? -.15 : -.49, board ? 1.24 : 0, 0)
      this.head.rotation.set(-this.body.rotation.x * .75, board ? -1.03 : 0, 0)
    } else if (dancing) {
      this.body.position.y += .37 * Math.abs(Math.sin(t * 9))
      this.body.rotation.y = t * 5.2
    }
    this.gauntlet.visible = heavy
    this.gauntlet.scale.setScalar(.28 + 1.18 * Math.sqrt(strength))
    this.eyes.forEach(eye => { eye.scale.y = t % 4.3 < .13 ? .025 : .154 })
    this.tails.forEach((tail, i) => {
      tail.rotation.x = .24 + i * .23 + Math.cos(6 * t + i) * .17 - moving * .49
      tail.rotation.y = -.83 + .31 * i + .16 * Math.sin(t * 5) + .2 * moving
      tail.rotation.z = -.37 + .15 * Math.sin(t * 4)
    })
    for (const { hip, knee, foot, shoulder, elbow, palm, flash, wing, dir } of this.limbs) {
      const swing = wave * dir * stride
      const hit = punch && dir === hand ? strength : 0
      hip.rotation.x = flying ? -.37 + dir * .18 : airborne ? .58 + dir * .49 : .086 + swing * .85
      hip.rotation.z = dir * .079
      knee.rotation.x = flying ? -.35 : airborne ? -.94 : -.12 - Math.max(0, Math.cos(this.stride) * dir) * stride * .89
      foot.rotation.x = .05 - .31 * swing
      shoulder.rotation.x = flying ? -.94 : !fight ? (airborne ? -.71 : -.21 - swing * .77) :
        casting ? .28 + strength * 1.84 : heavy ? .56 : .28 + hit * (move?.beat === 3 ? 2.04 : 1.51)
      shoulder.rotation.z = dir * (flying ? .72 : casting ? .32 + .91 * strength :
        heavy ? 1.24 : airborne && !fight ? .84 : .14)
      elbow.rotation.x = flying ? .21 : !fight ? .57 + moving * .54 :
        casting || heavy ? .32 : 1.83 - hit * 1.68
      if (bike) {
        // Solve the two leg segments from the hip to the rotating pedal.
        const phase = this.bike.crank.rotation.x
        const down = .61 - dir * .13 * Math.cos(phase), forward = .195 - dir * .13 * Math.sin(phase)
        knee.rotation.x = -2 * Math.acos(Math.min(1, Math.hypot(down, forward) / .789))
        hip.rotation.x = Math.atan2(forward, down) - knee.rotation.x / 2 - this.body.rotation.x
        foot.rotation.x = -hip.rotation.x - knee.rotation.x - this.body.rotation.x
        shoulder.rotation.set(1.38, 0, dir * .07)
        elbow.rotation.x = .54
      } else if (board) {
        hip.rotation.set(.69 + .48 * flip, 0, dir * .36)
        knee.rotation.x = -1.08 - .8 * flip
        foot.rotation.x = .54 + .32 * flip
        shoulder.rotation.set(-.1, 0, dir * (.87 + .27 * Math.sin(t * 3) + .45 * flip))
        elbow.rotation.x = .25
      } else if (kite) {
        hip.rotation.x = -.14 + dir * .16
        knee.rotation.x = -.44
        shoulder.rotation.set(1.83, 0, dir * .3)
        elbow.rotation.x = .78
      } else if (release) {
        shoulder.rotation.x = T.MathUtils.lerp(shoulder.rotation.x, 2.35, release)
        shoulder.rotation.z = T.MathUtils.lerp(shoulder.rotation.z, -dir * .25, release)
        elbow.rotation.x = T.MathUtils.lerp(elbow.rotation.x, .26, release)
      } else if (dancing) {
        shoulder.rotation.z = dir * (1.94 + .61 * Math.cos(t * 9))
        hip.rotation.x = dir * Math.sin(t * 9) * .64
      }
      palm.scale.setScalar(fight ? 1.31 + hit * .51 : 1)
      flash.material.color.set(move?.skill === 'vortex' ? 0xc17aff : mint)
      flash.material.opacity = casting ? strength : hit * .8
      wing.visible = flying
      wing.rotation.z = dir * .121 * Math.sin(5 * t)
    }
    this.buddy.position.set(-.87, 1.26 + .13 * Math.sin(5 * t), .84)
    this.buddy.rotation.z = .21 * Math.sin(4 * t)
  }
}
