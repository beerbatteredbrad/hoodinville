import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const tau = Math.PI * 2
export const halfPi = Math.PI / 2
export const ink = 0x182344
export const ivory = 0xfff6d7
export const mint = 0x5cffe7
export const coral = 0xff542d

export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function gable() {
  const points = [
    [-.5, -.5, .5], [.5, -.5, .5], [0, .5, .5],
    [-.5, -.5, -.5], [.5, -.5, -.5], [0, .5, -.5],
  ]
  const faces = [0, 1, 2, 5, 4, 3, 0, 2, 5, 5, 3, 0, 1, 4, 5, 5, 2, 1, 0, 3, 4, 4, 1, 0]
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(faces.flatMap(i => points[i]), 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(faces.flatMap(i => [points[i][0] + .5, points[i][1] + .5]), 2))
  g.computeVertexNormals()
  return g
}

const shapes = {
  box: new T.BoxGeometry(),
  round: new RoundedBoxGeometry(1, 1, 1, 2, .17),
  ball: new T.SphereGeometry(.5, 20, 12),
  rock: new T.DodecahedronGeometry(.53),
  crystal: new T.OctahedronGeometry(.6),
  pillar: new T.CylinderGeometry(.5, .5, 1, 12),
  taper: new T.CylinderGeometry(.35, .5, 1, 10),
  cone: new T.ConeGeometry(.5, 1, 8),
  roof: gable(),
}
type Shape = keyof typeof shapes
type Paint = T.ColorRepresentation

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const part = new T.Group()
  part.position.set(x, y, z)
  parent.add(part)
  return part
}

const paints = new Map<string, T.Material>()

export function part(parent: T.Object3D, shape: Shape, color: Paint,
  x: number, y: number, z: number, w: number, h: number, d: number, lit = false) {
  const key = `${color}:${lit}`
  if (!paints.has(key)) paints.set(key, lit
    ? new T.MeshBasicMaterial({ color })
    : new T.MeshStandardMaterial({ color, roughness: .55, metalness: .14 }))
  const mesh = new T.Mesh(shapes[shape], paints.get(key))
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  mesh.castShadow = mesh.receiveShadow = !lit
  parent.add(mesh)
  return mesh
}

interface Instances {
  geometry: T.BufferGeometry
  material: T.Material
  detail: boolean
  matrices: T.Matrix4[]
  colors: T.Color[]
}

const matte = new T.MeshLambertMaterial()
const luminous = new T.MeshBasicMaterial()
const stamp = new T.Object3D()

// Group repeated static details by shape and city block for instancing and frustum culling.
export class Scenery {
  constructor(
    private readonly batches = new Map<string, Instances>(),
    private readonly basis = new T.Matrix4(),
    private readonly detail = false,
  ) {}

  at(x: number, y: number, z: number, angle = 0, pitch = 0, roll = 0) {
    const local = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, angle, roll, 'YXZ')).setPosition(x, y, z)
    return new Scenery(this.batches, local.premultiply(this.basis), this.detail)
  }

  nearby() {
    return new Scenery(this.batches, this.basis, true)
  }

  put(shape: Shape | T.BufferGeometry, color: Paint, x: number, y: number, z: number,
    w: number, h: number, d: number, ry = 0, rx = 0, rz = 0, finish: boolean | T.Material = false) {
    stamp.position.set(x, y, z)
    stamp.rotation.set(rx, ry, rz, 'YXZ')
    stamp.scale.set(w, h, d)
    stamp.updateMatrix()
    const matrix = stamp.matrix.clone().premultiply(this.basis)
    const e = matrix.elements
    const geometry = typeof shape === 'string' ? shapes[shape] : shape
    const material = typeof finish === 'boolean' ? (finish ? luminous : matte) : finish
    const cell = this.detail ? 48 : 100
    const key = `${geometry.id}:${material.uuid}:${cell}:${Math.round(e[12] / cell)}:${Math.round(e[14] / cell)}`
    let batch = this.batches.get(key)
    if (!batch) {
      batch = { geometry, material, detail: this.detail, matrices: [], colors: [] }
      this.batches.set(key, batch)
    }
    batch.matrices.push(matrix)
    batch.colors.push(new T.Color(color))
  }

  box(color: Paint, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, material?: T.Material) {
    this.put('box', color, x, y, z, w, h, d, ry, 0, 0, material)
  }

  bar(color: Paint, from: number[], to: number[], diameter: number, finish?: T.Material) {
    const [x, y, z] = from, dx = to[0] - x, dy = to[1] - y, dz = to[2] - z
    const run = Math.hypot(dx, dz)
    this.put('pillar', color, x + dx / 2, y + dy / 2, z + dz / 2, diameter, Math.hypot(run, dy),
      diameter, Math.atan2(dx, dz), Math.atan2(run, dy), 0, finish)
  }

  light(color: Paint, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.put('box', color, x, y, z, w, h, d, 0, 0, 0, true)
  }

  build(parent: T.Object3D) {
    for (const { geometry, material, detail, matrices, colors } of this.batches.values()) {
      const mesh = new T.InstancedMesh(geometry, material, matrices.length)
      for (let i = 0; i < matrices.length; i++) {
        mesh.setMatrixAt(i, matrices[i])
        mesh.setColorAt(i, colors[i])
      }
      mesh.castShadow = mesh.receiveShadow = !(material instanceof T.MeshBasicMaterial)
      mesh.userData.range = detail ? 81 : 248
      mesh.computeBoundingSphere()
      parent.add(mesh)
    }
    this.batches.clear()
  }
}

