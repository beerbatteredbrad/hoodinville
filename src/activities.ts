import { Vector3 } from 'three'
import { distance, ground, type Point } from './map.ts'

interface Station extends Point { room?: number; label: string }
export type Court = Station & { use: 'hoops'; rim: Vector3 }
export type Activity = Court | (Station & { use: 'bounce' | 'jam' | 'coffee' | 'arcade' })

export const gymLine: Court = {
  use: 'hoops', label: 'Free throw', room: 0, x: 0, z: 0, rim: new Vector3(0, 3.27, -8.7),
}
export const activities: Activity[] = [
  gymLine,
  ...[-1, 1].map((side): Court => ({
    use: 'hoops', label: 'Free throw', x: -578 + side * 13, z: 64,
    rim: new Vector3(-578 + side * 21.31, 29.4 + 3.12, 64),
  })),
  { use: 'bounce', label: 'Donut launch', x: 25.2, z: -32.2 },
  { use: 'bounce', label: 'Donut launch', x: 389, z: -111.5 },
  { use: 'jam', label: 'Start a dance party', x: 169.9, z: -149 },
  { use: 'jam', label: 'Start a dance party', x: 285, z: -105 },
  { use: 'coffee', label: 'Drink a star latte', room: 1, x: -2.1, z: -.45 },
  { use: 'arcade', label: 'Win a pixel trail', room: 2, x: -3.96, z: 7.4 },
]

export function nearbyActivity(pos: Vector3, room?: number) {
  return activities.find(p => p.room === room && distance(p, pos) < 3 &&
    Math.abs(pos.y - (room === undefined ? ground(p.x, p.z) : 0)) < 1.6)
}

export const needle = (t: number) => Math.sin(4.3 * t)
export const onTarget = (t: number) => Math.abs(needle(t)) <= .28

export class FreeThrow {
  readonly from: Vector3
  readonly rim: Vector3
  readonly swish: boolean
  readonly start: number
  private drift: Vector3

  constructor(from: Vector3, court: Court, time: number) {
    this.start = time
    this.rim = court.rim
    this.swish = onTarget(time)
    const direction = this.rim.clone().sub(from).setY(0).normalize()
    this.from = from.clone().addScaledVector(direction, .58)
    this.from.y += court.room === undefined ? 1.65 : 2
    const error = needle(time)
    this.drift = new Vector3(-direction.z, 0, direction.x).multiplyScalar(
      this.swish ? error * .32 : error + Math.sign(error) * .52)
  }

  position(time: number, ball: Vector3) {
    const t = (time - this.start) / .87
    ball.lerpVectors(this.from, this.rim, Math.min(1, t)).addScaledVector(this.drift, t)
    ball.y += 10 * t * (1 - t)
    return t
  }
}
