import * as T from 'three'
import { gradient, group, seeded } from './art.ts'
import { ground } from './map.ts'
import { breeze, outdoorLights, texture } from './materials.ts'

const skies = [
  ['#ffdcaa', '#76d7ed', '#2874c8', '#ffd093'],
  ['#ffe8b3', '#46cee4', '#1745a3', '#ffc059'],
  ['#ffb682', '#d26f99', '#462595', '#ffb34f'],
  ['#eda9e8', '#6156c1', '#191245', '#b6f5ff'],
]

function reflectionMap(name: string) {
  const env = texture(name)
  env.mapping = T.EquirectangularReflectionMapping
  return env
}

export class Sky {
  private root: T.Group
  private sun = new T.DirectionalLight(0xffdda5, 2.45)
  private fill = new T.HemisphereLight(0xd4ecff, 0xefacaa, 1.85)
  private fog = new T.Fog(0xffdcaa, 56, 235)
  private pollen: T.Points
  private panoramas = [texture('sunset'), texture('moonrise')]
  private environment = [reflectionMap('reflection-sunset'), reflectionMap('reflection-moonrise')]
  private aim = new T.Vector3()
  private uniforms = {
    low: { value: new T.Color() }, mid: { value: new T.Color() }, high: { value: new T.Color() },
    sunColor: { value: new T.Color() }, time: { value: 0 }, aurora: { value: 0 },
    panorama: { value: this.panoramas[0] }, street: { value: false }, night: { value: false },
  }

  constructor(private scene: T.Scene) {
    this.root = group(scene)
    const dome = new T.Mesh(new T.SphereGeometry(620, 48, 32), new T.ShaderMaterial({
      uniforms: this.uniforms, depthWrite: false, side: T.BackSide,
      vertexShader: `
        varying vec3 ray;
        void main() {
          ray = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec3 ray;
        uniform vec3 low, mid, high, sunColor;
        uniform float time, aurora;
        uniform bool street, night;
        uniform sampler2D panorama;
        void main() {
          vec3 d = normalize(ray);
          float y = max(0.,d.y);
          vec3 c = mix(low,mid,smoothstep(.02,.46,y));
          c = mix(c,high,smoothstep(.36,.95,y));
          float s = distance(d,normalize(vec3(1.,.195,-.14)));
          c += sunColor * (.29*exp(-s*3.8)+.65*exp(-s*11.)+1.25*exp(-s*28.));
          c = mix(c,vec3(2.4,1.95,1.36),1.-smoothstep(.058,.06,s));
          float u = atan(d.z,d.x);
          if (street) {
            c = textureLod(panorama, vec2(u/6.2831853,asin(d.y)/3.14159265)+.5,0.).rgb;
            c = mix(low,c,smoothstep(-.048,.035,d.y));
            if (!night) {
              float r = distance(d,normalize(vec3(-.85,.19,-.52)));
              c *= vec3(1.24,1.13,1.06);
              c += vec3(1.,.51,.167)*(.37*exp(-r*4.)+2.7*exp(-r*38.));
              c += vec3(5.,3.1,1.37)*(1.-smoothstep(.012,.016,r));
            }
          }
          float wave = .36 + .08*sin(4.*u+time*.9)+.04*sin(8.*u-time);
          float curtain = max(0.,y-wave);
          float ribbon = smoothstep(wave-.005,wave+.025,y)*exp(-curtain*9.);
          c += aurora * vec3(.12,.96,.78)*ribbon*(.86+.14*sin(u*180.+time*3.));
          gl_FragColor = vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }))
    dome.renderOrder = -10
    this.root.add(dome)

    const rand = seeded(904)
    const sparks = new T.BufferGeometry()
    sparks.setAttribute('position', new T.Float32BufferAttribute(
      Array.from({ length: 480 }, () => [(rand() - .5) * 90, rand() * 21 - 7, (rand() - .5) * 90]).flat(), 3))
    this.pollen = new T.Points(sparks, new T.PointsMaterial({
      color: 0xffec96, map: gradient(), size: .17, transparent: true, opacity: .85, depthWrite: false, blending: T.AdditiveBlending,
    }))
    scene.add(this.pollen, this.sun, this.sun.target, this.fill)
    this.sun.castShadow = true
    const shadow = this.sun.shadow
    shadow.mapSize.set(2048, 2048)
    Object.assign(shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: .5, far: 200 })
    shadow.camera.updateProjectionMatrix()
    shadow.normalBias = .031
    shadow.bias = -.00013
    this.set(0)
  }

  set(palette: number, aurora = false, night = false) {
    const inside = palette < 0
    const street = palette === 0
    const [low, mid, high, sun] = skies[Math.max(0, palette)]
    this.uniforms.low.value.set(street ? (night ? '#283a5c' : '#a2b3bb') : low)
    this.uniforms.mid.value.set(mid)
    this.uniforms.high.value.set(high)
    this.uniforms.sunColor.value.set(sun)
    this.uniforms.aurora.value = aurora ? 1 : 0
    this.uniforms.street.value = street
    this.uniforms.night.value = night
    this.uniforms.panorama.value = this.panoramas[Number(night)]
    this.scene.environment = street ? this.environment[Number(night)] : null
    this.scene.environmentIntensity = night ? .81 : 1.18
    this.root.visible = this.pollen.visible = !inside
    this.fog.color.copy(this.uniforms.low.value)
    this.fog.near = palette ? 38 : 41
    this.fog.far = palette ? 164 : 275
    this.scene.fog = inside ? null : this.fog
    this.sun.color.set(palette > 1 ? 0xffadc8 : 0xffdaa4)
    this.sun.castShadow = !inside
    this.sun.intensity = inside ? 1.1 : 2.6
    this.fill.intensity = inside ? 2.8 : 1.95
    this.fill.color.set(palette > 1 ? 0xc3bbff : 0xc5e4ff)
    this.fill.groundColor.set(palette ? 0xefadcd : 0xe8aaa0)
    if (street) {
      outdoorLights(night)
      this.sun.color.set(night ? 0xaacbff : 0xffcf8f)
      this.sun.intensity = night ? .86 : 4.92
      this.fill.color.set(night ? 0x8ebaff : 0xc6e1ff)
      this.fill.groundColor.set(night ? 0x836f93 : 0xe2b497)
      this.fill.intensity = night ? .6 : 1.48
    }
  }

  update(camera: T.PerspectiveCamera, time: number) {
    const eye = camera.position
    this.root.position.copy(eye)
    this.uniforms.time.value = time
    this.pollen.position.set(eye.x + 3 * Math.sin(time * .4), eye.y + Math.sin(time), eye.z)
    if (this.uniforms.street.value) {
      breeze.value = time
      const height = Math.max(0, eye.y - ground(eye.x, eye.z))
      camera.getWorldDirection(this.aim).multiplyScalar(Math.min(81, 14 + height * 1.17)).add(eye)
      this.fog.near = 41 + Math.min(84, height * .93)
      this.fog.far = 275 + Math.min(47, height * .51)
      this.sun.position.set(-68, 34, -41)
    } else {
      this.aim.copy(eye)
      this.sun.position.set(59, 49, -32)
    }
    this.sun.target.position.copy(this.aim).round()
    this.sun.position.add(this.sun.target.position)
  }
}
