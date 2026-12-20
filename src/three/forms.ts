/* ═══════════════════════════════════════════════════════════
   区画ごとの形。どれも同じ N 個の立方体で組み、作品の実物に寄せる。
   飛行機はゲームの機体のモデル、両手は撮影から復元した関節の動きを、そのまま使う。
   ═══════════════════════════════════════════════════════════ */
import { Euler, Quaternion, Vector3 } from 'three'
import { N, arc, ball, box, build, can, clamp01, cut, disc, finish, rod, slots, smooth, union } from './voxel'
import type { Cubes, Form, PartSpec } from './voxel'

const TAU = Math.PI * 2
const { abs, cos, floor, hypot, max, min, sin, sqrt } = Math
const ACC = 2 // 差し色の印（voxel.ts の tone）
const E = new Euler()

/** 種を固定した乱数（いつも同じ並びにする） */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* ═══════════ 冒頭：渦を巻く銀河。腕はそのまま回り、立方体は内側ほど速く回る ═══════════ */
function galaxy(): Form {
  const r = rng(7)
  const DISK = 1660
  const CORE = 300
  const STARS = 330
  const MOONS = [
    { n: 150, R: 1.12, w: 0.3, a: 0.4, s: 0.105, tone: 0.12, tilt: 0.34 },
    { n: 70, R: 0.74, w: -0.42, a: 2.6, s: 0.066, tone: ACC, tilt: -0.5 },
  ]
  const rad = new Float32Array(N)
  const ang = new Float32Array(N)
  const hgt = new Float32Array(N)
  const rnd = new Float32Array(N)
  const key = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    rnd[i] = r()
    if (i < DISK) {
      rad[i] = 0.16 + 0.84 * Math.pow(r(), 0.72)
      ang[i] = r() * TAU
      hgt[i] = (r() + r() - 1) * 0.055 * (1.3 - rad[i])
      key[i] = -rad[i] + r() * 0.25
    } else if (i < DISK + CORE) {
      rad[i] = 0.2 * Math.pow(r(), 0.6)
      ang[i] = r() * TAU
      hgt[i] = Math.acos(2 * r() - 1)
      key[i] = 0.2 + r() * 0.3
    } else {
      rad[i] = r()
      ang[i] = r()
      hgt[i] = r()
      key[i] = -1.2 + r() * 0.9
    }
  }
  const slot = slots(key)
  // 球の表面に均等に点を置く（小さな惑星）
  const sph = (k: number, n: number): [number, number, number] => {
    const y = 1 - (2 * (k + 0.5)) / n
    const q = sqrt(1 - y * y)
    const a = k * 2.399963
    return [q * cos(a), y, q * sin(a)]
  }
  const put = (c: Cubes, k: number, x: number, y: number, z: number, s: number, v: number) => {
    const i = slot[k]
    c.pos[i * 3] = x
    c.pos[i * 3 + 1] = y
    c.pos[i * 3 + 2] = z
    c.quat[i * 4] = c.quat[i * 4 + 1] = c.quat[i * 4 + 2] = 0
    c.quat[i * 4 + 3] = 1
    c.size[i] = s
    c.acc[i] = v >= 2 ? 1 : 0
    c.tone[i] = v >= 2 ? 0.5 : v
  }
  const inv = new Quaternion()
  const p = new Vector3()
  const view = { zoom: 0.94, yaw: -0.36, tilt: 0.86 }
  return {
    ...view,
    update(t, c, v) {
      const ARMS = 2
      for (let k = 0; k < DISK; k++) {
        const R = rad[k]
        const a = ang[k] + (t * 0.115) / (0.22 + R)
        // 渦の腕：立方体が腕を通るときに大きくなる（腕の形は崩れない）
        const arm = cos(ARMS * (a - Math.log(R + 0.06) * 2.15 - t * 0.07))
        const on = Math.pow(0.5 + 0.5 * arm, 2.6)
        const s = (0.009 + 0.033 * on) * (0.65 + 0.7 * rnd[k]) * (1.12 - 0.35 * R)
        const tone = on > 0.45 ? 0.06 + 0.3 * rnd[k] * rnd[k] : 0.5
        put(c, k, R * cos(a), hgt[k] + sin(a * 2 + t * 0.4) * 0.012, R * sin(a), s, rnd[k] > 0.955 && on > 0.3 ? ACC : tone)
      }
      for (let k = DISK; k < DISK + CORE; k++) {
        const R = rad[k] * (1 + 0.04 * sin(t * 1.4 + rnd[k] * 9))
        const a = ang[k] + t * 0.5
        const q = sin(hgt[k]) * R
        put(c, k, q * cos(a), cos(hgt[k]) * R * 0.72, q * sin(a), 0.022 + 0.018 * rnd[k], ACC)
      }
      let k = DISK + CORE
      // 遠くの星：傾けた円盤の座標に直して、画面いっぱいに散らす
      inv.setFromEuler(E.set(view.tilt, view.yaw, 0, 'XYZ')).invert()
      for (let e = k + STARS; k < e; k++) {
        const far = 0.35 + 0.65 * rnd[k]
        const x = (rad[k] + t * 0.0016 * far) % 1
        p.set(v.left + (v.right - v.left) * x, v.top + (v.bottom - v.top) * ang[k], -0.9).applyQuaternion(inv)
        const tw = 0.7 + 0.3 * sin(t * (0.8 + rnd[k]) + rnd[k] * 40)
        put(c, k, p.x, p.y, p.z, 0.0085 * far * tw * (rnd[k] > 0.93 ? 2 : 1), hgt[k] > 0.94 ? ACC : 0.34)
      }
      for (const m of MOONS) {
        const a = m.a + t * m.w
        const mx = cos(a) * m.R
        const mz = sin(a) * m.R
        const my = sin(a) * m.tilt * 0.35
        for (let j = 0; j < m.n; j++, k++) {
          const ring = m.n > 100 && j >= 92
          let d: [number, number, number]
          if (ring) {
            const b = ((j - 92) / (m.n - 92)) * TAU + t * 0.6
            d = [cos(b) * 1.75, cos(b + 0.6) * 0.42, sin(b) * 1.75]
          } else d = sph(j, ring ? 1 : m.n > 100 ? 92 : m.n)
          const s = ring ? 0.017 : m.s * 0.34
          put(c, k, mx + d[0] * m.s, my + d[1] * m.s, mz + d[2] * m.s, s, ring ? ACC : m.tone)
        }
      }
      // 彗星：尾を引いて、斜めに横切る
      const n = N - k
      const u = (t * 0.085) % 1
      for (let j = 0; k < N; j++, k++) {
        const b = u * 1.5 - 0.1 - j * 0.0034
        p.set(v.left + (v.right - v.left) * (1.05 - b), v.top + (v.bottom - v.top) * (0.06 + b * 0.62) + (rnd[k] - 0.5) * 0.0011 * j, -0.6).applyQuaternion(inv)
        const f = b > 0 && b < 1.2 ? 1 - j / n : 0
        put(c, k, p.x, p.y, p.z, (j === 0 ? 0.03 : 0.018) * f, j < 5 ? ACC : 0.2)
      }
    },
  }
}

