import * as T from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { halfPi, seeded, tau } from './art.ts'
import { circuit, clamp, curbs, ground, lerp, pavement, pond, rotary, streets, terrain, treesAt, turnaround, water,
  type Driveway, type Point, type Street } from './map.ts'
import { texture } from './materials.ts'

export function along(street: Street, spacing: number, offset: number,
  place: (x: number, z: number, dx: number, dz: number, i: number) => void) {
  let index = 0
  for (let i = 1; i < street.points.length; i++) {
    const [a, b] = street.points[i - 1], [x, z] = street.points[i]
    const len = Math.hypot(x - a, z - b)
    const dx = (x - a) / len, dz = (z - b) / len
    for (; offset < len; offset += spacing) {
      place(a + dx * offset, b + dz * offset, dx, dz, index++)
    }
    offset -= len
  }
}

const { west, north, width, depth } = terrain
const island = Array.from({ length: 72 }, (_, i) => [
  turnaround.x + turnaround.island * Math.cos(i * tau / 72),
  turnaround.z + turnaround.island * Math.sin(i * tau / 72),
])

// A common address for road coverage, contact shade and lamp pools keeps the
// rolling pavement, driveways and lawns aligned, even under moving sunlight.
class GroundMap {
  private ctx: CanvasRenderingContext2D
  private map: T.CanvasTexture
  readonly evening = { value: 0 }

  constructor() {
    const canvas = document.createElement('canvas')
    canvas.width = Math.min(4096, width * 4)
    canvas.height = Math.min(4096, depth * 4)
    const c = this.ctx = canvas.getContext('2d')!
    c.scale(canvas.width / width, canvas.height / depth)
    c.translate(-west, -north)
    c.fillStyle = '#00ff00'
    c.fillRect(west, north, width, depth)
    c.beginPath()
    for (const line of [...curbs, island]) {
      c.moveTo(line[0][0], line[0][1])
      for (const [x, z] of line) c.lineTo(x, z)
      c.closePath()
    }
    c.fillStyle = '#ffff00'
    c.fill('evenodd')
    this.map = new T.CanvasTexture(canvas)
    this.map.anisotropy = 4
  }

  asphalt(points: number[][], width: number) {
    const c = this.ctx
    c.save()
    c.beginPath()
    for (const [x, z] of points) c.lineTo(x, z)
    c.lineWidth = width
    c.lineJoin = 'round'
    c.strokeStyle = '#ffff00'
    c.stroke()
    c.restore()
  }

  patch(x: number, z: number, rx: number, rz: number, angle: number, opacity: number, light: boolean) {
    const c = this.ctx
    c.save()
    c.translate(x, z)
    c.rotate(-angle)
    c.scale(rx, rz)
    c.globalCompositeOperation = light ? 'lighter' : 'multiply'
    c.globalAlpha = opacity
    const color = light ? '#0000ff' : '#ff00ff'
    const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    fade.addColorStop(0, color)
    fade.addColorStop(light ? .43 : .54, color + (light ? '94' : 'c0'))
    fade.addColorStop(1, color + '00')
    c.fillStyle = fade
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }

