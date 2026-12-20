/* ═══════════════════════════════════════════════════════════
   形を「小さな立方体の集まり」に直す道具。
   部品ごとに符号つき距離の関数（中が負）で形を書き、格子に切って、表面の升目だけを立方体にする。
   全部の部品を合わせて N 個に収まる範囲で、いちばん細かい格子を選ぶ。
   座標は x 右・y 上・z 手前、形はおよそ -1〜1 に収める。
   ═══════════════════════════════════════════════════════════ */
import { Quaternion, Vector3 } from 'three'

export const N = 2600

/** 1コマぶんの立方体。pos は形の中の座標、size は1辺、tone は明るさ（0 黒〜1 白）、acc は差し色の強さ */
export interface Cubes {
  pos: Float32Array
  quat: Float32Array
  size: Float32Array
  tone: Float32Array
  acc: Float32Array
}
export function makeCubes(): Cubes {
  const quat = new Float32Array(N * 4)
  for (let i = 0; i < N; i++) quat[i * 4 + 3] = 1
  return { pos: new Float32Array(N * 3), quat, size: new Float32Array(N), tone: new Float32Array(N), acc: new Float32Array(N) }
}

export interface View {
  /** 置き場の半径と、置き場の中心から見た画面の左上（形の中の単位）。冒頭の星を画面いっぱいに散らすのに使う */
  left: number
  top: number
  right: number
  bottom: number
}

export interface Form {
  zoom: number
  yaw: number
  tilt: number
  update(t: number, c: Cubes, v: View): void
}