/* ═══════════ 一覧：立方体のパズル。面が順に回って、形を組みかえ続ける ═══════════ */
function puzzle(): Form {
  const specs: PartSpec[] = []
  const g = 0.43
  const q1 = new Quaternion()
  // 1周（6手）で元の並びに戻る：x の面を90度、戻す…を、軸と面を変えて続ける
  const turns: [0 | 1 | 2, number, number][] = [[1, 1, 1], [1, 1, -1], [0, 1, 1], [0, 1, -1], [2, 1, 1], [2, 1, -1]]
  const axis = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)]
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        if (!x && !y && !z) continue
        const c: [number, number, number] = [x * g, y * g, z * g]
        specs.push({
          f: box(...c, 0.195, 0.195, 0.195, 0.05),
          b: [c[0] - 0.21, c[1] - 0.21, c[2] - 0.21, c[0] + 0.21, c[1] + 0.21, c[2] + 0.21],
          tone: (px, py, pz) => {
            const inner = 0.14
            if (z === 1 && pz > c[2] + 0.15 && abs(px - c[0]) < inner && abs(py - c[1]) < inner) return (x + y) % 2 === 0 ? ACC : 0.92
            if (y === 1 && py > c[1] + 0.15 && abs(px - c[0]) < inner && abs(pz - c[2]) < inner) return 0.92
            if (x === 1 && px > c[0] + 0.15 && abs(py - c[1]) < inner && abs(pz - c[2]) < inner) return 0.55
            return 0.08
          },
          move: (t, p, q) => {
            const s = (t * 0.55) % turns.length
            const k = floor(s)
            // k 手目までに終わった回転は打ち消し合うので、いまの手だけを足す
            const done = k % 2 === 1
            const [ax, side, dir] = turns[k]
            if ([x, y, z][ax] !== side) return
            const u = smooth(0.12, 0.88, s - k)
            q.copy(q1.setFromAxisAngle(axis[ax], (done ? 1 + dir * u : dir * u) * (Math.PI / 2)))
            void p
          },
        })
      }
  return build({ zoom: 0.96, yaw: -0.62, tilt: 0.5 }, specs)
}

