import * as T from 'three'
import { Model, type Point, sin, cos } from './mesh'

const teal = 0x22c9d9,
  navy = 0x182450,
  blue = 0x274999
// Feather coordinates use span, forward distance and height, as in the flight study.
function feather(m: Model, start: Point, end: Point, width: number, c: number) {
  const [x, y, z] = start
  const dx = end[0] - x,
    dy = end[1] - y,
    dz = end[2] - z
  const w = width / Math.hypot(dx, dy)
  const point = (t: number, s: number, h = 0): Point => [
    x + dx * t - dy * s * w,
    z + dz * t + h,
    -y - dy * t - dx * s * w,
  ]
  const rim = [
    point(0, 0),
    point(0.29, 1),
    point(0.58, 1),
    point(0.89, 0.58),
    point(1, 0),
    point(0.9, -0.56),
    point(0.58, -1),
    point(0.25, -1),
  ]
  const top = point(0.58, 0, 0.053),
    base = point(0.58, 0, -0.044)
  rim.forEach((p, i) => {
    m.face(c, p, rim[(i + 1) % 8], top)
    m.face(c, rim[(i + 1) % 8], p, base)
  })
}

function wing(s: number) {
  const m = new Model()
  for (let i = 0; i < 8; i++) {
    const t = i / 7
    feather(
      m,
      [s * (0.58 + 0.55 * t), 0.12 + 0.16 * t, 0.04],
      [s * (1.41 + 1.07 * sin(t * 1.52)), -0.91 + 0.98 * t, 0.06 + 0.42 * t * t],
      0.18 - 0.081 * t,
      i > 4 ? navy : blue,
    )
    feather(
      m,
      [s * (0.11 + 0.74 * t), 0.22, 0.04],
      [s * (0.24 + 1.22 * t), -0.82 - 0.17 * t, 0.035 + t * 0.053],
      0.156,
      blue,
    )
  }
  for (let i = 0; i < 13; i++) {
    const t = i / 12
    feather(
      m,
      [s * (0.09 + 1.04 * t), 0.22 + 0.17 * t, 0.12],
      [s * (0.23 + 1.87 * t), -0.6 + 0.71 * t ** 3, 0.13 + t * t * 0.23],
      0.146,
      i > 8 ? 0x529aea : teal,
    )
  }
  for (let i = 0; i < 11; i++) {
    const t = i / 10
    feather(
      m,
      [s * 0.1, 0.12, 0.125],
      [s * (0.3 + 1.49 * t), -0.27 + 0.55 * t, 0.17 + t * t * 0.127],
      0.14,
      i < 5 ? 0xbc744f : teal,
    )
  }
  feather(m, [s * 0.1, 0.12, 0.18], [s * 1.41, 0.395, 0.25], 0.158, teal)
  return m.mesh()
}

export function roller() {
  const bird = new T.Group()
  const body = new Model(),
    tail = new Model(),
    head = new Model()
  for (let i = -3; i <= 3; i++) {
    feather(
      tail,
      [0, -0.34, -0.04],
      [i * 0.123, -1.41 + 0.037 * Math.abs(i), -0.09],
      0.112,
      Math.abs(i) === 3 ? blue : 0x2da9cc,
    )
    if (Math.abs(i) === 3) feather(tail, [i * 0.075, -0.94, -0.073], [i * 0.163, -1.92, -0.17], 0.054, navy)
  }
  body.ball([0, 0, 0.05], [0.358, 0.34, 0.796], 0xc282cf, 12, 8)
  body.ball([0, 0.179, 0.13], [0.255, 0.21, 0.55], 0xab6243, 10, 6)
  head.ball([0, 0, 0], [0.309, 0.306, 0.326], 0x59dabe, 12, 7)
  head.rod([0, 0, -0.2], [0, -0.043, -0.54], 0.127, navy, 0.006, 8)
  for (const s of [-1, 1]) {
    head.ball([s * 0.247, 0.055, -0.14], [0.066, 0.074, 0.069], 0x24182b)
    head.ball([s * 0.29, 0.08, -0.153], [0.023, 0.023, 0.023], 0xfffbe1, 6, 4)
  }
  const left = wing(-1),
    right = wing(1),
    fan = tail.mesh(),
    face = head.mesh()
  face.position.set(0.045, 0.263, -0.51)
  bird.add(body.mesh(), left, right, fan, face)
  bird.scale.setScalar(0.4)
  let phase = 0
  function animate(t: number, dt: number, effort: number, roll: number) {
    phase += dt * (9 + effort * 5)
    const flap = sin(phase) * (0.038 + 0.51 * effort) + 0.04 * cos(t * 1.5)
    left.rotation.z = -flap
    right.rotation.z = flap
    fan.rotation.x = 0.09 * sin(t * 2) - effort * 0.17
    fan.rotation.y = roll * 0.3
    face.rotation.y = -0.77 * cos(t * 0.83) + roll * 0.45
    face.rotation.x = 0.09 * sin(t * 2)
  }
  return { bird, animate }
}
