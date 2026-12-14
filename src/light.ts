import * as T from 'three'
import { PI, sin, cos, smoothstep, lerp, random } from './mesh'

const sunUniforms = `
  uniform vec3 sun, horizon, zenith;
  uniform float night, dusk, time;
  varying vec3 point;
  float hash(vec2 v){return fract(sin(dot(v,vec2(41.71,73.43)))*4375.24);}
`
const skyShader =
  sunUniforms +
  `
void main(){
  vec3 ray=normalize(point-cameraPosition);
  float h=max(ray.y,0.);
  vec3 sky=mix(horizon,zenith,smoothstep(0.,.43-.2*dusk,h));
  float d=length(ray-sun);
  sky+=vec3(1.,.43,.14)*exp(-8.*d)*(1.-night)*.55;
  sky=mix(sky,vec3(1.,1.,.82),1.-smoothstep(.044,.046,d));
  vec2 uv=vec2(atan(ray.z,ray.x),asin(ray.y));
  vec2 star=uv*78.;
  float starLight=hash(floor(star));
  sky+=smoothstep(.96,1.,starLight)*(1.-smoothstep(.015,.127,length(fract(star)-.5)))*night*1.45;
  float moon=length(ray-normalize(vec3(.29,.166,-1.)));
  sky+=vec3(.55,.77,1.)*night*(.15*exp(-12.*moon)+1.-smoothstep(.029,.031,moon));
  // Angular bands keep the long clouds level as the player turns.
  uv*=vec2(20./6.2831853,28.);
  uv.x+=time*.008+floor(uv.y)*.43;
  float cloud=hash(floor(uv));
  vec2 cell=abs(fract(uv)-.5);
  float shape=cell.x*.55+cell.y+max(cell.y-.06,0.)*.9;
  float mask=(1.-smoothstep(.265,.272,shape))*step(.69,cloud)*smoothstep(.035,.083,h)*(1.-smoothstep(.34,.63,h));
  sky=mix(sky,mix(vec3(1.,.89,.61),vec3(1.,.32,.19),dusk),mask*.52*(1.-night));
  gl_FragColor=vec4(sky,1.);
  #include <colorspace_fragment>
}`