/* ═══════════ GOUN FES：スマホの投票画面。3つの票が伸び、紙ふぶきが舞う ═══════════ */
function goun(): Form {
  const bars = [0, 1, 2]
  const height = (t: number, i: number) => 0.2 + 0.46 * (0.5 + 0.5 * sin(t * 1.15 + i * 2.1)) + 0.1 * sin(t * 2.7 + i)
  const screen = (x: number, y: number) => abs(x) < 0.43 && abs(y) < 0.89
  const r = rng(11)
  const bits = Array.from({ length: 110 }, () => [r(), r(), r(), r()])
  return build(
    { zoom: 0.94, yaw: 0.42, tilt: 0.12 },
    [
      {
        f: box(0, 0, 0, 0.5, 0.98, 0.075, 0.07),
        b: [-0.52, -1, -0.09, 0.52, 1, 0.09],
        tone: (x, y, z) => {
          if (z < 0.03 || !screen(x, y)) return 0.07
          if (hypot(x, y - 0.8) < 0.07 || (abs(x) < 0.1 && abs(y - 0.8) < 0.045)) return 0.03 // カメラの穴
          if (y > 0.5 && y < 0.6 && abs(x) < 0.3) return 0.3 // 見出し
          if (y > 0.38 && y < 0.44 && abs(x) < 0.2) return 0.62
          if (y < -0.64 && y > -0.8 && abs(x) < 0.3) return 0.12 // 投票ボタン
          return 0.95
        },
      },
      ...bars.map(
        (i): PartSpec => ({
          f: box(-0.28 + i * 0.28, -0.12, 0.13, 0.085, 0.42, 0.04),
          b: [-0.28 + i * 0.28 - 0.1, -0.54, 0.09, -0.28 + i * 0.28 + 0.1, 0.3, 0.17],
          tone: ACC,
          solid: true,
          show: (t, _x, y) => clamp01((height(t, i) - (y + 0.54)) / 0.05 + 0.5),
        }),
      ),
    ],
    {
      n: bits.length,
      fill: (t, put) => {
        for (const [a, b, c, d] of bits) {
          const u = (t * (0.1 + 0.07 * d) + b) % 1
          const x = (a - 0.5) * 2 + sin(t * (1 + c) + a * 20) * 0.08
          const z = 0.25 + c * 0.5 - (a > 0.5 ? 0.75 : 0)
          put(x, 1.05 - u * 2.1, z, (0.45 + 0.6 * d) * smooth(0, 0.1, u) * smooth(1, 0.86, u), d > 0.55 ? ACC : d * 0.6)
        }
      },
    },
  )
}

/* ═══════════ 箱の中身はなんだろな：ふたが開いて「？」が浮かび、また閉じる ═══════════ */
function hako(): Form {
  const W = 0.66
  const cyc = (t: number) => (t % 6) / 6
  const open = (t: number) => smooth(0.08, 0.24, cyc(t)) - smooth(0.78, 0.92, cyc(t))
  const rise = (t: number) => smooth(0.14, 0.36, cyc(t)) - smooth(0.7, 0.84, cyc(t))
  // 箱の面に描く「？」（1文字が1升）
  const MARK = ['.####.', '##..##', '....##', '...##.', '..##..', '......', '..##..']
  const mark = (x: number, y: number) => MARK[floor((0.31 - y) / 0.088)]?.[floor((x + 0.264) / 0.088)] === '#'
  const q = union(
    arc(0, 0.2, 0, 0.23, 0.082, -0.75, Math.PI * 0.95),
    rod([0.165, 0.04, 0], [0, -0.13, 0], 0.08),
    rod([0, -0.13, 0], [0, -0.2, 0], 0.08),
    ball(0, -0.42, 0, 0.095),
  )
  return build({ zoom: 0.86, yaw: -0.58, tilt: 0.38 }, [
    {
      f: cut(box(0, -0.5, 0, W, 0.46, W, 0.03), box(0, -0.36, 0, W - 0.1, 0.5, W - 0.1)),
      b: [-W, -0.96, -W, W, -0.04, W],
      tone: (x, y, z) => {
        if (abs(x) < W - 0.06 && abs(z) < W - 0.06 && y > -0.86) return 0.05
        if (z > W - 0.06 && mark(x, y + 0.5)) return 0.96
        if (x > W - 0.06 && mark(-z, y + 0.5)) return 0.96
        return 0.16
      },
    },
    {
      // ふた。奥の辺を軸に開く（原点が軸になるように置く）
      f: cut(box(0, 0, W + 0.04, W + 0.05, 0.09, W + 0.05, 0.03), box(0, -0.08, W + 0.04, W - 0.02, 0.1, W - 0.02)),
      b: [-W - 0.06, -0.1, -0.02, W + 0.06, 0.1, W * 2 + 0.1],
      tone: (x, y) => (y > 0.03 && abs(x) < 0.12 ? 0.92 : 0.12),
      move: (t, p, k) => {
        k.setFromAxisAngle(new Vector3(1, 0, 0), -1.95 * open(t))
        p.set(0, 0.02 + 0.05 * open(t), -W - 0.04)
      },
    },
    {
      f: q,
      b: [-0.34, -0.54, -0.1, 0.34, 0.54, 0.1],
      tone: ACC,
      solid: true,
      move: (t, p, k) => {
        const u = rise(t)
        p.set(0, -0.5 + 1.02 * u + 0.04 * sin(t * 2.4) * u, 0)
        k.setFromAxisAngle(new Vector3(0, 1, 0), 0.5 + sin(t * 0.9) * 0.28)
      },
      show: t => smooth(0.02, 0.3, rise(t)),
    },
  ])
}