/* ── 距離の関数 ── */
export type Sdf = (x: number, y: number, z: number) => number
const { abs, hypot, max, min, sqrt } = Math
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const smooth = (a: number, b: number, x: number) => {
  const u = clamp01((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}

/** 角を丸めた箱（中心、半分の長さ、角の丸み） */
export const box =
  (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, r = 0): Sdf =>
  (x, y, z) => {
    const a = abs(x - cx) - hx + r
    const b = abs(y - cy) - hy + r
    const c = abs(z - cz) - hz + r
    return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r
  }
export const ball =
  (cx: number, cy: number, cz: number, r: number, sx = 1, sy = 1, sz = 1): Sdf =>
  (x, y, z) =>
    (hypot((x - cx) / sx, (y - cy) / sy, (z - cz) / sz) - r) * min(sx, sy, sz)
/** 両端の丸い棒。太さは a 側と b 側で変えられる */
export const rod = (a: readonly number[], b: readonly number[], ra: number, rb = ra): Sdf => {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const dz = b[2] - a[2]
  const l = dx * dx + dy * dy + dz * dz || 1
  return (x, y, z) => {
    const u = clamp01(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l)
    return hypot(x - a[0] - dx * u, y - a[1] - dy * u, z - a[2] - dz * u) - (ra + (rb - ra) * u)
  }
}
/** y 軸に沿った円柱 */
export const can =
  (cx: number, cy: number, cz: number, r: number, h: number): Sdf =>
  (x, y, z) =>
    max(hypot(x - cx, z - cz) - r, abs(y - cy) - h)
/** z を向いた円（ボタンなど） */
export const disc =
  (cx: number, cy: number, cz: number, r: number, h: number): Sdf =>
  (x, y, z) =>
    max(hypot(x - cx, y - cy) - r, abs(z - cz) - h)
export const union =
  (...f: Sdf[]): Sdf =>
  (x, y, z) =>
    f.reduce((m, g) => min(m, g(x, y, z)), Infinity)
export const cut =
  (a: Sdf, b: Sdf): Sdf =>
  (x, y, z) =>
    max(a(x, y, z), -b(x, y, z))
/** 太さのある円弧（z を向く）。角度は x 軸から左まわり */
export const arc =
  (cx: number, cy: number, cz: number, R: number, r: number, from: number, to: number): Sdf =>
  (x, y, z) => {
    let a = Math.atan2(y - cy, x - cx)
    while (a < from) a += Math.PI * 2
    const k = a <= to ? a : a - to < from + Math.PI * 2 - a ? to : from
    return hypot(x - cx - R * Math.cos(k), y - cy - R * Math.sin(k), z - cz) - r
  }

/* ── 部品 ── */
export interface PartSpec {
  f: Sdf
  /** 調べる範囲 [x0, y0, z0, x1, y1, z1] */
  b: readonly [number, number, number, number, number, number]
  /** 明るさ（0〜1）。2 以上は差し色 */
  tone: number | ((x: number, y: number, z: number) => number)
  /** 動き。位置 p と向き q を書きかえる（部品は原点のまわりに回ってから p だけ動く） */
  move?: (t: number, p: Vector3, q: Quaternion) => void
  /** 大きさの倍率（0 で消える） */
  show?: (t: number, x: number, y: number, z: number) => number
  /** 時刻で変わる色 */
  paint?: (t: number, x: number, y: number, z: number) => number
  /** 中まで詰める（薄いものは表面だけで足りる） */
  solid?: boolean
}

interface Part {
  spec: PartSpec
  from: number
  n: number
}

function cells(s: PartSpec, h: number) {
  const [x0, y0, z0, x1, y1, z1] = s.b
  // 左右が対称の形は、格子の線が真ん中を通るようにそろえる
  const ax = (a: number, b: number) => {
    const n = max(1, Math.round((b - a) / h))
    const c = (a + b) / 2
    return Array.from({ length: n }, (_, i) => c + (i - (n - 1) / 2) * h)
  }
  const X = ax(x0, x1)
  const Y = ax(y0, y1)
  const Z = ax(z0, z1)
  const nx = X.length
  const ny = Y.length
  const nz = Z.length
  const inside = new Uint8Array(nx * ny * nz)
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (s.f(X[i], Y[j], Z[k]) <= 0) inside[i + nx * (j + ny * k)] = 1
  const at = (i: number, j: number, k: number) => i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz && inside[i + nx * (j + ny * k)] === 1
  const out: number[] = []
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        if (!at(i, j, k)) continue
        if (!s.solid && at(i - 1, j, k) && at(i + 1, j, k) && at(i, j - 1, k) && at(i, j + 1, k) && at(i, j, k - 1) && at(i, j, k + 1)) continue
        out.push(X[i], Y[j], Z[k])
      }
  return out
}

const P = new Vector3()
const Q = new Quaternion()
const V = new Vector3()

/** 部品の一覧から形を作る。loose は、格子に乗らない立方体（紙ふぶき、送るデータなど）の数と動き */
export function build(
  view: { zoom: number; yaw: number; tilt: number },
  specs: PartSpec[],
  loose?: { n: number; fill: (t: number, put: Put) => void },
): Form {
  const room = N - (loose?.n ?? 0)
  let h = 0.036
  let grids: number[][] = []
  for (let k = 0; k < 60; k++) {
    grids = specs.map(s => cells(s, h))
    const total = grids.reduce((m, g) => m + g.length / 3, 0)
    if (total <= room) break
    h *= max(1.02, min(1.5, sqrt(total / room) * 0.985))
  }
  const total = min(room, grids.reduce((m, g) => m + g.length / 3, 0))
  const local = new Float32Array(total * 3)
  const tone = new Float32Array(total)
  const parts: Part[] = []
  let o = 0
  grids.forEach((g, i) => {
    const s = specs[i]
    const n = min(g.length / 3, total - o)
    parts.push({ spec: s, from: o, n })
    for (let k = 0; k < n; k++) {
      local.set(g.slice(k * 3, k * 3 + 3), (o + k) * 3)
      tone[o + k] = typeof s.tone === 'number' ? s.tone : s.tone(g[k * 3], g[k * 3 + 1], g[k * 3 + 2])
    }
    o += n
  })
  // 下の立方体から順に番号を振る。流れ出すときは下から崩れ、組み上がるときは下から積まれる
  const rest = new Float32Array(total)
  parts.forEach(p => {
    P.set(0, 0, 0)
    Q.identity()
    p.spec.move?.(0, P, Q)
    for (let k = p.from; k < p.from + p.n; k++) rest[k] = V.set(local[k * 3], local[k * 3 + 1], local[k * 3 + 2]).applyQuaternion(Q).add(P).y
  })
  const slot = slots(rest)

  return {
    ...view,
    update(t, c) {
      for (const p of parts) {
        const { move, show, paint } = p.spec
        P.set(0, 0, 0)
        Q.identity()
        move?.(t, P, Q)
        for (let k = p.from; k < p.from + p.n; k++) {
          const i = slot[k]
          const x = local[k * 3]
          const y = local[k * 3 + 1]
          const z = local[k * 3 + 2]
          V.set(x, y, z).applyQuaternion(Q).add(P)
          c.pos[i * 3] = V.x
          c.pos[i * 3 + 1] = V.y
          c.pos[i * 3 + 2] = V.z
          c.quat[i * 4] = Q.x
          c.quat[i * 4 + 1] = Q.y
          c.quat[i * 4 + 2] = Q.z
          c.quat[i * 4 + 3] = Q.w
          c.size[i] = h * 0.94 * (show ? show(t, x, y, z) : 1)
          const v = paint ? paint(t, x, y, z) : tone[k]
          c.acc[i] = v >= 2 ? 1 : 0
          c.tone[i] = v >= 2 ? 0.5 : v
        }
      }
      finish(c, t, h, total, slot, loose)
    },
  }
}

export type Put = (x: number, y: number, z: number, size: number, tone: number) => void

/** 高さの順に、0〜N-1 の中へ均等に割りふる。余った番号は、使わない立方体（大きさ0）になる */
export function slots(rest: Float32Array) {
  const n = rest.length
  const order = Array.from(rest, (_, i) => i).sort((a, b) => rest[a] - rest[b])
  const out = new Uint16Array(N)
  const used = new Uint8Array(N)
  order.forEach((k, r) => {
    const i = Math.floor((r * N) / n)
    out[k] = i
    used[i] = 1
  })
  let o = n
  for (let i = 0; i < N; i++) if (!used[i]) out[o++] = i
  return out
}

export function finish(c: Cubes, t: number, h: number, total: number, slot: Uint16Array, loose?: { n: number; fill: (t: number, put: Put) => void }) {
  let o = total
  loose?.fill(t, (x, y, z, size, v) => {
    if (o >= N) return
    const i = slot[o++]
    c.pos[i * 3] = x
    c.pos[i * 3 + 1] = y
    c.pos[i * 3 + 2] = z
    c.quat[i * 4] = c.quat[i * 4 + 1] = c.quat[i * 4 + 2] = 0
    c.quat[i * 4 + 3] = 1
    c.size[i] = h * size
    c.acc[i] = v >= 2 ? 1 : 0
    c.tone[i] = v >= 2 ? 0.5 : v
  })
  // 使わない立方体は、高さの近い立方体に重ねて隠しておく
  for (; o < N; o++) {
    const i = slot[o]
    const j = slot[(o * 7) % max(1, total)]
    c.pos[i * 3] = c.pos[j * 3]
    c.pos[i * 3 + 1] = c.pos[j * 3 + 1]
    c.pos[i * 3 + 2] = c.pos[j * 3 + 2]
    c.size[i] = 0
    c.tone[i] = c.tone[j]
    c.acc[i] = c.acc[j]
  }
}
