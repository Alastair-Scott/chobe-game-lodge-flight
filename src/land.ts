import * as T from 'three'
import { bank, floorAt, obstacle } from './terrain'
import { Model, type Point, PI, cos, sin, random, pick, painted } from './mesh'

const leaves = [0x788741, 0x8c993b, 0xa5ae43, 0x778437, 0xca9436, 0x576f34]
const bark = 0x723f29
function tree(kind: 'thorn' | 'palm' | 'baobab') {
  const m = new Model()
  if (kind === 'palm') {
    m.rod([0, -0.08, 0], [0.1, 1, 0], 0.037, bark, 0.023)
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        r = random(0.28, 0.46),
        u = random(0.08, 0.23)
      const pt = (d: number, w: number, h: number): Point => [
        0.1 + r * (d * cos(a) - w * sin(a)),
        1 + h,
        r * (d * sin(a) + w * cos(a)),
      ]
      const c = pick(leaves)
      for (const s of [-1, 1]) {
        const edge = pt(0.61, s * 0.21, u * 0.52)
        m.face(c, pt(0, 0, 0), pt(0.46, 0, u), edge)
        m.face(c, edge, pt(0.46, 0, u), pt(1, 0, u - 0.28))
      }
    }
  } else {
    const big = kind === 'baobab'
    const joint: Point = [0.045, big ? 0.55 : 0.36, 0]
    m.rod([0, -0.1, 0], joint, big ? 0.165 : 0.057, bark, big ? 0.107 : 0.033, 7)
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4,
        r = i === 0 ? 0 : random(0.29, 0.56) * (big ? 0.73 : 1)
      const x = r * cos(a),
        z = r * sin(a),
        y = 0.95 - 0.33 * r + random(-0.085, 0.035)
      const elbow: Point = [x * 0.68, big ? 0.71 : 0.56, z * 0.68]
      m.rod(joint, elbow, big ? 0.064 : 0.03, bark, 0.022, 5)
      m.rod(elbow, [x, y, z], 0.025, bark, 0.012, 5)
      m.ball([x, y, z], big ? [0.21, 0.17, 0.22] : [0.36, 0.143, 0.31], pick(leaves), 7, 4)
    }
  }
  return m.geometry()
}
function shrub() {
  const m = new Model()
  for (let i = 0; i < 3; i++)
    m.ball([random(-0.5, 0.5), 0.28, random(-0.4, 0.4)], [0.68, random(0.5, 0.83), 0.57], pick(leaves), 6, 3)
  return m.geometry()
}
function tuft(reeds: boolean) {
  const m = new Model()
  for (let i = 0; i < 9; i++) {
    const x = random(-0.44, 0.44),
      z = random(-0.44, 0.44)
    const color = reeds
      ? pick([0x7c922e, 0x516d32, 0x92a631])
      : pick([0xeab144, 0xfdd96a, 0xd98d34, 0xd5b04a])
    m.face(
      color,
      [x - 0.09, -0.12, z],
      [x + 0.09, -0.12, z + 0.08],
      [x + random(-0.36, 0.36), random(0.42, 1), z + 0.17],
    )
    if (reeds && i % 3 === 0) m.rod([x, 0, z], [x, 1.1, z], 0.018, 0x9da93c, 0.013, 3)
    if (reeds && i % 3 === 0) m.ball([x, 1.1, z], [0.075, 0.14, 0.075], 0xb46a29, 4, 3)
  }
  return m.geometry()
}
const sand = [0xf9ce87, 0xf3c77f, 0xf7c583]
const grass = [0xd8a74a, 0xe6ae55, 0xe2a848, 0xdca74a]
const meadow = [0xa5ab4c, 0xb9b04d, 0xb7ad48]
export function landscape(scene: T.Scene) {
  const plants = [
    tree('thorn'),
    tree('thorn'),
    tree('palm'),
    tree('baobab'),
    shrub(),
    shrub(),
    tuft(false),
    tuft(true),
  ]
  const tiles = new Map<string, T.Matrix4[]>()
  function plant(type: number, x: number, z: number, h: number, turn = random(0, 2 * PI)) {
    const y = floorAt(x, z)
    const key = [type, Math.floor(x / 72), Math.floor(z / 72)].join(',')
    if (!tiles.has(key)) tiles.set(key, [])
    tiles.get(key)!.push(
      new T.Matrix4()
        .makeRotationY(turn)
        .scale(new T.Vector3(h, h, h))
        .setPosition(x, y, z),
    )
    if (type <= 3) obstacle(x, z, h * (type === 2 ? 0.35 : 0.68), y + h * 1.08)
  }
  for (const side of [-1, 1]) {
    for (let start = -480; start < 480; start += 96) {
      const ground = new Model()
      let last: Point[] = []
      const offsets = [
        -1,
        0,
        1.6,
        3.4,
        5.1,
        7,
        10,
        14,
        19,
        24,
        ...Array.from({ length: 51 }, (_, i) => 30 + 6 * i),
      ]
      for (let j = 0; j <= 48; j++) {
        const z = start + j * 2
        const row: Point[] = []
        for (const [i, d] of offsets.entries()) {
          const v = j === 0 || j === 48 ? z : z + random(-0.46, 0.46)
          const x = bank(v, side) + side * (d + (j === 0 || j === 48 ? 0 : random(-0.28, 0.28)))
          row.push([x, d < 0 ? -0.45 : floorAt(x, v), v])
          if (i === 0 || !j) continue
          const palette =
            d <= 1.6
              ? sand
              : sin(x * 0.052 + sin(v * 0.042)) + sin(v * 0.086) > (side > 0 ? 1.4 : 0.45)
                ? meadow
                : grass
          ground.face(pick(palette), last[i - 1], last[i], row[i])
          ground.face(pick(palette), last[i - 1], row[i], row[i - 1])
        }
        last = row
      }
      const land = ground.mesh()
      land.castShadow = false
      scene.add(land)
    }
    for (let i = 0; i < 2950; i++) {
      const z = random(-465, 465),
        d = random(3, 286),
        x = bank(z, side) + side * d
      if (side === 1 && Math.abs(z) < 69 && d < 25) continue
      if (side === -1 && z > 20 && z < 85 && d < 16) continue
      if (sin(z * 0.058) * sin(x * 0.062) > 0.52) continue
      const type = d < 14 && random() < 0.48 ? 2 : pick([0, 0, 1, 1, 1, 3])
      plant(type, x, z, random(3.7, 10.2))
    }
    for (let i = 0; i < 18500; i++) {
      const z = random(-458, 458),
        d = random() ** 2 * 175,
        x = bank(z, side) + d * side
      if (side === 1 && Math.abs(z) < 65 && d > 2 && d < 20) continue
      if (side === -1 && z > 33 && z < 58 && d < 6 && i % 4 !== 0) continue
      if (d < 0.9) plant(7, x - side * 0.34, z, random(0.34, 1.31))
      else if (random() < 0.32) plant(pick([4, 5]), x, z, random(0.5, 2.35))
      else plant(6, x, z, random(0.32, 1))
    }
  }
  plant(0, -13, 43, 9.6, 1)
  plant(1, -17, 26, 8.5)
  plant(2, -12, 22, 8)
  for (const z of [41, 31, 20, 4, -9, -18, -29, -43, -54]) {
    plant(2, bank(z, 1) + 4.3, z, random(7.5, 10.3))
    plant(1, bank(z, 1) + 15, z + 1, random(6.3, 9))
  }
  for (const [key, matrices] of tiles) {
    const type = Number(key.split(',')[0])
    const group = new T.InstancedMesh(plants[type], painted, matrices.length)
    matrices.forEach((matrix, i) => group.setMatrixAt(i, matrix))
    group.castShadow = type <= 5
    group.receiveShadow = true
    scene.add(group)
  }
}