/* ═══════════ Cliff Aces：ゲームの機体「ハヤブサ」。旋回しながら飛び、機銃を撃つ ═══════════ */
export interface PlaneFile {
  size: number
  body: string
  prop: string
  hub: [number, number, number]
}
const TONES: Record<number, number> = { 0: 0.06, 1: 0.2, 2: 0.45, 3: 0.95, 9: ACC }
function plane(d: PlaneFile): Form {
  const dec = (s: string) => Int8Array.from(atob(s), ch => (ch.charCodeAt(0) << 24) >> 24)
  const body = dec(d.body)
  const prop = dec(d.prop)
  const nb = body.length / 4
  const np = prop.length / 4
  const S = 1 / 3.5
  const h = d.size * S
  const total = nb + np
  const rest = new Float32Array(total)
  for (let i = 0; i < nb; i++) rest[i] = body[i * 4 + 1] * 0.2 - body[i * 4 + 2] // 機尾から流れ出す
  for (let i = 0; i < np; i++) rest[nb + i] = -24
  const slot = slots(rest)
  const q = new Quaternion()
  const qp = new Quaternion()
  const v = new Vector3()
  const z0 = new Vector3(0, 0, 1)
  const shots = [0, 1, 2, 3]
  return {
    zoom: 1.06,
    yaw: 0.62,
    tilt: 0.42,
    update(t, c) {
      const bank = sin(t * 0.7)
      E.set(-0.1 + 0.1 * sin(t * 0.9), 0.32 * sin(t * 0.7 - 0.9), -0.62 * bank, 'YXZ')
      q.setFromEuler(E)
      const dy = 0.06 * sin(t * 1.3)
      for (let k = 0; k < total; k++) {
        const i = slot[k]
        const a = k < nb ? body : prop
        const o = (k < nb ? k : k - nb) * 4
        v.set((a[o] + 0.5) * h, (a[o + 1] + 0.5) * h, (a[o + 2] + 0.5) * h)
        if (k >= nb) {
          qp.setFromAxisAngle(z0, t * 16)
          v.applyQuaternion(qp)
          v.x += d.hub[0] * S
          v.y += d.hub[1] * S
          v.z += d.hub[2] * S
        }
        v.applyQuaternion(q)
        c.pos[i * 3] = v.x
        c.pos[i * 3 + 1] = v.y + dy
        c.pos[i * 3 + 2] = v.z
        if (k >= nb) qp.premultiply(q)
        const r = k < nb ? q : qp
        c.quat[i * 4] = r.x
        c.quat[i * 4 + 1] = r.y
        c.quat[i * 4 + 2] = r.z
        c.quat[i * 4 + 3] = r.w
        c.size[i] = h * 0.96
        const tone = TONES[a[o + 3]]
        c.acc[i] = tone >= 2 ? 1 : 0
        c.tone[i] = tone >= 2 ? 0.5 : tone
      }
      finish(c, t, h, total, slot, {
        n: N - total,
        fill: (_t, put) => {
          // 機銃の弾と、翼の先から引く筋
          for (const s of shots)
            for (const side of [-1, 1]) {
              const u = (t * 2.6 + s / 4) % 1
              const on = sin(t * 0.7 + 0.4) > 0.2 ? 1 : 0
              for (let j = 0; j < 3; j++) {
                v.set(side * 0.04, 0.1, 1 + u * 0.9 - j * 0.045).applyQuaternion(q)
                put(v.x, v.y + dy, v.z, 0.62 * on * (1 - u), ACC)
              }
            }
          for (let j = 0; j < 40; j++)
            for (const side of [-1, 1]) {
              const u = (j + ((t * 12) % 1)) / 40
              v.set(side * 0.97, -0.03, -0.34 - u * 1.1).applyQuaternion(q)
              put(v.x, v.y + dy + u * u * 0.08 * bank * side, v.z, 0.5 * (1 - u), 0.55)
            }
        },
      })
    },
  }
}

/* ═══════════ ミニリンク：ノートPCとスマホ。文字の束が行き来する ═══════════ */
function minilink(): Form {
  const A = [-0.4, 0.28, -0.12]
  const B = [0.78, -0.02, 0.42]
  const line = (t: number, x: number, y: number, n: number) => {
    const k = floor((0.62 - y) / 0.13)
    return k >= 0 && k < n && (0.62 - y) % 0.13 < 0.06 && x < [0.25, -0.02, 0.18, -0.15][k % 4] + 0.05 * sin(t)
  }
  return build(
    { zoom: 0.94, yaw: 0.36, tilt: 0.34 },
    [
      {
        f: box(-0.4, -0.5, 0.12, 0.6, 0.035, 0.4, 0.02),
        b: [-1.02, -0.56, -0.3, 0.22, -0.44, 0.54],
        tone: (x, y, z) => (y > -0.5 && abs(x + 0.4) < 0.5 && z < 0.22 && z > -0.2 ? 0.1 : y > -0.5 && abs(x + 0.4) < 0.16 && z > 0.28 && z < 0.46 ? 0.55 : 0.74),
      },
      {
        f: box(0, 0.39, 0, 0.6, 0.39, 0.03, 0.03),
        b: [-0.62, 0, -0.04, 0.62, 0.8, 0.04],
        tone: (x, y, z) => (z > 0 && abs(x) < 0.54 && y > 0.07 && y < 0.72 ? (line(0, x, y, 4) && x > -0.46 ? 0.1 : 0.96) : 0.07),
        move: (_t, p, q) => {
          p.set(-0.4, -0.47, -0.28)
          q.setFromAxisAngle(new Vector3(1, 0, 0), -0.22)
        },
      },
      {
        f: box(0, 0, 0, 0.26, 0.5, 0.045, 0.05),
        b: [-0.28, -0.52, -0.06, 0.28, 0.52, 0.06],
        tone: (x, y, z) => (z > 0 && abs(x) < 0.215 && abs(y) < 0.44 ? (y < 0.3 && y > -0.05 && (0.3 - y) % 0.12 < 0.055 && x < 0.12 && x > -0.17 ? 0.1 : 0.96) : 0.07),
        move: (t, p, q) => {
          p.set(0.78, -0.02 + 0.03 * sin(t * 1.4), 0.36)
          q.setFromAxisAngle(new Vector3(0, 1, 0), -0.28)
        },
      },
    ],
    {
      n: 96,
      fill: (t, put) => {
        // 行き（朱）は文の束、帰り（黒）は小さな返事
        const go = (u0: number, a: number[], b: number[], lift: number, n: number, s: number, v: number) => {
          for (let j = 0; j < n; j++) {
            const row = j % 3
            const u = u0 - floor(j / 3) * 0.016
            const k = smooth(0, 1, clamp01(u))
            const on = smooth(0, 0.06, u) * smooth(1, 0.94, u)
            put(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + sin(Math.PI * k) * lift + (row - 1) * 0.055, a[2] + (b[2] - a[2]) * k, s * on, v)
          }
        }
        go((t * 0.4) % 1.3, A, B, 0.52, 60, 1.05, ACC)
        go((t * 0.4 + 0.72) % 1.3, B, A, 0.24, 18, 0.8, 0.1)
      },
    },
  )
}