  dress(mat: T.MeshStandardMaterial | T.MeshLambertMaterial) {
    const land = mat instanceof T.MeshStandardMaterial
    mat.onBeforeCompile = shader => {
      shader.uniforms.district = { value: this.map }
      shader.uniforms.evening = this.evening
      shader.vertexShader = 'varying vec2 site;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        site = vec2(position.x, -position.z);
      `)
      shader.fragmentShader = `
        varying vec2 site;
        uniform sampler2D district;
        uniform float evening;
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 layer = texture2D(district, (site+vec2(${-west}.,${north + depth}.))/vec2(${width}.,${depth}.)).rgb;
        diffuseColor.rgb *= layer.g;
      `).replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.,.51,.18) * layer.b * (.025 + evening*.63) *
          (.15 + diffuseColor.rgb * 1.8);
      `)
      if (!land) return
      shader.uniforms.asphalt = { value: texture('asphalt', 1) }
      shader.uniforms.grain = { value: texture('road-grain', 1) }
      shader.fragmentShader = 'uniform sampler2D asphalt, grain;\n' + shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', `
          #include <roughnessmap_fragment>
          float street = smoothstep(.36,.61,layer.r);
          vec2 crossGrain = mat2(.77,.64,-.64,.77)*site/9.71;
          vec3 grit = texture2D(grain,site/5.9).rgb;
          vec3 road = mix(texture2D(asphalt,site/5.9).rgb, texture2D(asphalt,crossGrain).rgb,.36);
          float damp = mix(grit.b,texture2D(grain,crossGrain).b,.54);
          float wet = street * (1.-smoothstep(.26,.62,damp)) * (.32+.68*evening);
          diffuseColor.rgb = mix(diffuseColor.rgb, road*layer.g*(1.-.44*wet), street);
          roughnessFactor = mix(.92,.72-.55*wet,street);
        `)
        .replace('#include <normal_fragment_maps>', `
          #include <normal_fragment_maps>
          normal = normalize(normal + mat3(viewMatrix)*vec3(grit.x-.5,0.,grit.y-.5)*street*.45);
        `)
        .replace('#include <opaque_fragment>', `
          #include <opaque_fragment>
          gl_FragColor.a = 1. - .83 * wet;
        `)
    }
    return mat
  }
}

function hillside(parent: T.Group, map: GroundMap) {
  const material = map.dress(new T.MeshStandardMaterial({
    map: texture('grass', 4.2), vertexColors: true, roughness: .91,
  }))
  const lawn = new T.Color(0xe5fcd1), dry = new T.Color(0xffc491), fir = new T.Color(0x547162)
  for (let u = west; u < west + width; u += 64) for (let v = north; v < north + depth; v += 64) {
    const park = rotary.x >= u && rotary.x < u + 64 && rotary.z >= v && rotary.z < v + 64
    const n = park ? 256 : 32
    const geo = new T.PlaneGeometry(64, 64, n, n).rotateX(-halfPi).translate(u + 32, 0, v + 32)
    const vertices = geo.getAttribute('position'), uv = geo.getAttribute('uv')
    const colors: number[] = []
    for (let i = 0; i < vertices.count; i++) {
      let x = vertices.getX(i), z = vertices.getZ(i)
      // Extend only the last cell into the fog so flight never exposes a cut edge.
      if (x === west || x === west + width) x += x === west ? -320 : 320
      if (z === north || z === north + depth) z += z === north ? -320 : 320
      // Match the two-metre spacing of the neighboring tiles at the park's seams.
      let y = ground(x, z)
      if (park && (x === u || x === u + 64)) {
        const a = Math.floor(z / 2) * 2
        y = lerp(ground(x, a), ground(x, a + 2), (z - a) / 2)
      } else if (park && (z === v || z === v + 64)) {
        const a = Math.floor(x / 2) * 2
        y = lerp(ground(a, z), ground(a + 2, z), (x - a) / 2)
      }
      vertices.setXYZ(i, x, y, z)
      uv.setXY(i, x, -z)
      const shade = .31 + .15 * Math.sin(.17 * x + .18 * z) + .11 * Math.cos(.37 * x - .09 * z)
      const color = lawn.clone().lerp(dry, shade).lerp(fir, treesAt(x, z) * .93)
      colors.push(color.r, color.g, color.b)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, material)
    mesh.receiveShadow = true
    parent.add(mesh)
  }
}

function millpond(parent: T.Group, evening: { value: number }) {
  const shape = new T.Shape(pond.map(([x, z]) => new T.Vector2(x, -z)))
  const shader = {
    uniforms: {
      tDiffuse: { value: null }, color: { value: null }, textureMatrix: { value: null },
      wave: { value: null }, time: { value: 0 }, evening,
    },
    vertexShader: `
      uniform mat4 textureMatrix;
      varying vec4 reflected;
      varying vec3 surface;
      void main() {
        reflected = textureMatrix * vec4(position,1.);
        surface = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec4 reflected;
      varying vec3 surface;
      uniform sampler2D tDiffuse,wave;
      uniform float evening,time;
      void main() {
        vec2 p = surface.xz;
        float a = texture2D(wave,p*vec2(.096,.34)+time*vec2(.012,.039)).b;
        float b = texture2D(wave,p.yx*vec2(.51,.074)-time*vec2(.034,.011)).b;
        vec2 ripple = vec2(a*b-.21,a+b-.9)*vec2(.023,.04);
        vec2 uv = reflected.xy/reflected.w;
        vec3 mirror = texture2D(tDiffuse,uv+ripple).rgb;
        vec3 d = normalize(surface-cameraPosition);
        vec3 color = mix(vec3(.012,.088,.087),vec3(.003,.014,.028),evening);
        float fresnel = pow(1.-abs(d.y),3.);
        gl_FragColor = vec4(mix(color,mirror,.27+.52*fresnel),1.);
        #include <colorspace_fragment>
      }`,
  }
  const lake = new Reflector(new T.ShapeGeometry(shape), { shader, textureWidth: 768, textureHeight: 512, multisample: 0 })
  lake.getRenderTarget().texture.type = T.UnsignedByteType
  lake.rotation.x = -halfPi
  lake.position.y = water
  const mat = lake.material
  if (!(mat instanceof T.ShaderMaterial)) throw new Error('Missing pond reflection shader')
  mat.uniforms.wave.value = texture('road-grain', 1)
  mat.uniforms.evening = evening
  parent.add(lake)
  return (t: number, eye: T.Vector3) => {
    mat.uniforms.time.value = t
    // The hill screens the pond from the starting street.
    lake.visible = eye.z > 0 || (eye.y > 16 && eye.z > -230)
  }
}

type Corner = [number, number]
type Surface = 'concrete' | 'mulch' | 'paint'

class Slabs {
  vertices: number[] = []
  colors: number[] = []
  uv: number[] = []

  quad(a: Corner, b: Corner, c: Corner, d: Corner, h: number, tint: number, edge = h, end = h, endEdge = edge) {
    const color = new T.Color(tint)
    const add = ([x, z]: Corner, height: number) => {
      this.vertices.push(x, ground(x, z) + height, z)
      this.colors.push(color.r, color.g, color.b)
      this.uv.push(x, -z)
    }
    add(a, h); add(b, edge); add(c, end)
    add(c, end); add(b, edge); add(d, endEdge)
  }

  build(parent: T.Group, mat: T.Material) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.vertices, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, mat)
    mesh.receiveShadow = true
    parent.add(mesh)
  }
}

export class Paving {
  private concrete = new Slabs()
  private mulch = new Slabs()
  private paint = new Slabs()
  private map = new GroundMap()
  private crossings: { x: number; z: number; radius: number }[] = []

  asphalt(width: number, ...points: number[][]) {
    this.map.asphalt(points, width)
  }

  path(width: number, ...points: number[][]) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [u, v] = points[i]
      this.rect((x + u) / 2, (z + v) / 2, width, Math.hypot(u - x, v - z) + .36,
        Math.atan2(u - x, v - z), .081, 0xf3ecdf, 'concrete')
    }
  }

  surface(parent: T.Group, geometry: T.BufferGeometry, material: T.MeshLambertMaterial) {
    const mesh = new T.Mesh(geometry, this.map.dress(material))
    mesh.receiveShadow = true
    parent.add(mesh)
  }

  shade(x: number, z: number, rx: number, rz: number, angle = 0, strength = .6) {
    this.map.patch(x, z, rx, rz, angle, strength, false)
  }

  pool(x: number, z: number, radius: number, strength = 1) {
    this.map.patch(x, z, radius, radius, 0, strength, true)
  }

  rect(x: number, z: number, width: number, depth: number, angle: number, h: number,
    color: number, kind: Surface = 'paint') {
    const cs = Math.cos(angle), sn = Math.sin(angle)
    const point = (u: number, v: number): Corner => [x + u * cs + v * sn, z - u * sn + v * cs]
    const nx = Math.ceil(width / 1.6), nz = Math.ceil(depth / 1.6)
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const a = (i / nx - .5) * width, b = (j / nz - .5) * depth
      this[kind].quad(point(a, b), point(a, b + depth / nz),
        point(a + width / nx, b), point(a + width / nx, b + depth / nz), h, color)
    }
  }

  driveway(origin: Point, width: number, drive: Driveway) {
    const { length, direction } = drive
    const nx = Math.sin(direction), nz = Math.cos(direction)
    const skew = clamp(drive.skew, -Math.min(1, length / width), Math.min(1, length / width))
    const apron = (v: number) => clamp(1 - (length - v) / 1.64, 0, 1)
    const point = (u: number, v: number): Corner => {
      u *= 1 + .13 * apron(v)
      v += u * skew * v / length
      return [origin.x + v * nx + u * nz, origin.z + v * nz - u * nx]
    }
    const [x, z] = point(0, length)
    this.crossings.push({ x, z, radius: width * .565 * Math.hypot(1, skew) })
    const panel = (a: number, b: number, from: number, to: number, seam = false) => {
      const top = seam ? .122 : .109
      this.concrete.quad(point(a, from), point(a, to), point(b, from), point(b, to),
        top - .058 * apron(from), seam ? 0x796e63 : 0xf4eddd, top - .058 * apron(to))
    }
    const half = width / 2, rows = Math.ceil(length / 2.6)
    for (let j = 0; j < rows * 2; j++) {
      const from = length * j / (rows * 2), to = length * (j + 1) / (rows * 2)
      for (let k = -2; k < 2; k++) {
        panel(k * half / 2, (k + 1) * half / 2, from, to)
        if (j && j % 2 === 0) panel(k * half / 2, (k + 1) * half / 2, from, from + .022, true)
      }
      if (width > 4) panel(-.011, .011, from, to, true)
    }
  }

  private sidewalk(line: number[][]) {
    const random = seeded(5902)
    const normal = line.map(([x, z], i) => {
      const [a, b] = line[(i + 1) % line.length]
      const d = Math.hypot(a - x, b - z)
      return [(z - b) / d, (a - x) / d]
    })
    const edge = line.map(([x, z], i) => {
      const [u, v] = normal[(i + line.length - 1) % line.length], [a, b] = normal[i]
      const m = Math.max(.6, 1 + u * a + v * b)
      return (offset: number): Corner => [x + (a + u) * offset / m, z + (b + v) * offset / m]
    })
    const height = line.map(([x, z]) => this.crossings.some(c =>
      (x - c.x) ** 2 + (z - c.z) ** 2 < c.radius ** 2) ? .052 : .125)
    // Smooth the two edges separately: a constant offset folds back on itself
    // at the tight bends where the straight street opens into the turnaround.
    const rim = (offset: number) => {
      let points = line.map(([x, z], i) => edge[i](offset + (x > -36 && x < 108 && z > -56 && z < -18 ? 1.86 : .68)))
      for (let pass = 0; pass < 3; pass++) {
        points = points.map(([x, z], i) => {
          const [a, b] = points[(i + points.length - 1) % points.length], [u, v] = points[(i + 1) % points.length]
          return [(a + 2 * x + u) / 4, (b + 2 * z + v) / 4]
        })
      }
      return points
    }
    const inner = rim(0), outer = rim(1.52)
    for (let i = 0; i < line.length; i++) {
      const j = (i + 1) % line.length
      const a = edge[i], b = edge[j], h = height[i], end = height[j]
      this.concrete.quad(a(-.38), a(-.025), b(-.38), b(-.025), .034, 0xd3d1cb, .025)
      this.concrete.quad(a(-.025), a(0), b(-.025), b(0), .025, 0x686457, h, .025, end)
      this.concrete.quad(a(0), a(.18), b(0), b(.18), h, 0xfffdf7, h, end, end)
      this.concrete.quad(a(.18), a(.2), b(.18), b(.2), h, 0xa59d8e, -.06, end)
      const [x, z] = line[i]
      if (line === island || (x < -30 && x > -88 && z > -52 && z < -19)) continue
      this.concrete.quad(inner[i], outer[i], inner[j], outer[j], .084, random() < .57 ? 0xfaf9f6 : 0xede8dd)
      this.concrete.quad(inner[i], inner[i], inner[j], inner[j], -.08, 0xbeb5aa, .084)
      this.concrete.quad(outer[i], outer[i], outer[j], outer[j], .084, 0xbeb5aa, -.08)
      const joint = (points: Corner[]): Corner => {
        const [x, z] = points[i], [u, v] = points[j]
        const t = Math.min(1, .022 / Math.hypot(u - x, v - z))
        return [lerp(x, u, t), lerp(z, v, t)]
      }
      this.concrete.quad(inner[i], outer[i], joint(inner), joint(outer), .092, 0x796d61)
    }
  }

  private markings(street: Street) {
    const w = pavement(street)
    along(street, 1.5, .72, (x, z, dx, dz) => {
      const angle = Math.atan2(dx, dz)
      if (street.kind === 2) this.rect(x, z, w * 2, 1.71, angle, .07, 0xffeee2, 'mulch')
      if (street.kind === 1) for (const side of [-1, 1]) {
        this.rect(x - dz * .11 * side, z + dx * .11 * side, .1, 1.51, angle, .065, 0xecad45)
        this.rect(x - dz * (w - .64) * side, z + dx * (w - .64) * side, .12, 1.51, angle, .066, 0xf9f5df)
      }
    })
    if (circuit.includes(street)) along(street, 11, 4, (x, z, dx, dz) => {
      this.rect(x - dz * (w - .87), z + dx * (w - .87), .18, .42, Math.atan2(dx, dz), .11, 0x64ffdf)
    })
  }

  build(parent: T.Group) {
    hillside(parent, this.map)
    for (const line of [...curbs, island]) this.sidewalk(line)
    for (const street of streets) if (street.kind === 1 || circuit.includes(street)) this.markings(street)
    for (const [x, z] of [[116, -44], [115, -87], [116, 13], [119, 150], [-319, -96]]) {
      for (let i = -4; i <= 4; i++) {
        const horizontal = x < 0
        this.rect(x + (horizontal ? 0 : i), z + (horizontal ? i : 0), .5, 3.4,
          horizontal ? halfPi : 0, .095, 0xfff3da)
      }
    }
    for (const kind of ['concrete', 'mulch', 'paint'] as const) {
      this[kind].build(parent, this.map.dress(new T.MeshLambertMaterial({
        vertexColors: true, side: T.DoubleSide,
        map: kind === 'paint' ? null : texture(kind, kind === 'concrete' ? 3.2 : 2.68),
      })))
    }
    const animate = millpond(parent, this.map.evening)
    return (time: number, night: boolean, eye: T.Vector3) => {
      this.map.evening.value = night ? 1 : 0
      animate(time, eye)
    }
  }
}
