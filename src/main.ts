import * as T from 'three'
import { clamp, damp, PI, sin, cos, smoothstep } from './mesh'
import { clearance, inland } from './terrain'
import { landscape } from './land'
import { lodge } from './lodge'
import { dayLength, lighting } from './light'
import { roller } from './roller'
import { wildlife } from './wildlife'
import { sound } from './sound'
import { controls } from './controls'

const canvas = document.querySelector('canvas')!
const context = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })
if (!context) {
  document.body.textContent =
    'Chobe River Flight needs WebGL 2. Try a browser with hardware acceleration enabled.'
  throw new Error('WebGL 2 unavailable')
}
const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(46, 1, 0.05, 225)
let dirty = true
function resize() {
  dirty = true
  camera.aspect = innerWidth / innerHeight
  camera.fov = camera.aspect < 1 ? 57 : 46
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(2500000 / (innerWidth * innerHeight))))
  renderer.setSize(innerWidth, innerHeight, false)
}
resize()
window.addEventListener('resize', resize)
landscape(scene)
const light = lighting(scene, lodge(scene))
const animals = wildlife(scene)
animals.update(0, 0, camera.position)
const pilot = roller()
scene.add(pilot.bird)
const place = document.querySelector('#location')!
const direction = document.querySelector('#direction')!
const compass = document.querySelector<HTMLElement>('.compass')!
let audio: ReturnType<typeof sound> | undefined
const ui = controls(
  canvas,
  () => {
    audio ??= sound()
    audio.volume(ui.music, ui.animals)
    void audio.resume()
  },
  () => void audio?.pause(),
  (music, animals) => audio?.volume(music, animals),
  home,
)

const launch = new T.Vector3(0, 7.12, 56)
const position = launch.clone()
let yaw = 0,
  turn = 0,
  pitch = 0,
  speed = 6,
  time = 0,
  effort = 0,
  returning = false
function home() {
  position.copy(launch)
  turn = pitch = yaw = effort = 0
  speed = 6
  returning = false
}
let clock = 117
let previous = performance.now()
let nextFrame = previous
const headings = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE']
function advance(dt: number) {
  const { x, z } = position
  let steering = ui.turn
  if (Math.abs(x) > 204 || Math.abs(z) > 365) returning = true
  if (returning) {
    const bearing = Math.atan2(-x, z) - yaw
    steering = clamp(Math.atan2(sin(bearing), cos(bearing)) * 2, -1, 1)
    if (Math.abs(x) < 193 && Math.abs(z) < 354) returning = false
  }
  turn = damp(turn, steering, 5, dt)
  pitch = damp(pitch, ui.pitch * 0.69, 4, dt)
  speed = damp(speed, ui.slow ? 3 : ui.boost ? 14 : 8.3 - pitch * 2.3, 2.6, dt)
  yaw += turn * dt * 1.09
  position.x += sin(yaw) * speed * dt * cos(pitch)
  position.z -= cos(yaw) * speed * dt * cos(pitch)
  position.y += sin(pitch) * speed * dt
  const min = clearance(position.x, position.z)
  const ahead = clearance(position.x + sin(yaw) * 5, position.z - cos(yaw) * 5)
  if (ahead > position.y) position.y = damp(position.y, ahead, 3.1, dt)
  position.y = clamp(position.y, min, 57)
  effort = damp(
    effort,
    ui.boost ? 1 : Math.max(smoothstep(pitch, 0, 0.6), 0.67 * smoothstep(sin(time * 1.7), 0.64, 0.94)),
    5,
    dt,
  )
  clock = (clock + dt) % dayLength
  animals.update(time, dt, position)
}

function pose(dt: number) {
  const roll = -turn * 0.73 + 0.045 * sin(time * 1.25) + 0.12 * (1 - smoothstep(time, 0, 3))
  const bird = pilot.bird
  bird.position.copy(position)
  bird.position.y += 0.045 * sin(time * 2.4)
  bird.rotation.set(0.18 + pitch * 0.83, -yaw, roll, 'YXZ')
  pilot.animate(time, dt, effort, roll)
  const distance = clamp(4.37 / camera.aspect, 3.68, 7.2)
  const inclination = 0.155 - pitch * 0.56
  const heading = yaw - turn * 0.092
  camera.position.copy(position)
  camera.position.x -= sin(heading) * distance
  camera.position.z += cos(heading) * distance
  camera.position.y += distance * Math.tan(inclination + 0.126)
  camera.position.y = Math.max(camera.position.y, clearance(camera.position.x, camera.position.z) - 0.2)
  const angle = Math.atan2(position.y - camera.position.y, distance) + 0.126
  camera.rotation.set(angle, -heading, roll * 0.075, 'YXZ')
  const headingIndex = Math.round((yaw * 4) / PI)
  const title = headings[((headingIndex % 8) + 8) % 8]
  const { x, z } = position
  const name = returning
    ? 'Turning home'
    : x > 6 && x < 37 && Math.abs(z) < 66
      ? 'Chobe Game Lodge'
      : inland(x, z) < 1
        ? 'Chobe River'
        : x > 0
          ? 'Chobe National Park'
          : 'Kasika'
  if (place.textContent !== name) place.textContent = name
  if (direction.textContent !== title) direction.textContent = title
  if (turn !== 0) compass.style.setProperty('--offset', `${((-yaw * 6) % 1) * 0.82}em`)
}
function frame(now: number) {
  requestAnimationFrame(frame)
  if (!dirty && now < nextFrame) return
  // Limit GPU load on high refresh rate displays.
  nextFrame = Math.max(nextFrame + 1000 / 60, now)
  const dt = clamp((now - previous) * 0.001, 0, 0.065)
  previous = now
  const playing = ui.started && !ui.paused
  if (dirty || playing) {
    dirty = false
    if (playing) {
      time += dt
      advance(dt)
    }
    pose(dt)
    const night = light(camera, time, clock)
    renderer.render(scene, camera)
    if (playing) audio?.update(camera, animals.herd, night)
  }
}
frame(previous)