/* ═══════════ 卒業研究：円筒の電池（18650）。中の残量が、段を追ってゆっくりになりながら上がる ═══════════ */
function battery(): Form {
  // 多段の充電：はじめは速く、段ごとに遅くなる
  const level = (t: number) => {
    const u = (t % 9) / 9
    const seg = [0.2, 0.42, 0.7, 0.9]
    const lv = [0.4, 0.66, 0.84, 0.94]
    let a = 0
    let b = 0
    for (let i = 0; i < 4; i++) {
      if (u < seg[i]) return b + ((lv[i] - b) * (u - a)) / (seg[i] - a)
      a = seg[i]
      b = lv[i]
    }
    return b * smooth(1, 0.92, u)
  }
  const R = 0.42
  const win = (x: number, y: number, z: number) => z > 0.02 && abs(x) < 0.34 && y > -0.66 && y < 0.62
  return build({ zoom: 0.98, yaw: -0.4, tilt: 0.24 }, [
    {
      f: cut(can(0, -0.04, 0, R, 0.86), box(0, -0.02, 0.5, 0.36, 0.64, 0.5, 0.08)),
      b: [-R, -0.92, -R, R, 0.84, R],
      tone: (_x, y) => (y > 0.7 || y < -0.8 ? 0.72 : abs(y - 0.66) < 0.03 ? 0.4 : 0.09),
    },
    { f: can(0, 0.88, 0, 0.17, 0.07), b: [-0.18, 0.8, -0.18, 0.18, 0.97, 0.18], tone: 0.8 },
    {
      // 中身：巻いた電極の層
      f: can(0, -0.02, 0, R - 0.075, 0.66),
      b: [-R, -0.7, -R, R, 0.66, R],
      tone: 0.85,
      show: (_t, x, y, z) => (win(x, y, z) || z > 0 ? 1 : 0),
      paint: (t, x, y, z) => {
        const top = -0.68 + 1.32 * level(t) + 0.018 * sin(x * 9 + t * 3)
        if (y < top) return ACC
        return floor((hypot(x, z) * 40 + x * 20) % 2) ? 0.9 : 0.78
      },
    },
  ])
}

/* ═══════════ 原点：加速度センサーのコントローラー。傾けると、スティックとボタンが応える ═══════════ */
function pad(): Form {
  const body = union(
    box(0, 0.08, 0, 0.56, 0.3, 0.12, 0.11),
    rod([-0.62, 0.06, 0], [-0.8, -0.5, 0.02], 0.25, 0.17),
    rod([0.62, 0.06, 0], [0.8, -0.5, 0.02], 0.25, 0.17),
    ball(-0.58, 0.1, 0, 0.31, 1, 0.95, 0.5),
    ball(0.58, 0.1, 0, 0.31, 1, 0.95, 0.5),
  )
  const roll = (t: number) => 0.34 * sin(t * 1.1)
  const tip = (t: number) => 0.2 * sin(t * 0.8 + 1)
  const held = (t: number, p: Vector3, q: Quaternion) => {
    q.setFromEuler(E.set(-0.2 + tip(t), 0, roll(t), 'XYZ'))
    p.set(0, 0.1, 0)
  }
  const on = (s: PartSpec): PartSpec => ({ ...s, move: s.move ?? held })
  const btn = [[0.58, 0.28], [0.75, 0.12], [0.58, -0.04], [0.41, 0.12]]
  const stick = (x: number, y: number): PartSpec => ({
    f: union(disc(0, 0, 0.1, 0.125, 0.04), disc(0, 0, 0.02, 0.06, 0.09)),
    b: [-0.14, -0.14, -0.08, 0.14, 0.14, 0.15],
    tone: (a, b, z) => (z > 0.08 && hypot(a, b) < 0.075 ? 0.5 : 0.2),
    move: (t, p, q) => {
      held(t, p, q)
      p.add(new Vector3(x, y, 0.14).applyQuaternion(q))
      q.multiply(new Quaternion().setFromEuler(E.set(-tip(t) * 1.6, -roll(t) * 1.4, 0)))
    },
  })
  return build({ zoom: 0.98, yaw: 0.12, tilt: 0.34 }, [
    on({ f: body, b: [-1.02, -0.72, -0.2, 1.02, 0.42, 0.2], tone: (x, y, z) => (z > 0.08 && abs(x) < 0.1 && abs(y - 0.24) < 0.04 ? ACC : 0.86) }),
    on({ f: union(box(-0.58, 0.12, 0.16, 0.055, 0.17, 0.05), box(-0.58, 0.12, 0.16, 0.17, 0.055, 0.05)), b: [-0.76, -0.06, 0.1, -0.4, 0.3, 0.22], tone: 0.08, solid: true }),
    ...btn.map(([x, y], i) =>
      on({
        f: disc(x, y, 0.16, 0.066, 0.05),
        b: [x - 0.08, y - 0.08, 0.1, x + 0.08, y + 0.08, 0.22],
        tone: ACC,
        solid: true,
        paint: t => (floor(t * 2.2) % 4 === i ? ACC : 0.1),
      }),
    ),
    stick(-0.28, -0.12),
    stick(0.28, -0.12),
    on({ f: union(box(-0.56, 0.4, -0.02, 0.2, 0.05, 0.08, 0.04), box(0.56, 0.4, -0.02, 0.2, 0.05, 0.08, 0.04)), b: [-0.8, 0.34, -0.12, 0.8, 0.46, 0.08], tone: 0.12 }),
  ])
}

