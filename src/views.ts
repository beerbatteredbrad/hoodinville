import { PerspectiveCamera, Spherical, Vector3 } from 'three'
import { crossing, donuts, skyway, woodin } from './corridor.ts'
import { clamp, ground, rotary, sites, start, type Space } from './map.ts'

// Cameras are relative to the local grade, not to sea level.
const streetEye = [start.x, 2.46, start.z]
const views = [
  { name: 'Little Bear Creek', eye: streetEye, focus: [11.5, 3.04, -21.9], fov: 59 },
  { name: 'The turnaround', eye: streetEye, focus: [-13.65, 1.48, -37.2], fov: 55 },
  { name: 'Down the hill', eye: streetEye, focus: [45, 1.65, start.z], fov: 51 },
  { name: 'Above the rooftops', eye: [43, 54, -84], focus: [-9, 3.4, -35], fov: 56 },
  { name: 'The pond', eye: [-37, 3.15, 116], focus: [5, 1, 71], fov: 54 },
  { name: 'Across the street', eye: streetEye, focus: [11.49, 3.08, -48.7], fov: 54 },
  { name: rotary.name, eye: [159.5, 2.24, -149.32], focus: [179, 1.89, -142.6], fov: 48 },
  { name: 'The concrete bowl', eye: [189.8, 3.51, -136.9], focus: [193.7, 1.17, -150.2], fov: 55 },
  { name: 'Falcon Field', eye: [-199, 97, -151], focus: [-117, 2, -195], fov: 68 },
  { name: 'Above the campus', eye: [-35, 123, -262], focus: [-106, 16, -355], fov: 69 },
  { name: sites[0].name, eye: [-154.6, 6.68, -403.4], focus: [-139.6, 3.84, -373.8], fov: 53 },
  { name: woodin.name, eye: [-496, 11.5, -25], focus: [-523, 4.75, -10], fov: 55 },
  { name: 'The musical yard', eye: [-561, 38, 82], focus: [-578, 2, 40], fov: 68 },
  { name: crossing.name, eye: [257, 2.82, -91], focus: [282, 3.55, -95], fov: 62 },
  { name: skyway.name, eye: [309, 29, -181], focus: [285, 9, -83], fov: 62 },
  { name: donuts.name, eye: [362, 4.41, -95], focus: [377, 6.82, -120], fov: 52 },
]

function point([x, height, z]: number[]) {
  return new Vector3(x, ground(x, z) + height, z)
}

export class Viewfinder {
  index = 0
  private focus = new Vector3()
  private orbit = new Spherical()

  get shot() { return views[this.index] }

  select(delta: number) {
    this.index = (this.index + delta + views.length) % views.length
    this.focus = point(this.shot.focus)
    this.orbit.setFromVector3(point(this.shot.eye).sub(this.focus))
    return `${this.index + 1} / ${views.length}   ${this.shot.name}`
  }

  rotate(dx: number, dy: number) {
    this.orbit.theta -= dx * .005
    this.orbit.phi = clamp(this.orbit.phi - dy * .005, .08, 1.71)
  }

  zoom(delta: number) {
    this.orbit.radius = clamp(this.orbit.radius * Math.exp(delta * .001), 4, 183)
  }

  frame(camera: PerspectiveCamera, space: Space) {
    const eye = camera.position.setFromSpherical(this.orbit).add(this.focus)
    space.camera(this.focus, eye)
    eye.y = Math.max(eye.y, ground(eye.x, eye.z) + .8)
    camera.lookAt(this.focus)
  }
}
