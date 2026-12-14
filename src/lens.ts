import * as T from 'three'

const vertexShader = `
  varying vec2 screenUV;
  void main() {
    screenUV = uv;
    gl_Position = vec4(position.xy,0.,1.);
  }`

// Only the outdoor pass writes reflectivity into alpha. Reuse its depth buffer
// for contact shading and reflections instead of drawing the neighborhood twice.
const develop = `
  varying vec2 screenUV;
  uniform sampler2D photo, depth, bloom;
  uniform vec2 fov, clip;
  uniform float night;

  float meters(vec2 uv) {
    float z = texture2D(depth,uv).x;
    return clip.x * clip.y / (clip.y - z * (clip.y-clip.x));
  }
  vec3 positionAt(vec2 uv) {
    return vec3((uv*2.-1.)*fov,-1.)*meters(uv);
  }
  float occlusion(vec3 p, vec3 n, float noise) {
    float r = min(.044,.49/(-2.*p.z*fov.y));
    vec2 dir = vec2(cos(noise*6.283),sin(noise*6.283));
    float total = 0.;
    for (int j=0; j<9; ++j) {
      vec2 delta = dir * r*(.08+float(j)*.111)*vec2(fov.y/fov.x,1.);
      vec3 v = positionAt(screenUV+delta) - p;
      float d = dot(v,v);
      total += max(0.,dot(n,v)*inversesqrt(d+.0001)-.087)*(1.-smoothstep(.01,.64,d));
      dir = mat2(-.737,.676,-.676,-.737)*dir;
    }
    return min(.52,total*.198);
  }
  vec3 reflection(vec3 p, vec3 n, vec3 original, float noise) {
    vec3 ray = reflect(normalize(p),n);
    ray.xy += (noise-.5)*vec2(.019,.041);
    float stepSize = .16+.12*noise;
    vec3 samplePoint = p + n*.07;
    for (int i=0; i<18; ++i) {
      samplePoint += ray*stepSize;
      stepSize *= 1.31;
      vec2 uv = .5-samplePoint.xy/(2.*samplePoint.z*fov);
      if (samplePoint.z > -.06 || any(greaterThan(abs(uv-.5),vec2(.5)))) break;
      float gap = -samplePoint.z-meters(uv);
      if (gap >= 0. && gap < stepSize*1.4) {
        vec4 reflected = texture2D(photo,uv);
        float border = max(abs(uv.x-.5),abs(uv.y-.5));
        return mix(original,reflected.rgb,(1.-smoothstep(.43,.5,border))*smoothstep(.32,.98,reflected.a));
      }
    }
    return original;
  }
  void main() {
    vec4 source = texture2D(photo,screenUV);
    vec3 color = source.rgb;
    vec3 p = positionAt(screenUV);
    vec3 n = normalize(cross(dFdx(p),dFdy(p)));
    float noise = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if (-p.z<67.) {
      color *= 1.-occlusion(p,n,noise)*(1.-smoothstep(36.,67.,-p.z));
      if (source.a<.968) {
        float fresnel = 1.-abs(dot(n,normalize(p)));
        float strength = (1.-source.a)*(.19+.71*fresnel*fresnel);
        color = mix(color,reflection(p,n,color,noise),strength);
      }
    }
    vec3 glow = textureLod(bloom,screenUV,1.).rgb*.43+textureLod(bloom,screenUV,2.7).rgb*.33
              + textureLod(bloom,screenUV,4.).rgb*.24;
    color += glow*(.25+.66*night);
    color *= 1.095;
    color = color*(1.28+.53*color)/(1.+color*(1.22+.49*color));
    color = max(vec3(0.),(color-.036)*1.029+.036);
    gl_FragColor = vec4(color,1.);
    #include <colorspace_fragment>
  }`

export class Lens {
  private frame: T.WebGLRenderTarget
  private light = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter })
  private quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial())
  private flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private pixel = new T.Vector2()
  private bright: T.ShaderMaterial
  private finish: T.ShaderMaterial

  constructor(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
    const hdr = renderer.extensions.has('EXT_color_buffer_float')
    this.frame = new T.WebGLRenderTarget(1, 1, {
      type: hdr ? T.HalfFloatType : T.UnsignedByteType, samples: Math.min(4, renderer.capabilities.maxSamples),
      depthTexture: new T.DepthTexture(1, 1),
    })
    const uniforms = {
      photo: { value: this.frame.texture }, depth: { value: this.frame.depthTexture }, bloom: { value: this.light.texture },
      pixel: { value: this.pixel }, clip: { value: new T.Vector2(camera.near, camera.far) },
      fov: { value: new T.Vector2() }, night: { value: 0 },
    }
    this.bright = new T.ShaderMaterial({
      uniforms, vertexShader, depthTest: false, depthWrite: false,
      fragmentShader: `
        varying vec2 screenUV;
        uniform sampler2D photo;
        uniform vec2 pixel;
        uniform float night;
        void main() {
          vec3 color = vec3(0.);
          for (int j=0; j<4; ++j) {
            vec2 off = vec2(j%2,j/2)*2.-1.;
            vec3 c = texture2D(photo,screenUV+off*pixel).rgb;
            color += max(c-vec3(.76-.55*night),vec3(0.));
          }
          gl_FragColor = vec4(color*.25,1.);
        }`,
    })
    this.finish = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader: develop, depthTest: false, depthWrite: false })
  }

  resize(renderer: T.WebGLRenderer) {
    const { width, height } = renderer.domElement
    this.frame.setSize(width, height)
    this.light.setSize(Math.ceil(width / 4), Math.ceil(height / 4))
    this.pixel.set(1 / width, 1 / height)
  }

  render(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera, night: boolean) {
    const uniforms = this.finish.uniforms
    uniforms.night.value = night ? 1 : 0
    const f = Math.tan(T.MathUtils.degToRad(camera.fov / 2))
    uniforms.fov.value.set(camera.aspect * f, f)
    renderer.setRenderTarget(this.frame)
    renderer.render(scene, camera)
    renderer.setRenderTarget(this.light)
    this.quad.material = this.bright
    renderer.render(this.quad, this.flat)
    renderer.setRenderTarget(null)
    this.quad.material = this.finish
    renderer.render(this.quad, this.flat)
  }
}