/* ═══════════ 自己紹介：手を振る小さなロボット ═══════════ */
function buddy(): Form {
  const hop = (t: number) => abs(sin(t * 2.1)) * 0.07
  const up = (t: number, p: Vector3) => p.set(0, hop(t), 0)
  const eye = (x: number): PartSpec => ({
    f: box(x, 0.36, 0.44, 0.062, 0.1, 0.03, 0.03),
    b: [x - 0.07, 0.25, 0.4, x + 0.07, 0.47, 0.48],
    tone: ACC,
    solid: true,
    move: up,
    show: (t, _x, y) => (t % 3.6 < 0.16 ? (abs(y - 0.36) < 0.03 ? 1 : 0) : 1),
  })
  return build({ zoom: 0.98, yaw: 0.34, tilt: 0.12 }, [
    {
      f: box(0, 0.36, 0, 0.54, 0.4, 0.42, 0.16),
      b: [-0.56, -0.06, -0.44, 0.56, 0.78, 0.44],
      tone: (x, y, z) => (z > 0.36 && abs(x) < 0.42 && abs(y - 0.36) < 0.25 ? 0.05 : 0.9),
      move: up,
    },
    eye(-0.19),
    eye(0.19),
    { f: union(box(-0.58, 0.36, 0, 0.06, 0.15, 0.15, 0.04), box(0.58, 0.36, 0, 0.06, 0.15, 0.15, 0.04)), b: [-0.66, 0.18, -0.18, 0.66, 0.54, 0.18], tone: 0.14, move: up },
    {
      f: union(box(0, 0.08, 0, 0.032, 0.12, 0.032), ball(0, 0.22, 0, 0.085)),
      b: [-0.1, -0.04, -0.1, 0.1, 0.32, 0.1],
      tone: (_x, y) => (y > 0.13 ? ACC : 0.12),
      move: (t, p, q) => {
        p.set(0, 0.75 + hop(t), 0)
        q.setFromAxisAngle(new Vector3(0, 0, 1), 0.22 * sin(t * 4.2))
      },
    },
    {
      f: box(0, -0.4, 0, 0.32, 0.29, 0.24, 0.1),
      b: [-0.34, -0.7, -0.26, 0.34, -0.1, 0.26],
      tone: (x, y, z) => (z > 0.18 && hypot(x, y + 0.36) < 0.075 ? ACC : 0.82),
      move: (t, p) => p.set(0, hop(t) * 0.8, 0),
    },
    {
      // 下ろした左手
      f: union(rod([0, 0, 0], [-0.1, -0.3, 0.03], 0.075), ball(-0.11, -0.34, 0.03, 0.095)),
      b: [-0.22, -0.46, -0.1, 0.1, 0.1, 0.14],
      tone: (_x, y) => (y < -0.25 ? 0.12 : 0.84),
      move: (t, p, q) => {
        p.set(-0.39, -0.24 + hop(t) * 0.8, 0)
        q.setFromAxisAngle(new Vector3(0, 0, 1), 0.08 * sin(t * 2.1))
      },
    },
    {
      // 振る右手
      f: union(rod([0, 0, 0], [0.1, 0.32, 0.05], 0.075), ball(0.12, 0.37, 0.05, 0.1)),
      b: [-0.1, -0.1, -0.1, 0.24, 0.5, 0.17],
      tone: (_x, y) => (y > 0.27 ? 0.12 : 0.84),
      move: (t, p, q) => {
        p.set(0.39, -0.26 + hop(t) * 0.8, 0)
        q.setFromAxisAngle(new Vector3(0, 0, 1), -0.75 + 0.42 * sin(t * 6))
      },
    },
    { f: union(box(-0.16, -0.82, 0.04, 0.11, 0.1, 0.17, 0.05), box(0.16, -0.82, 0.04, 0.11, 0.1, 0.17, 0.05)), b: [-0.3, -0.94, -0.16, 0.3, -0.7, 0.24], tone: 0.1 },
  ])
}

