import * as T from 'three'
import { bank, obstacle } from './terrain'
import { Model, cos, sin, random } from './mesh'

const wood = 0x75412a,
  wall = 0xffd799,
  roof = 0xbf532d
export function lodge(scene: T.Scene) {
  const m = new Model(),
    lights = new Model()
  function rooms(x: number, z: number, bays: number) {
    const w = bays * 2.4,
      y = 1.62
    obstacle(x, z, w / 2 + 1, y + 6)
    m.box([x, y + 2.1, z], [5.8, 4.3, w], wall)
    m.box([x, y + 4.35, z], [7.6, 0.23, w + 0.7], wood)
    m.box([x, y + 5.27, z], [7.9, 1.75, w + 1], roof, 0, 0.25)
    m.box([x, y + 6.16, z], [2.1, 0.16, (w + 1) * 0.26], 0xe07841)
    for (let floor = 0; floor < 2; floor++) {
      const h = y + 0.18 + floor * 2.04
      m.box([x - 3.46, h, z], [1.45, 0.2, w + 0.22], wall)
      for (let j = 0; j < bays; j++) {
        const v = z - w / 2 + j * 2.4 + 1.2
        lights.box([x - 2.92, h + 0.74, v], [0.08, 1.46, 1.32], 0xffbe65)
        lights.rod([x - 2.92, h + 1.31, v], [x - 2.99, h + 1.31, v], 0.66, 0xffcd7a, 0.66, 14)
        m.box([x - 3, h + 0.93, v], [0.085, 1.83, 0.072], wood)
        m.box([x - 4, h + 1, v - 1.1], [0.28, 2.08, 0.28], wall)
        m.box([x + 2.92, h + 1, v], [0.13, 1.23, 1.2], wood)
        for (let k = 0; k < 7; k++)
          m.box([x - 4.08, h + 0.46, v - 1.08 + k * 0.35], [0.07, 0.88, 0.059], wood)
      }
      m.box([x - 4, h + 1, z + w / 2 - 0.14], [0.29, 2.08, 0.29], wall)
      m.box([x - 4.1, h + 0.86, z], [0.12, 0.11, w], wood)
      for (const s of [-1, 1])
        for (const dx of [-1.85, 0, 1.85]) {
          const pos = z + (s * w) / 2
          lights.box([x + dx, h + 1, pos], [0.87, 1.32, 0.09], 0xffb34b)
          m.box([x + dx, h + 1.7, pos + s * 0.07], [1.14, 0.11, 0.29], wood)
          m.box([x + dx, h + 0.31, pos + s * 0.07], [1.11, 0.11, 0.23], wood)
        }
    }
  }
  for (const z of [36, 27, 18, -14, -23, -32, -41, -50]) rooms(bank(z, 1) + 9, z, 3)
  rooms(21, 3, 6)
  rooms(25, -7, 2)
  m.rod([14.1, 1.65, 12.5], [14.1, 1.8, 12.5], 3.15, 0xffe5bc, 3.15, 14)
  m.rod([14.1, 1.8, 12.5], [14.1, 1.84, 12.5], 2.77, 0x3ec9c7, 2.77, 14)
  for (const z of [10, 11.4, 12.8, 14.2]) m.box([18, 1.86, z], [1.6, 0.38, 0.74], 0xfff1cf)
  function deck(x: number, z: number, u: number, v: number, w: number, rails = true) {
    const len = Math.hypot(x - u, z - v),
      a = Math.atan2(v - z, u - x)
    m.box([(x + u) / 2, 1.56, (z + v) / 2], [len + 0.13, 0.21, w], 0xa75e36, a)
    for (const side of [-1, 1]) {
      const dx = -sin(a) * w * 0.46 * side,
        dz = cos(a) * w * 0.46 * side
      if (rails) m.rod([x + dx, 2.47, z + dz], [u + dx, 2.47, v + dz], 0.071, wood)
      const count = Math.ceil(len / 0.84)
      for (let i = 0; i < count; i++) {
        const t = i / count,
          h = x + dx + (u - x) * t,
          k = z + dz + (v - z) * t
        m.rod([h, -0.2, k], [h, rails ? 2.52 : 1.61, k], 0.077, wood)
        if (rails && i % 5 === 0) lights.ball([h, 2.59, k], [0.108, 0.136, 0.108], 0xff9e3c, 6, 4)
      }
    }
    obstacle((x + u) / 2, (z + v) / 2, len * 0.55, 2.6)
  }
  const walk = (z: number) => bank(z, 1) - 0.85
  for (let z = -65; z < 40; z += 5) deck(walk(z), z, walk(z + 5), z + 5, 1.65)
  for (const z of [32, 21, 5, -9, -35, -54]) deck(walk(z), z, bank(z, 1) + 5, z, 1.5, false)
  for (const z of [38, 25, 14, -8, -29, -62]) {
    const x = walk(z)
    deck(x - 3.8, z, x, z, 4.4, false)
    if (z === 25 || z === 14) {
      for (const dx of [-3, -1])
        for (const dz of [-1.6, 1.6]) m.rod([x + dx, 1.57, z + dz], [x + dx, 4.1, z + dz], 0.094, wood)
      m.box([x - 2, 4.68, z], [4.8, 1.48, 5.6], 0xb26733, 0, 0.17)
      obstacle(x - 2, z, 3, 5.4)
    }
  }
  for (const z of [36.7, 39.3]) {
    const x = walk(38) - 5
    m.box([x, 0.42, z], [1.6, 0.66, 2.36], 0xffebbd, 0, 1.1)
    m.box([x, 0.78, z], [1.4, 0.1, 2], wood)
    for (const s of [-1, 1]) m.rod([x + s * 0.61, 0.7, z], [x + s * 0.61, 1.78, z], 0.038, wood)
    m.box([x, 1.82, z], [1.66, 0.11, 2.33], 0xe4b968)
  }
  for (let i = 0; i < 130; i++) {
    const z = random(-55, 41),
      x = bank(z, 1) + random(2.3, 3.6)
    m.ball([x, 1.25, z], [0.64, 0.58, 0.7], 0x788a37, 6, 4)
    for (let k = 0; k < 4; k++)
      m.ball(
        [x + random(-0.38, 0.38), 1.74, z + random(-0.34, 0.34)],
        [0.14, 0.14, 0.14],
        i % 2 ? 0xff804e : 0xffcd4e,
        5,
        3,
      )
  }
  const glass = new T.MeshBasicMaterial({ vertexColors: true })
  scene.add(m.mesh(), lights.mesh(glass))
  return glass
}
