import * as T from 'three'

export type Point = [number, number, number]
export const { sin, cos, PI } = Math
export const { clamp, lerp, damp, smoothstep } = T.MathUtils
let seed = 73
export function random(min = 0, max = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return lerp(min, max, seed / 4294967296)
}
export const pick = <T>(values: T[]) => values[Math.floor(random(0, values.length))]
export const painted = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
  side: T.DoubleSide,
})
const ink = new T.Color()
const up = new T.Vector3(0, 1, 0)

// Bake the little solids into a single mesh per articulated part or scenery tile.
export class Model {
  private positions: number[] = []
  private colors: number[] = []
  private indices: number[] = []

  private vertex(x: number, y: number, z: number, c: number, shade = 1) {
    ink.setHex(c).multiplyScalar(shade)
    this.colors.push(ink.r, ink.g, ink.b)
    this.positions.push(x, y, z)
    return this.positions.length / 3 - 1
  }

  face(color: number, ...points: Point[]) {
    const i = this.positions.length / 3
    for (const p of points) this.vertex(...p, color)
    for (let j = 2; j < points.length; j++) this.indices.push(i, i + j - 1, i + j)
  }

  box([x, y, z]: Point, [w, h, d]: Point, c: number, angle = 0, roof = 1) {
    const i = this.positions.length / 3
    for (const sign of [-1, 1]) {
      const scale = (sign < 0 ? 1 : roof) / 2
      for (let j = 0; j < 4; j++) {
        const u = (j === 0 || j === 3 ? -w : w) * scale,
          v = (j < 2 ? -d : d) * scale
        this.vertex(
          x + u * cos(angle) - v * sin(angle),
          y + (sign * h) / 2,
          z + u * sin(angle) + v * cos(angle),
          c,
          sign < 0 ? 0.82 : 1,
        )
      }
    }
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 4, i + 6, i + 5, i + 4, i + 7, i + 6)
    for (let j = 0; j < 4; j++) {
      const a = i + j,
        b = i + ((j + 1) % 4)
      this.indices.push(a, a + 4, b, b, a + 4, b + 4)
    }
  }

  ball([x, y, z]: Point, [w, h, d]: Point, c: number, n = 8, rings = 5, tilt = 0) {
    const base = this.positions.length / 3
    for (let j = 0; j <= rings; j++) {
      const a = (j / rings - 0.5) * PI
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5 * (j % 2)) * 2 * PI) / n
        const u = w * cos(a) * cos(t),
          v = h * sin(a)
        this.vertex(
          x + u * cos(tilt) - v * sin(tilt),
          y + u * sin(tilt) + v * cos(tilt),
          z + d * cos(a) * sin(t),
          c,
          0.88 + 0.12 * sin(a),
        )
        if (j === 0) continue
        const k = base + j * n + i,
          l = base + j * n + ((i + 1) % n)
        if (j > 1) this.indices.push(k - n, k, l - n)
        if (j < rings) this.indices.push(k, l, l - n)
      }
    }
  }

  rod(a: Point, b: Point, r: number, c: number, end = r, n = 6) {
    const q = new T.Quaternion().setFromUnitVectors(
      up,
      new T.Vector3(...b).sub(new T.Vector3(...a)).normalize(),
    )
    const base = this.positions.length / 3
    for (let i = 0; i < n; i++) {
      const t = (i * 2 * PI) / n
      const v = new T.Vector3(cos(t), 0, sin(t)).applyQuaternion(q)
      this.vertex(a[0] + v.x * r, a[1] + v.y * r, a[2] + v.z * r, c, 0.83)
      this.vertex(b[0] + v.x * end, b[1] + v.y * end, b[2] + v.z * end, c)
      const j = base + i * 2,
        k = base + ((i + 1) % n) * 2
      this.indices.push(j, j + 1, k, k, j + 1, k + 1)
      if (i > 1) this.indices.push(base, j - 2, j, base + 1, j + 1, j - 1)
    }
  }

  geometry() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    return geometry
  }
  mesh(material: T.Material = painted) {
    const mesh = new T.Mesh(this.geometry(), material)
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}
