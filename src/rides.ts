import { Vector3 } from 'three'
import { highwayHeight, onHighway } from './corridor.ts'
import { bearing, ground, rotary, type Space } from './map.ts'
import type { Runner } from './motion.ts'

export const rides = ['bike', 'board', 'glider'] as const
export type Ride = typeof rides[number]
export const glideGravity = 17

function streetRings(points: number[][]) {
  return points.map(([x, z]) => new Vector3(x, ground(x, z) + 1.32, z))
}

export const courses = {
  bike: {
    name: 'Bicycle', trick: 'Hop', color: '#63ffe0', title: 'Glaze Express',
    tip: 'Pedal fast and bunny hop', route: 'Woodin to Loop Donuts',
    start: { x: -536, z: -99.9 }, radius: 3.15,
    rings: streetRings([[-453, -99], [-377, -97.4], [-274, -95.8], [-166, -95.7], [-54, -95.7],
      [55, -95.6], [153, -95.5], [226, -95.3], [288.6, -95.1], [333, -95], [377, -95]]),
  },
  board: {
    name: 'Skateboard', trick: 'Flip', color: '#ff9cbc', title: 'Bowl Patrol',
    tip: 'Coast, carve and kickflip', route: 'Lap the Rotary bowl',
    start: rotary.arrival, radius: 2.65,
    rings: streetRings([[170, -144], [181, -143], [191, -143.5], [193, -150],
      [184, -149.5], [181, -142.6], [171, -140], [164, -138]]),
  },
  glider: {
    name: 'Hang glider', trick: 'Rise', color: '#ffd36c', title: 'Cloud Surf',
    tip: 'Climb, dive and coast on the breeze', route: 'Surf thermals above 522',
    start: onHighway(0, -121), radius: 6.25,
    rings: [[0, -85], [-3, -43], [4, 0], [0, 42], [-6, 84], [5, 126], [3, 168], [0, 210]].map(([u, v]) => {
      const { x, z } = onHighway(u, v)
      return new Vector3(x, highwayHeight(v) + 13.6, z)
    }),
  },
}

export class TimeTrial {
  readonly ride: Ride
  passed = 0
  seconds = 0

  constructor(ride: Ride, player: Runner, space: Space) {
    this.ride = ride
    const { start } = this.course
    player.moveTo(start, bearing(start, this.next), space)
    player.mount(ride)
  }

  get course() { return courses[this.ride] }
  get next() { return this.course.rings[this.passed] }

  step(dt: number, player: Runner) {
    if (player.ride !== this.ride) return 'stopped'
    if (!this.seconds && !player.speed) return
    this.seconds += dt
    const { x, y, z } = player.pos, gate = this.next
    if (Math.hypot(gate.x - x, gate.y - y - 1, gate.z - z) > this.course.radius) return
    this.passed++
    if (this.passed === this.course.rings.length) return 'finish'
    if (this.ride === 'glider') {
      // A thermal tops up only the missing height, so successive boosts cannot stack.
      player.velocity.y = Math.sqrt(2 * glideGravity * Math.max(0, gate.y + 2 - y))
    }
    return 'ring'
  }
}