/* ═══════════ 連絡：封筒から手紙が出てきて、また戻る ═══════════ */
function mail(): Form {
  const u = (t: number) => {
    const p = (t % 5) / 5
    return smooth(0.1, 0.36, p) - smooth(0.72, 0.94, p)
  }
  const flap = (x: number, y: number) => y - (0.56 - abs(x) * 0.62)
  return build({ zoom: 0.96, yaw: -0.34, tilt: 0.16 }, [
    {
      f: cut(box(0, -0.12, 0, 0.94, 0.6, 0.12, 0.04), box(0, 0.1, 0, 0.86, 0.62, 0.05)),
      b: [-0.96, -0.74, -0.14, 0.96, 0.5, 0.14],
      tone: (x, y, z) => {
        if (z > 0.06) {
          const d = -0.1 + abs(x) * 0.6
          if (abs(y - d) < 0.035) return 0.1 // 合わせ目
          if (hypot(x, y + 0.1) < 0.14) return ACC // 封のしるし
        }
        return 0.9
      },
    },
    {
      f: (x, y, z) => max(abs(z) - 0.03, flap(x, y), -y),
      b: [-0.94, 0, -0.04, 0.94, 0.6, 0.04],
      tone: 0.72,
      move: (_t, p) => p.set(0, 0.44, -0.12),
    },
    {
      f: box(0, 0, 0, 0.74, 0.46, 0.035),
      b: [-0.76, -0.48, -0.04, 0.76, 0.48, 0.04],
      tone: (x, y, z) => (z > 0 && abs(x) < 0.56 && y > -0.2 && y < 0.36 && (0.36 - y) % 0.15 < 0.06 ? ACC : 0.98),
      move: (t, p) => p.set(0, -0.1 + 0.62 * u(t), 0),
    },
  ])
}

