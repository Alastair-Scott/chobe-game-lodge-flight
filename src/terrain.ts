import { heights, north, south } from './survey'
import { clamp, lerp, sin, smoothstep } from './mesh'

// The flight corridor runs east along -Z. Narrow the channel more than the land.
function sample(row: number[], x: number) {
  const u = clamp(x, 0, row.length - 1.001)
  return lerp(row[Math.floor(u)], row[Math.floor(u) + 1], u % 1)
}
export function bank(z: number, side: number) {
  const northing = sample(side > 0 ? south : north, 50 - z / 9.6)
  return (160 - northing) * 0.102
}
export function inland(x: number, z: number) {
  return Math.max(x - bank(z, 1), bank(z, -1) - x)
}
export function floorAt(x: number, z: number) {
  const right = bank(z, 1)
  const side = x >= right ? 1 : -1
  const d = side * (x - (side > 0 ? right : bank(z, -1)))
  if (d <= 0) return 0
  const beach = Math.min(1.65, d * 0.33)
  if (d <= 6) return beach
  const northing = 160 - (x - side * d) / 0.102 - (side * d) / 0.28
  const col = 25 - z / 19.2,
    row = clamp(20 + northing / 60, 0, heights.length - 1.001)
  const h = lerp(sample(heights[Math.floor(row)], col), sample(heights[Math.floor(row) + 1], col), row % 1)
  const rise = clamp((h - 931) * 0.33, 0, 25) + 0.45 * sin(0.14 * x + 0.12 * z) + 0.34 * sin(0.28 * z)
  const garden = side > 0 && Math.abs(z) < 78
  return beach + smoothstep(d, garden ? 19 : 6, garden ? 55 : 41) * rise
}

type Obstacle = { x: number; z: number; r: number; top: number }
const cells = new Map<number, Obstacle[]>()
const key = (x: number, z: number) => Math.floor(x / 16) * 1000 + Math.floor(z / 16)
export function obstacle(x: number, z: number, r: number, top: number) {
  const id = key(x, z)
  const cell = cells.get(id) ?? []
  cell.push({ x, z, r, top })
  cells.set(id, cell)
}

// Raise the flight path on approach and leave enough room for the camera behind.
export function clearance(x: number, z: number) {
  let y = floorAt(x, z) + 1.25
  const id = key(x, z)
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const group = cells.get(id + i * 1000 + j)
      if (!group) continue
      for (const obj of group) {
        const distance = Math.hypot(x - obj.x, z - obj.z)
        y = Math.max(y, obj.top + 1 - Math.max(0, distance - obj.r) * 0.82)
      }
    }
  return y
}
