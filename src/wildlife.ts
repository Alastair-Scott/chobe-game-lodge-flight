import * as T from 'three'
import { bank, floorAt, inland } from './terrain'
import { Model, type Point, PI, sin, cos, pick, random, damp } from './mesh'

type Species = 'elephant' | 'hippo' | 'giraffe' | 'impala' | 'zebra'
const black = 0x39222d,
  ivory = 0xffedc2
function elephant(m: Model) {
  const grey = 0x99888b,
    ear = 0x82757d
  m.ball([-0.3, 1.82, 0], [1.6, 1.34, 1], grey, 10, 6)
  m.ball([1.04, 2.12, 0], [0.83, 0.92, 0.86], grey, 9, 6)
  for (const s of [-1, 1]) {
    m.ball([0.78, 2.07, s * 0.89], [0.39, 0.91, 0.6], ear, 9, 5, 0.24)
    m.ball([1.62, 2.12, s * 0.51], [0.081, 0.085, 0.082], black)
    m.ball([1.654, 2.151, s * 0.56], [0.024, 0.024, 0.024], ivory, 5, 3)
    m.rod([1.45, 1.63, s * 0.42], [2.06, 1.37, s * 0.55], 0.109, ivory, 0.067)
    m.rod([2.06, 1.37, s * 0.55], [2.34, 1.5, s * 0.57], 0.07, ivory, 0.003)
  }
  m.rod([-1.78, 2.2, 0], [-2.03, 1, 0], 0.07, ear, 0.035)
  const trunk = new Model()
  const path: Point[] = [
    [0, 0, 0],
    [0.27, -0.61, 0],
    [0.38, -1.44, 0],
    [0.58, -1.86, 0],
    [0.94, -1.72, 0],
  ]
  const radius = [0.38, 0.28, 0.21, 0.155, 0.12]
  for (let i = 0; i < 4; i++) trunk.rod(path[i], path[i + 1], radius[i], grey, radius[i + 1], 8)
  const nose = trunk.mesh()
  nose.position.set(1.54, 2.23, 0)
  return nose
}
function hippo(m: Model) {
  m.ball([0, 0.03, 0], [1.23, 0.64, 0.87], 0x805e70)
  m.ball([1, 0.25, 0], [0.65, 0.56, 0.69], 0xa27679)
  m.ball([1.51, 0.13, 0], [0.68, 0.4, 0.62], 0xbd8181)
  for (const s of [-1, 1]) {
    m.ball([1.17, 0.7, 0.34 * s], [0.109, 0.104, 0.116], black)
    m.ball([0.74, 0.74, 0.49 * s], [0.12, 0.16, 0.117], 0xa27679)
    m.ball([1.82, 0.44, 0.23 * s], [0.08, 0.062, 0.083], black)
  }
  const rings = new Model()
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 24; i++) {
      if (random() < 0.26) continue
      const edge = (t: number, d: number): Point => [
        0.3 + (2 + j * 0.38 + d) * cos(t),
        0.036,
        (1.35 + j * 0.38 + d) * sin(t),
      ]
      const a = (i * PI) / 12
      rings.face(0xffedb7, edge(a, 0), edge(a + 0.26, 0), edge(a + 0.26, 0.023), edge(a, 0.047))
    }
  return rings.mesh()
}
function grazers(m: Model, kind: Species) {
  const tall = kind === 'giraffe',
    zebra = kind === 'zebra'
  const hide = zebra ? 0xfff7de : tall ? 0xefb34e : 0xcd7939
  const h = tall ? 2.45 : 1.27,
    head = tall ? 4.85 : 2.12
  m.ball([0, h, 0], [1.18, 0.63, 0.52], hide, 10, 6)
  m.rod([0.74, h + 0.22, 0], [1.24, head, 0], 0.44, hide, 0.22, 8)
  m.ball([1.45, head, 0], [0.53, 0.31, 0.27], hide, 9, 5, -0.24)
  m.ball([1.85, head - 0.14, 0], [0.24, 0.2, 0.22], zebra ? black : 0x975539)
  m.rod([-1, h, 0], [-1.37, h - 0.73, 0], 0.053, black, 0.08)
  for (const s of [-1, 1]) {
    m.ball([1.51, head + 0.08, s * 0.225], [0.066, 0.07, 0.066], black)
    m.rod([1.22, head + 0.17, 0.12 * s], [1.04, head + 0.44, s * 0.35], 0.12, hide, 0.032)
    if (!zebra)
      m.rod([1.35, head + 0.16, s * 0.12], [1.15, head + (tall ? 0.46 : 0.86), s * 0.19], 0.062, black, 0.027)
    if (tall) {
      for (let i = 0; i < 7; i++)
        m.ball(
          [0.82 + 0.055 * i, h + 0.41 + 0.27 * i, s * (0.393 - 0.028 * i)],
          [0.15, 0.13, 0.037],
          0x9c5022,
          5,
          3,
        )
      for (let i = 0; i < 13; i++) {
        const u = random(-0.92, 0.93),
          v = random(-0.37, 0.37)
        m.ball(
          [u, h + v, s * 0.5 * Math.sqrt(1 - (u / 1.18) ** 2 - (v / 0.65) ** 2)],
          [0.13, 0.14, 0.071],
          0x9c5022,
          5,
          3,
        )
      }
    }
  }
  if (zebra) {
    for (let i = -4; i <= 4; i++) {
      const r = Math.sqrt(1 - ((i * 0.21) / 1.18) ** 2)
      m.ball([i * 0.21, h, 0], [0.077, 0.65 * r, 0.531 * r], black, 9, 6, -0.14)
    }
    m.rod([0.57, h + 0.43, 0], [1.1, head + 0.23, 0], 0.19, black, 0.097)
  }
}
function animal(kind: Species) {
  const model = new Model()
  const swim = kind === 'hippo',
    big = kind === 'elephant',
    tall = kind === 'giraffe'
  const detail = big ? elephant(model) : swim ? hippo(model) : undefined
  if (!detail) grazers(model, kind)
  const body = model.mesh()
  const leg = new Model()
  const h = big ? 1.65 : tall ? 2.42 : 1.21
  leg.rod(
    [0, 0, 0],
    [0, -h, 0],
    big ? 0.42 : 0.147,
    big ? 0x948084 : kind === 'zebra' ? 0xf7ebcb : 0xca8435,
    big ? 0.31 : 0.085,
  )
  const limb = leg.mesh()
  return (scene: T.Scene, x: number, z: number, scale: number, angle: number, range: number) => {
    const group = new T.Group()
    const torso = body.clone(),
      part = detail?.clone()
    group.add(torso)
    if (part) group.add(part)
    const legs: T.Mesh[] = []
    if (!swim)
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const foot = limb.clone()
          foot.position.set(big ? i * 0.95 - 0.33 : i * 0.69, h, j * (big ? 0.56 : 0.27))
          legs.push(foot)
          group.add(foot)
        }
    group.scale.setScalar(scale)
    const homeX = x,
      homeZ = z
    let target = angle,
      timer = random(3, 10),
      speed = 0,
      stride = random(0, 6)
    const phase = random(0, 6)
    group.position.set(x, floorAt(x, z), z)
    group.rotation.y = -angle
    scene.add(group)
    function move(t: number, dt: number) {
      timer -= dt
      if (timer < 0) {
        timer = random(4, 12)
        target = angle + random(-1.85, 1.85)
      }
      const depth = inland(x + cos(angle) * 1.6, z + sin(angle) * 1.6)
      if ((swim ? depth > -1 : depth < -0.48) || Math.hypot(x - homeX, z - homeZ) > range) {
        target = Math.atan2(homeZ - z, homeX - x)
      }
      const turn = Math.atan2(sin(target - angle), cos(target - angle))
      angle += Math.sign(turn) * Math.min(Math.abs(turn), dt * 0.81)
      speed = damp(speed, timer < 2.3 || Math.abs(turn) > 1.3 ? 0 : swim ? 0.34 : big ? 0.47 : 0.71, 2, dt)
      x += cos(angle) * speed * dt
      z += sin(angle) * speed * dt
      stride += dt * speed * (big ? 4.1 : 6.5)
      group.position.set(x, swim ? 0 : floorAt(x, z) - 0.06, z)
      group.rotation.y = -angle
      torso.position.y = swim
        ? 0.078 * sin(t * 1.7 + phase)
        : 0.047 * sin(stride * 2) + 0.025 * sin(t + phase)
      if (part) {
        if (swim) part.scale.setScalar(1 + 0.09 * sin(t * 1.9 + phase))
        else part.rotation.z = 0.17 * sin(t * 1.5 + phase) + 0.12
      }
      legs.forEach((leg, i) => (leg.rotation.z = sin(stride + (i === 1 || i === 2 ? PI : 0)) * 0.49 * speed))
    }
    return { kind, position: group.position, move }
  }
}