export function ring(parent: T.Object3D, color: Paint, radius: number, width: number,
  x = 0, y = 0, z = 0, flat = false, arc = tau) {
  const torus = new T.Mesh(new T.TorusGeometry(radius, width, 6, 64, arc), new T.MeshBasicMaterial({ color }))
  torus.position.set(x, y, z)
  if (flat) torus.rotation.x = halfPi
  parent.add(torus)
  return torus
}

export function donut(parent: T.Object3D, x: number, y: number, z: number, size: number) {
  const root = group(parent, x, y, z)
  root.scale.setScalar(size)
  for (const icing of [false, true]) {
    const layer = new T.Mesh(new T.TorusGeometry(1, icing ? .45 : .48, 12, 40),
      new T.MeshStandardMaterial({ color: icing ? 0xff6196 : 0xe28838, roughness: icing ? .32 : .76 }))
    layer.position.z = icing ? .18 : 0
    layer.castShadow = true
    root.add(layer)
  }
  const sugar = new Scenery()
  for (let i = 0; i < 32; i++) {
    const r = 1 + Math.sin(i * 2.7) * .22
    const a = sugar.at(0, 0, 0, 0, 0, i * tau / 32)
    a.put('box', [ivory, mint, 0xffcc33, 0x8635b3][i % 4], r, 0, .18 + Math.sqrt(.21 - (r - 1) ** 2),
      .16, .063, .056, 0, 0, i * 1.4, true)
  }
  sugar.build(root)
  return root
}

let soft: T.CanvasTexture
export function gradient() {
  if (!soft) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 96
    const ctx = canvas.getContext('2d')!
    const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
    g.addColorStop(0, '#fff')
    g.addColorStop(.2, '#ffffff77')
    g.addColorStop(.55, '#ffffff23')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 96, 96)
    soft = new T.CanvasTexture(canvas)
  }
  return soft
}

export function contactShadow(parent: T.Object3D) {
  const shadow = new T.Mesh(new T.PlaneGeometry(3.6, 2.4), new T.MeshBasicMaterial({
    color: 0x080720, map: gradient(), transparent: true, depthWrite: false,
  }))
  shadow.rotation.x = -halfPi
  parent.add(shadow)
  return shadow
}

export function glow(parent: T.Object3D, color: Paint, size: number, x = 0, y = 0, z = 0, opacity = .5) {
  const sprite = new T.Sprite(new T.SpriteMaterial({
    color, map: gradient(), opacity, blending: T.AdditiveBlending, transparent: true, depthWrite: false,
  }))
  sprite.position.set(x, y, z)
  sprite.scale.setScalar(size)
  parent.add(sprite)
  return sprite
}

export function sign(parent: T.Object3D, text: string, x: number, y: number, z: number,
  width: number, height: number, bg: string, fg = '#fff9db', angle = 0) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = Math.round(768 * height / width)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.font = `900 ${canvas.height * .68}px "Arial Black", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = fg
  ctx.fillText(text, 384, canvas.height * .53, 713)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const plaque = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map, side: T.DoubleSide }))
  plaque.position.set(x, y, z)
  plaque.rotation.y = angle
  parent.add(plaque)
  return plaque
}
