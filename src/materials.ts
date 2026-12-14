import * as T from 'three'
import { gradient } from './art.ts'

const files = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })
const loader = new T.TextureLoader()
const maps = new Map<string, T.Texture>()

try {
  await Promise.all(Object.entries(files).map(async ([path, url]) => {
    const name = path.slice(path.lastIndexOf('/') + 1, -5)
    const map = await loader.loadAsync(url)
    if (name !== 'road-grain') map.colorSpace = T.SRGBColorSpace
    maps.set(name, map)
  }))
} catch (error) {
  document.getElementById('loading')!.textContent = 'Could not load the neighborhood artwork. Reopen HoodinVille in a browser with WebP support.'
  throw error
}

export function texture(name: string, tile = 0) {
  const map = maps.get(name)
  if (!map) throw new Error(`Missing scenery texture: ${name}`)
  if (tile) {
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.setScalar(1 / tile)
    map.anisotropy = 4
  }
  return map
}

// Box UVs run from zero to one regardless of size. Tile in local metres instead,
// so a narrow bay has the same board spacing as the wall behind it.
function finish(name: string, tile: number) {
  const mat = new T.MeshLambertMaterial({ map: texture(name, tile) })
  mat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      vec3 size = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vMapUv *= abs(normal.y) > .9 ? size.xz : abs(normal.x) > .9 ? size.zy : size.xy;
    `)
  }
  return mat
}

export const siding = finish('clapboard', 2.84)
export const batten = finish('batten', 3.05)
export const cedar = finish('cedar', 2.46)
export const shingle = finish('shingle', 3.6)
export const stone = finish('ledgestone', 2.26)
export const blockwork = finish('blockwork', 2.5)
export const flute = finish('flute', 2.94)
export const garage = new T.MeshLambertMaterial({ map: texture('garage'), emissive: 0xffb262 })
garage.onBeforeCompile = shader => {
  // Bake the two sconces' falloff into the panels rather than adding lights per house.
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
    #include <emissivemap_fragment>
    vec2 lamp = vec2((.55 - abs(vMapUv.x - .5))*5., (vMapUv.y - .79)*2.6);
    totalEmissiveRadiance *= diffuseColor.rgb * exp(-dot(lamp,lamp)*.93);
  `)
}
export const bark = new T.MeshLambertMaterial({ map: texture('bark', .45) })
export const metal = new T.MeshStandardMaterial({ metalness: .54, roughness: .36 })
export const paint = new T.MeshPhysicalMaterial({ metalness: .28, roughness: .28, clearcoat: 1, clearcoatRoughness: .11 })
export const glass = new T.MeshStandardMaterial({ metalness: .36, roughness: .085 })
export const bulb = new T.MeshBasicMaterial()
export const halo = new T.MeshBasicMaterial({
  map: gradient(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
})

function windowGlass(name: string) {
  const map = texture(name)
  return new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xfff2de, roughness: .2, metalness: .2 })
}

export const lit = windowGlass('lamp')
export const blinds = windowGlass('blinds')
export const unlit = windowGlass('shade')
export const study = windowGlass('study')
export const shutter = windowGlass('shutter')
export const clerestory = windowGlass('clerestory')
clerestory.metalness = .46
clerestory.roughness = .105

export const breeze = { value: 0 }

export function foliage(name: string) {
  const mat = new T.MeshLambertMaterial({ map: texture(name), side: T.DoubleSide, alphaTest: .39 })
  mat.onBeforeCompile = shader => {
    shader.uniforms.breeze = breeze
    shader.vertexShader = 'uniform float breeze;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 branch = instanceMatrix[3].xyz;
      float phase = breeze*1.63 - dot(branch.xz,vec2(.43,.22));
      float sway = sin(phase) + .34*sin(phase*2.81 + branch.y*3.7);
      transformed.x += sway*uv.y*uv.y*min(.051,.12/length(instanceMatrix[0].xyz));
    `)
    // Both sides of thin leaves catch skylight, even when viewed from below.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `
      #include <normal_fragment_begin>
      normal = normalize(normal * .54 + mat3(viewMatrix) * vec3(0.,.85,0.));
    `)
  }
  return mat
}

export function outdoorLights(night: boolean) {
  garage.emissiveIntensity = night ? .48 : .016
  lit.emissiveIntensity = night ? 2.25 : .55
  blinds.emissiveIntensity = night ? 1.93 : .44
  unlit.emissiveIntensity = night ? .06 : .19
  shutter.emissiveIntensity = night ? .047 : .09
  study.emissiveIntensity = night ? 1.73 : .39
  clerestory.emissiveIntensity = night ? 2.7 : .18
  bulb.color.setScalar(night ? 5.4 : 1.35)
  halo.opacity = night ? .43 : .077
}