export function wildlife(scene: T.Scene) {
  const species = {
    elephant: animal('elephant'),
    hippo: animal('hippo'),
    giraffe: animal('giraffe'),
    impala: animal('impala'),
    zebra: animal('zebra'),
  }
  const herd = [
    species.elephant(scene, -7.95, 42.9, 1.15, 0.53, 7),
    species.elephant(scene, -6.28, 44.8, 0.58, 0.65, 6),
    species.elephant(scene, -10.85, 41.6, 1.18, 0.23, 8),
    species.elephant(scene, -6.98, 36, 0.91, 0.3, 7),
    species.hippo(scene, 4.92, 43.4, 0.87, 0.64, 4),
    species.hippo(scene, 6.98, 41.3, 0.64, 0.54, 5),
  ]
  for (let z = -365; z <= 365; z += 29) {
    const side = pick([-1, 1])
    for (const d of [3, random(25, 129)]) {
      if (d === 3 && (Math.abs(z) < 39 || (z > 20 && z < 80) || (side > 0 && Math.abs(z) < 74))) continue
      const kind = pick<Species>(
        d === 3
          ? ['hippo', 'hippo', 'elephant', 'elephant', 'impala']
          : ['zebra', 'giraffe', 'elephant', 'impala'],
      )
      const size = kind === 'impala' ? 0.63 : 1
      const angle = random(0, 2 * PI)
      for (let i = 0; i < 4; i++) {
        const v = z + i * 3.6 + random(-1.5, 1.5)
        const x = bank(v, side) + side * (kind === 'hippo' ? -random(2.5, 7.5) : d + random(0, 6))
        herd.push(
          species[kind](
            scene,
            x,
            v,
            size * (i === 1 ? 0.6 : random(0.88, 1.13)),
            angle,
            kind === 'hippo' ? 5 : 13,
          ),
        )
      }
    }
  }
  for (let i = 0; i < 3; i++) herd.push(species.giraffe(scene, -17 - i * 3, 17 - i * 4, 0.93, 0.7, 10))
  const flock = new T.Group()
  const m = new Model()
  m.face(0x574042, [0, 0, 0], [0.44, 0.2, 0.11], [0.56, 0.32, 0.08], [0.26, 0.31, -0.11])
  m.face(0x574042, [0.56, 0.32, 0.08], [0.26, 0.31, -0.11], [0.94, 0.19, 0.27])
  const wing = m.mesh()
  for (let i = 0; i < 15; i++) {
    for (const s of [-1, 1]) {
      const w = wing.clone()
      w.scale.x = s
      w.position.set((i % 2 ? -1 : 1) * i * 1.72, 1.2 * sin(i * 2.4), i * 1.7)
      flock.add(w)
    }
  }
  scene.add(flock)
  function update(t: number, dt: number, eye: T.Vector3) {
    for (const a of herd) if (a.position.distanceToSquared(eye) < 195 ** 2) a.move(t, dt)
    flock.position.set(50 * sin(0.073 * t) - 8, 17 + 4 * sin(0.25 * t), -45 * cos(0.073 * t))
    flock.rotation.y = -PI / 2 - 0.073 * t
    flock.children.forEach(
      (wing, i) => (wing.rotation.z = wing.scale.x * 0.48 * sin(t * 5 + Math.floor(i / 2) * 2)),
    )
  }
  return { herd, update }
}