/* ═══════════ WAZA：撮影から復元した両手の関節に、立方体の肉を付けて動かす ═══════════ */
export interface JointsFile {
  frames: number
  fps: number
  scale: number
  joints: string
}
const FINGERS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]
const THICK = [0.0115, 0.0098, 0.0098, 0.0092, 0.0082]
function hands(d: JointsFile): Form {
  const raw = Uint8Array.from(atob(d.joints), ch => ch.charCodeAt(0))
  const j16 = new Int16Array(raw.buffer)
  const Z = 1 / 0.15
  // 見る向きの横方向へ、左右の手を少しだけ離して置く（形と動きは撮影のまま）
  const YAW = -0.62
  const gapX = cos(YAW) * 0.16
  const gapZ = sin(YAW) * 0.16
  const J = Float32Array.from(j16, v => v * d.scale * Z)
  /* 立方体ごとの貼り付け先：指の骨（a→b の途中 s、まわりの角度 w、太さ r）か、手のひら（縦 s・横 w・厚み r） */
  interface Cell { a: number; b: number; s: number; w: number; r: number; palm: boolean; hand: number }
  let list: Cell[] = []
  let h = 0.04
  for (let tries = 0; tries < 30; tries++) {
    list = []
    for (let hand = 0; hand < 2; hand++) {
      const o = hand * 21
      FINGERS.forEach((f, fi) => {
        const r0 = THICK[fi] * Z * 0.92
        for (let k = 0; k < 3; k++) {
          const a = o + f[k]
          const b = o + f[k + 1]
          const len = hypot(J[a * 3] - J[b * 3], J[a * 3 + 1] - J[b * 3 + 1], J[a * 3 + 2] - J[b * 3 + 2])
          const r = r0 * (1 - k * 0.09)
          const n = max(2, Math.round(len / h))
          const m = max(6, Math.round((TAU * r) / h))
          for (let i = 0; i < n; i++) for (let q = 0; q < m; q++) list.push({ a, b, s: (i + 0.5) / n, w: ((q + (i % 2) * 0.5) / m) * TAU, r, palm: false, hand })
          if (k === 2) for (let q = 0; q < 4; q++) list.push({ a, b, s: 1.1, w: (q / 4) * TAU, r: r * 0.45, palm: false, hand })
        }
        // 親指の付け根
        if (fi === 0) {
          const n = max(2, Math.round((0.03 * Z) / h))
          for (let i = 0; i < n; i++) for (let q = 0; q < 10; q++) list.push({ a: o, b: o + 1, s: 0.25 + (0.75 * (i + 0.5)) / n, w: (q / 10) * TAU, r: r0 * 1.25, palm: false, hand })
        }
      })
      const nl = Math.round((0.088 * Z) / h)
      const nw = Math.round((0.078 * Z) / h)
      for (let i = 0; i < nl; i++)
        for (let q = 0; q < nw; q++)
          for (const side of [-1, 1]) list.push({ a: o, b: o, s: (i + 0.5) / nl, w: (q + 0.5) / nw, r: side * 0.0125 * Z, palm: true, hand })
      for (let i = 0; i < nl; i++) for (const w of [0, 1]) list.push({ a: o, b: o, s: (i + 0.5) / nl, w, r: 0, palm: true, hand })
    }
    if (list.length <= N) break
    h *= 1.04
  }
  const total = min(N, list.length)
  const rest = new Float32Array(total)
  const r = rng(5)
  for (let i = 0; i < total; i++) rest[i] = J[list[i].a * 3 + 1] + r() * 0.3
  const slot = slots(rest)
  const P = new Float32Array(42 * 3)
  const ax = new Vector3()
  const u1 = new Vector3()
  const u2 = new Vector3()
  const ref = new Vector3()
  const nrm = [new Vector3(), new Vector3()]
  const sideV = [new Vector3(), new Vector3()]
  const at = (i: number, out: Vector3) => out.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])
  const va = new Vector3()
  const vb = new Vector3()
  const vc = new Vector3()
  const vd = new Vector3()
  return {
    zoom: 1,
    yaw: YAW,
    tilt: 0.6,
    update(t, c) {
      const f = (t * d.fps) % d.frames
      const f0 = floor(f)
      const f1 = (f0 + 1) % d.frames
      const fp = (f0 - 1 + d.frames) % d.frames
      const fn = (f1 + 1) % d.frames
      const u = f - f0
      // コマの間は、前後4コマからなめらかに補う
      const k0 = ((-u + 2) * u - 1) * u * 0.5
      const k1 = ((3 * u - 5) * u * u + 2) * 0.5
      const k2 = ((-3 * u + 4) * u + 1) * u * 0.5
      const k3 = (u - 1) * u * u * 0.5
      for (let i = 0; i < 126; i++) P[i] = J[fp * 126 + i] * k0 + J[f0 * 126 + i] * k1 + J[f1 * 126 + i] * k2 + J[fn * 126 + i] * k3
      for (let i = 0; i < 42; i++) {
        const side = i < 21 ? -1 : 1
        P[i * 3] += side * gapX
        P[i * 3 + 2] += side * gapZ
      }
      for (let hnd = 0; hnd < 2; hnd++) {
        const o = hnd * 21
        at(o, va)
        at(o + 5, vb).sub(va)
        at(o + 17, vc).sub(va)
        nrm[hnd].crossVectors(vb, vc).normalize()
        sideV[hnd].copy(vc).sub(vb).normalize()
      }
      let la = -1
      let lb = -1
      for (let k = 0; k < total; k++) {
        const e = list[k]
        const i = slot[k]
        let x: number, y: number, z: number
        if (e.palm) {
          const o = e.hand * 21
          const s = sideV[e.hand]
          const n = nrm[e.hand]
          at(o, va)
          // 手首の幅をとり、指の付け根の列まで張る
          at(o + 5, vb).addScaledVector(s, -0.009 * Z)
          at(o + 17, vc).addScaledVector(s, 0.009 * Z)
          const we = (e.w - 0.5) * 0.05 * Z
          vd.copy(vb).lerp(vc, e.w)
          const bow = sin(Math.PI * e.w) * 0.005 * Z * e.s
          const fat = 1 - 0.25 * abs(e.w - 0.5) * 2
          x = va.x + s.x * we + (vd.x - va.x - s.x * we) * e.s + n.x * (e.r * fat + bow)
          y = va.y + s.y * we + (vd.y - va.y - s.y * we) * e.s + n.y * (e.r * fat + bow)
          z = va.z + s.z * we + (vd.z - va.z - s.z * we) * e.s + n.z * (e.r * fat + bow)
        } else {
          if (e.a !== la || e.b !== lb) {
            la = e.a
            lb = e.b
            at(e.a, va)
            at(e.b, vb)
            ax.copy(vb).sub(va)
            ref.copy(nrm[e.hand])
            u1.crossVectors(ax, ref).normalize()
            u2.crossVectors(ax, u1).normalize()
          }
          const cw = cos(e.w) * e.r
          const sw = sin(e.w) * e.r
          x = va.x + ax.x * e.s + u1.x * cw + u2.x * sw
          y = va.y + ax.y * e.s + u1.y * cw + u2.y * sw
          z = va.z + ax.z * e.s + u1.z * cw + u2.z * sw
        }
        c.pos[i * 3] = x
        c.pos[i * 3 + 1] = y
        c.pos[i * 3 + 2] = z
        c.quat[i * 4] = c.quat[i * 4 + 1] = c.quat[i * 4 + 2] = 0
        c.quat[i * 4 + 3] = 1
        c.size[i] = h * 1.02
        c.acc[i] = e.hand
        c.tone[i] = e.hand ? 0.5 : 0.1
      }
      finish(c, t, h, total, slot)
    },
  }
}

/** 区画の id ごとの作り方。重いので、使う前に1つずつ作る（Mascot.tsx） */
export const makers: Record<string, (data: { plane?: PlaneFile; joints?: JointsFile }) => Form | null> = {
  top: galaxy,
  work: puzzle,
  'goun-fes': goun,
  hakogame: hako,
  waza: d => (d.joints ? hands(d.joints) : null),
  'cliff-aces': d => (d.plane ? plane(d.plane) : null),
  minilink,
  research: battery,
  origin: pad,
  about: buddy,
  contact: mail,
}