const waterShader = `
  vec3 ray=normalize(point-cameraPosition);
  float distanceToEye=length(point-cameraPosition);
  vec2 uv=point.xz*vec2(.47,.82);
  uv.x+=floor(uv.y)*.37;
  float facet=hash(floor(uv)+step(fract(uv.x)+fract(uv.y),1.)*.39);
  outgoingLight*=.86+.23*facet+.045*sin(1.2*time+facet*31.);
  float stripe=abs(normalize(ray.xz).x-sun.x);
  stripe+=max(0.,-dot(ray.xz,sun.xz));
  float reflection=exp(-stripe*8.)*(1.-night);
  outgoingLight=mix(outgoingLight,horizon,(.19+.11*facet)*smoothstep(.2,1.,1.+ray.y));
  outgoingLight+=reflection*vec3(1.,.48,.14)*(.105+.19*facet);
  vec2 p=point.xz*vec2(.93,3.8)+vec2(0.,.25*time);
  p.x+=floor(p.y)*.43;
  float r=hash(floor(p));
  vec2 f=abs(fract(p)-.5);
  float fleck=1.-smoothstep(.087,.108,f.x*.27+f.y);
  float light=smoothstep(.53,.98,sin(r*300.+time*1.6));
  outgoingLight+=vec3(1.,.9,.58)*fleck*light*step(.77-reflection*.39,r)*(.8+reflection)*(1.-night*.83)*(1.-smoothstep(24.,86.,distanceToEye));
  #include <opaque_fragment>
`
export const dayLength = 480
export function lighting(scene: T.Scene, glass: T.MeshBasicMaterial) {
  const fog = new T.FogExp2(0xffdba2, 0.012)
  scene.fog = fog
  const sun = new T.DirectionalLight()
  const ambient = new T.HemisphereLight(0xfff0ea, 0xffdcc7)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 160 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00032
  sun.shadow.normalBias = 0.033
  scene.add(sun, sun.target, ambient)
  const uniforms = {
    sun: { value: new T.Vector3() },
    horizon: { value: fog.color },
    zenith: { value: new T.Color() },
    time: { value: 0 },
    dusk: { value: 0 },
    night: { value: 0 },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(220, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 point;
      void main(){point=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`,
      fragmentShader: skyShader,
    }),
  )
  sky.renderOrder = -1
  const water = new T.MeshLambertMaterial()
  water.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      'varying vec3 point;\n' +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\npoint=(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      sunUniforms + shader.fragmentShader.replace('#include <opaque_fragment>', waterShader)
  }
  const river = new T.Mesh(new T.PlaneGeometry(1250, 1250), water)
  river.rotation.x = -PI / 2
  river.receiveShadow = true
  scene.add(sky, river)

  const fireflies = new T.BufferGeometry()
  const dots = Array.from({ length: 480 }, () => [random(-16, 16), random(0.5, 5.4), random(-75, 72)]).flat()
  fireflies.setAttribute('position', new T.Float32BufferAttribute(dots, 3))
  scene.add(
    new T.Points(
      fireflies,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
      uniform float time;
      varying float glow;
      void main(){
        vec3 p=position;
        p.x+=sin(time*.86+p.z);
        p.y+=.44*cos(time*1.15+p.x);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        glow=smoothstep(.15,1.,sin(time*1.4+p.z*6.))*(1.-smoothstep(8.,49.,-eye.z));
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(138./(-eye.z),2.,20.);
      }`,
        fragmentShader: `
      varying float glow;
      uniform float dusk;
      void main(){
        float v=max(0.,1.-2.*length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.,.84,.34,v*v*dusk*glow);
      }`,
      }),
    ),
  )
  const tint = new T.Color()
  return (camera: T.Camera, t: number, clock: number) => {
    const angle = (2 * PI * clock) / dayLength
    const elevation = 0.31 * cos(angle) + 0.103
    const night = 1 - smoothstep(elevation, -0.112, 0.008)
    const dusk = 1 - smoothstep(elevation, 0.054, 0.117)
    const gold = 1 - smoothstep(elevation, 0.14, 0.285)
    const azimuth = 0.25 * (1 - sin(angle)) - 0.128
    const sunrise = sin(angle) < 0
    const dir = uniforms.sun.value.set(azimuth, elevation, sunrise ? 1 : -1).normalize()
    // Move between horizons while the sun is high or below ground.
    if (Math.abs(sin(angle)) < 0.6) {
      const sweep = ((0.6 - sin(angle)) * PI) / 1.2
      dir.set(azimuth - sin(sweep), elevation, -cos(sweep)).normalize()
    }
    uniforms.time.value = t
    uniforms.night.value = night
    uniforms.dusk.value = dusk
    function color(target: T.Color, day: number, warm: number, red: number, dark: number) {
      target
        .setHex(day)
        .lerp(tint.setHex(warm), gold)
        .lerp(tint.setHex(red), dusk)
        .lerp(tint.setHex(dark), night)
    }
    color(fog.color, 0xffedc4, 0xffdb9f, 0xff9268, 0x515381)
    color(uniforms.zenith.value, 0x68bfdf, 0xf6a071, 0x74367f, 0x101530)
    color(ambient.color, 0xfffaff, 0xfff2ed, 0xd99cc4, 0xa1ade7)
    color(ambient.groundColor, 0xffdebd, 0xffcfac, 0xe08b9a, 0x797ab8)
    color(sun.color, 0xfff3d6, 0xffd487, 0xff8555, 0xb7beff)
    color(water.color, 0x55babc, 0x3cacc1, 0x7257a6, 0x48567f)
    color(glass.color, 0x524051, 0x6b5250, 0xfff3dc, 0xfff2da)
    ambient.intensity = 2.16 - 0.52 * dusk - 0.47 * night
    sun.intensity = lerp(3.15, 1.7, dusk) - 0.86 * night
    sky.position.copy(camera.position)
    const at = sun.target.position.copy(camera.position)
    at.y = 3
    sun.position
      .set(dir.x - 0.55, 0.55 + Math.max(0, elevation), dir.z * 0.68)
      .normalize()
      .multiplyScalar(75)
      .add(at)
    return night
  }
}
