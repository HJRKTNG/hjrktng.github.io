/* ═══════════════════════════════════════════════════════════
   ページを上から下へ流れる立方体。
   冒頭では銀河として回り、スクロールすると下の立方体から順にほどけて右の余白を流れ、
   次の区画の見出しの横で、その作品の形に下から積み上がる。
   位置はすべてスクロール量から決めるので、止めれば途中で止まり、戻せば同じ道を戻る。
   キャンバスは画面に貼りついた1枚で、本文のうしろ（z -1）に描く。
   ═══════════════════════════════════════════════════════════ */
import { useEffect, useRef } from 'react'
import {
  BoxGeometry,
  DynamicDrawUsage,
  Euler,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OrthographicCamera,
  Quaternion,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three'
import { N, clamp01, makeCubes, smooth } from './voxel'
import type { Cubes, Form, View } from './voxel'
import { makers } from './forms'
import type { JointsFile, PlaneFile } from './forms'

const TAU = Math.PI * 2

const VERT = /* glsl */ `
attribute vec3 iPos;
attribute vec4 iQuat;
attribute vec3 iLook; // 1辺(px), 明るさ, 差し色
varying vec3 vN;
varying vec2 vLook;
vec3 turn(vec3 v, vec4 q) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  vN = turn(normal, iQuat);
  vLook = iLook.yz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(iPos + turn(position * iLook.x, iQuat), 1.0);
}`

const FRAG = /* glsl */ `
uniform float uDark; // この高さ（画素、下から）より下は、最後の暗い区画
uniform float uSky;  // この高さより上は、冒頭の暗い画面。黒い立方体を白く反転する
varying vec3 vN;
varying vec2 vLook;
void main() {
  vec3 n = normalize(vN);
  float tone = vLook.x;
  if (gl_FragCoord.y < uDark) tone = max(tone, 0.34);
  if (gl_FragCoord.y > uSky) tone = clamp(1.04 - 1.25 * tone, 0.3, 1.0);
  vec3 base = mix(vec3(0.052, 0.052, 0.056), vec3(0.985, 0.985, 0.97), tone);
  base = mix(base, vec3(1.0, 0.29, 0.11), vLook.y);
  // 左上の手前から当たる光。面ごとに明るさをはっきり分ける
  float d = max(dot(n, normalize(vec3(-0.36, 0.64, 0.68))), 0.0);
  float rim = max(n.y, 0.0) * 0.10 * (1.0 - tone);
  gl_FragColor = vec4(min(base * (0.46 + 0.8 * d) + rim, 1.0), 1.0);
}`

interface Slot {
  id: string
  x: number
  y: number
  r: number
}

export default function Mascot() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
    } catch {
      return
    }
    renderer.setClearColor(0x000000, 0)

    /* ── 立方体 ── */
    const cube = new BoxGeometry(1, 1, 1)
    const geo = new InstancedBufferGeometry()
    geo.index = cube.index
    geo.setAttribute('position', cube.attributes.position)
    geo.setAttribute('normal', cube.attributes.normal)
    geo.instanceCount = N
    const pos = new InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(DynamicDrawUsage)
    const quat = new InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(DynamicDrawUsage)
    const look = new InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(DynamicDrawUsage)
    geo.setAttribute('iPos', pos)
    geo.setAttribute('iQuat', quat)
    geo.setAttribute('iLook', look)
    const mat = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uDark: { value: 0 }, uSky: { value: 1e6 } } })
    const mesh = new Mesh(geo, mat)
    mesh.frustumCulled = false
    const scene = new Scene()
    scene.add(mesh)
    const camera = new OrthographicCamera(0, 1, 0, -1, 1, 6000)
    camera.position.z = 3000

    /* 立方体ごとのくせ。小さい番号ほど先に流れ出し、先に積み上がる */
    const lead = new Float32Array(N)
    const rnd = new Float32Array(N)
    const spin = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      const a = Math.sin(i * 127.1 + 3.3) * 43758.5453
      const b = Math.sin(i * 311.7 + 1.7) * 24634.6345
      rnd[i] = a - Math.floor(a)
      lead[i] = clamp01((i / N) * 0.9 + (b - Math.floor(b)) * 0.1)
      const u = (i * 2.399963) % TAU
      const z = rnd[i] * 2 - 1
      const q = Math.sqrt(1 - z * z)
      spin.set([q * Math.cos(u), z, q * Math.sin(u)], i * 3)
    }

    /* ── 画面の寸法と、置き場の位置（ページの座標） ── */
    let W = 1
    let H = 1
    let DPR = 1
    let CH = 1
    let slots: Slot[] = []
    let darkTop = Infinity
    let skyEnd = -Infinity
    let laneX = 0
    let margin = 20
    const measure = () => {
      const w = document.documentElement.clientWidth
      const h = window.innerHeight
      const ch = Math.round(canvas.getBoundingClientRect().height) || h
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (w !== W || ch !== CH || dpr !== DPR) {
        W = w
        CH = ch
        DPR = dpr
        renderer.setPixelRatio(dpr)
        renderer.setSize(w, ch, false)
        canvas.style.width = `${w}px`
        camera.right = w
        camera.bottom = -ch
        camera.updateProjectionMatrix()
      }
      H = h
      const sy = window.scrollY
      slots = Array.from(document.querySelectorAll<HTMLElement>('[data-mascot]'), el => {
        const r = el.getBoundingClientRect()
        return { id: el.dataset.mascot ?? '', x: r.left + r.width / 2, y: r.top + sy + r.height / 2, r: r.width / 2 }
      }).sort((a, b) => a.y - b.y)
      const dark = document.querySelector<HTMLElement>('.contact')
      darkTop = dark ? dark.getBoundingClientRect().top + sy : Infinity
      const sky = document.querySelector<HTMLElement>('.hero')
      skyEnd = sky ? sky.getBoundingClientRect().bottom + sy : -Infinity
      const wrap = document.querySelector<HTMLElement>('.wrap')
      if (wrap) {
        const right = wrap.getBoundingClientRect().right - parseFloat(getComputedStyle(wrap).paddingRight)
        margin = Math.max(12, W - right)
        laneX = W - margin / 2
      }
      dirty = true
    }

    /* ── 形。読み込みの手があいたときに1つずつ作る ── */
    const forms: Record<string, Form | null> = {}
    const data: { plane?: PlaneFile; joints?: JointsFile } = {}
    const get = (id: string) => {
      if (!forms[id]) forms[id] = makers[id]?.(data) ?? null
      return forms[id]
    }
    let alive = true
    const idle = (f: () => void) => {
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(f, { timeout: 1500 })
      else setTimeout(f, 60)
    }
    const warm = () => {
      if (!alive) return
      const id = Object.keys(makers).find(k => !forms[k] && (k !== 'waza' || data.joints) && (k !== 'cliff-aces' || data.plane))
      if (!id) return
      get(id)
      dirty = true
      idle(warm)
    }
    const load = <T,>(url: string, put: (d: T) => void) =>
      fetch(url)
        .then(r => r.json() as Promise<T>)
        .then(put)
        .catch(() => {})
    Promise.all([
      load<PlaneFile>('/models/plane-voxels.json', d => (data.plane = d)),
      load<JointsFile>('/models/waza-joints.json', d => (data.joints = d)),
    ]).then(() => idle(warm))

    /* ── 1つの形を、置き場の上の画素の座標に直す ── */
    const A = makeCubes()
    const B = makeCubes()
    const E = new Euler()
    const Q = new Quaternion()
    const view: View = { left: 0, top: 0, right: 0, bottom: 0 }
    let t = 2.4
    const place = (s: Slot, c: Cubes, sy: number) => {
      const f = get(s.id)
      if (!f) {
        c.size.fill(0)
        return
      }
      const k = s.r * f.zoom
      const cx = s.x
      const cy = s.y - sy
      const wide = 1.17 // 奥に置いた星が、遠近で内へ寄る分
      view.left = (-cx / k) * wide
      view.right = ((W - cx) / k) * wide
      view.top = (s.y / k) * wide
      view.bottom = (-(H - s.y) / k) * wide
      f.update(t, c, view)
      Q.setFromEuler(E.set(f.tilt, f.yaw + (s.id === 'top' || reduce ? 0 : Math.sin(t * 0.45) * 0.26), 0, 'XYZ'))
      const { x: qx, y: qy, z: qz, w: qw } = Q
      for (let i = 0; i < N; i++) {
        const j = i * 3
        const m = i * 4
        const px = c.pos[j]
        const py = c.pos[j + 1]
        const pz = c.pos[j + 2]
        const tx = 2 * (qy * pz - qz * py)
        const ty = 2 * (qz * px - qx * pz)
        const tz = 2 * (qx * py - qy * px)
        const x = px + qw * tx + qy * tz - qz * ty
        const y = py + qw * ty + qz * tx - qx * tz
        const z = pz + qw * tz + qx * ty - qy * tx
        const near = 1 + z * 0.16
        c.pos[j] = cx + x * k * near
        c.pos[j + 1] = -cy + y * k * near
        c.pos[j + 2] = z * k
        c.size[i] *= k * near
        const bx = c.quat[m]
        const by = c.quat[m + 1]
        const bz = c.quat[m + 2]
        const bw = c.quat[m + 3]
        c.quat[m] = qw * bx + qx * bw + qy * bz - qz * by
        c.quat[m + 1] = qw * by - qx * bz + qy * bw + qz * bx
        c.quat[m + 2] = qw * bz + qx * by - qy * bx + qz * bw
        c.quat[m + 3] = qw * bw - qx * bx - qy * by - qz * bz
      }
    }

    /* ── 流れの区間：置き場 k を離れ始めるスクロール量と、k+1 に積み上がり終えるスクロール量 ── */
    const span = (k: number): [number, number] => {
      const a = slots[k]
      const b = slots[k + 1]
      const end = Math.max(1, document.documentElement.scrollHeight - H - 4)
      // 形が上のバーに触れるころに、ほどけ始める（見出しへ飛んできた直後は、形が残っている）
      let s0 = a.y - (k === 0 ? H * 0.36 : Math.min(H * 0.26, 64 + a.r))
      let s1 = Math.min(end, b.y - H * 0.66)
      const least = H * 0.3
      if (s1 - s0 < least) {
        const mid = (s0 + s1) / 2
        s0 = mid - least / 2
        s1 = Math.min(end, mid + least / 2)
      }
      return [Math.max(8, s0), Math.max(16, s1)]
    }

    let dirty = true
    let soft = window.scrollY
    let wasK = -1
    let cleared = false
    const write = (i: number, x: number, y: number, z: number, s: number, tone: number, acc: number) => {
      pos.array[i * 3] = x
      pos.array[i * 3 + 1] = y
      pos.array[i * 3 + 2] = z
      look.array[i * 3] = s
      look.array[i * 3 + 1] = tone
      look.array[i * 3 + 2] = acc
    }
    const show = (sy: number) => {
      mat.uniforms.uDark.value = (CH - (darkTop - sy)) * DPR
      mat.uniforms.uSky.value = (CH - (skyEnd - sy)) * DPR
      pos.needsUpdate = true
      quat.needsUpdate = true
      look.needsUpdate = true
      renderer.render(scene, camera)
      cleared = false
    }
    const hide = () => {
      if (!cleared) renderer.clear()
      cleared = true
    }

    const draw = (sy: number) => {
      // いま居る区間をさがす
      let k = 0
      let from = 0
      let to = 1
      for (; k < slots.length - 1; k++) {
        ;[from, to] = span(k)
        if (soft < to) break
      }
      const moving = k < slots.length - 1 && soft > from

      if (!moving || reduce) {
        const at = reduce && k < slots.length - 1 && soft > (from + to) / 2 ? k + 1 : k
        const s = slots[at]
        const y = s.y - sy
        const reach = s.id === 'top' ? Math.max(H, s.r) : s.r * 1.7
        if (y + reach < 0 || y - reach > CH) return hide()
        place(s, A, sy)
        wasK = -1
        pos.array.set(A.pos)
        quat.array.set(A.quat)
        for (let i = 0; i < N; i++) {
          look.array[i * 3] = A.size[i]
          look.array[i * 3 + 1] = A.tone[i]
          look.array[i * 3 + 2] = A.acc[i]
        }
        return show(sy)
      }

      const L = to - from
      const T = Math.min(0.36 * H, L * 0.5) // 1つの立方体が離れる（着く）のにかかるスクロール量
      const D = Math.min(0.34 * H, L * 0.5) // 先頭と最後尾の差
      const outDone = soft > from + D + T
      const inNot = soft < to - D - T
      if (!outDone || wasK !== k) place(slots[k], A, sy)
      if (!inNot || wasK !== k) place(slots[k + 1], B, sy)
      wasK = k

      const keep = 0.12 + 0.2 * clamp01((margin - 16) / 84) // 余白が狭いときは、流れる数を減らす
      const R = Math.min(34, margin * 0.3)
      const thin = Math.min(1, 0.5 + margin / 160)
      const turn = soft * 0.0042 + t * 0.22
      const hue = smooth(0.25, 0.75, (soft - from) / L)
      for (let i = 0; i < N; i++) {
        const j = i * 3
        const m = i * 4
        const a = lead[i]
        const r = rnd[i]
        const uo = clamp01((soft - from - a * D) / T)
        const ui = clamp01((soft - (to - D - T) - a * D) / T)
        // 余白の流れ：星くずの帯が、ゆるくねじれながら下る。先頭ほど下にいる。
        // 中央ほど濃く、端ほどまばらにし、読む間は目立たないよう小さな粒にする
        const far = r * r * (3 - 2 * r)
        const w = a * TAU * 1.5 + spin[j] * 2.6 - turn
        const rad = R * (0.18 + 1.05 * far)
        const lx = laneX + Math.cos(w) * rad + spin[j + 2] * R * 0.3
        const ly = -(H * (0.96 - 0.9 * a) + Math.sin(t * 0.6 + r * 30) * 7 + spin[j + 1] * 16)
        const lz = Math.sin(w) * rad
        const lane = r < keep ? (1.6 + 4.6 * (1 - r / keep) * (1 - r / keep)) * thin * Math.sin(Math.PI * clamp01(0.06 + a * 0.88)) : 0

        // 先に横の余白へ出てから下り（本文の上を通らないように）、着くときは下りてから横へ入る
        const ox = smooth(0, 0.46, uo)
        const oy = smooth(0.2, 1, uo)
        const ix = smooth(0.3, 1, ui)
        const iy = 1 - (1 - ui) * (1 - ui)
        let x = A.pos[j] + (lx - A.pos[j]) * ox
        let y = A.pos[j + 1] + (ly - A.pos[j + 1]) * oy
        let z = A.pos[j + 2] + (lz - A.pos[j + 2]) * oy
        x += (B.pos[j] - x) * ix
        y += (B.pos[j + 1] - y) * iy
        z += (B.pos[j + 2] - z) * iy
        // ほどけるとき・積むときに、少しふくらんで渦を巻く
        const puff = Math.sin(Math.PI * uo) * (1 - ui) + Math.sin(Math.PI * ui)
        const swirl = w + (uo + ui) * 3
        x += Math.cos(swirl) * puff * 18 * (0.4 + r)
        y += Math.sin(swirl) * puff * 14 * (0.4 + r)
        const s0 = A.size[i] + (lane - A.size[i]) * oy
        write(
          i,
          x,
          y,
          z,
          s0 + (B.size[i] - s0) * iy,
          A.tone[i] + (B.tone[i] - A.tone[i]) * hue,
          A.acc[i] + (B.acc[i] - A.acc[i]) * hue,
        )
        // 向き：流れている間はゆっくり転がる
        const ang = (turn * 1.6 + r * TAU) * 0.5
        const sn = Math.sin(ang)
        const l0 = spin[j] * sn
        const l1 = spin[j + 1] * sn
        const l2 = spin[j + 2] * sn
        const l3 = Math.cos(ang)
        let q0 = A.quat[m]
        let q1 = A.quat[m + 1]
        let q2 = A.quat[m + 2]
        let q3 = A.quat[m + 3]
        const g = q0 * l0 + q1 * l1 + q2 * l2 + q3 * l3 < 0 ? -1 : 1
        q0 += (l0 * g - q0) * oy
        q1 += (l1 * g - q1) * oy
        q2 += (l2 * g - q2) * oy
        q3 += (l3 * g - q3) * oy
        const h = q0 * B.quat[m] + q1 * B.quat[m + 1] + q2 * B.quat[m + 2] + q3 * B.quat[m + 3] < 0 ? -1 : 1
        q0 += (B.quat[m] * h - q0) * iy
        q1 += (B.quat[m + 1] * h - q1) * iy
        q2 += (B.quat[m + 2] * h - q2) * iy
        q3 += (B.quat[m + 3] * h - q3) * iy
        const n = 1 / (Math.hypot(q0, q1, q2, q3) || 1)
        quat.array[m] = q0 * n
        quat.array[m + 1] = q1 * n
        quat.array[m + 2] = q2 * n
        quat.array[m + 3] = q3 * n
      }
      show(sy)
    }

    let raf = 0
    let last = performance.now()
    let lastY = -1
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!slots.length) return
      const sy = window.scrollY
      if (reduce) {
        soft = sy
        if (!dirty && sy === lastY) return
      } else {
        t += dt
        // ホイールの段々をならす。大きく飛んだときは、着く直前の流れだけを見せる
        soft = Math.min(sy + H * 0.9, Math.max(sy - H * 0.9, soft))
        soft += (sy - soft) * (1 - Math.exp(-dt * 9))
        if (Math.abs(sy - soft) < 0.2) soft = sy
      }
      lastY = sy
      dirty = false
      draw(sy)
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(document.body)
    window.addEventListener('resize', measure)
    document.fonts?.ready.then(() => alive && measure())
    raf = requestAnimationFrame(loop)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('resize', measure)
      cube.dispose()
      geo.dispose()
      mat.dispose()
      renderer.dispose()
    }
  }, [])

  return <canvas ref={ref} className="mascot" aria-hidden="true" />
}
