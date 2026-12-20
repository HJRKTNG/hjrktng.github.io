/* WAZA Annotator の両手の動きを流す。手は、3Dを向きごとに撮った映像（scripts/render-waza）で、
   床の格子と視点の動きだけをその場で描く。手の表面の3Dデータは使用許諾があるので、サイトには置かない。
   見る向きは、引いて回すか、上のボタンで選ぶ。
   - 自動で回る間：orbit.mp4
   - 引いている間：turn.mp4（30方向を並べた映像）から、いちばん近い向きを切り出す
   - 向きが決まったあと：その向きの映像 v00〜v29.mp4 に替えて、細部まで見せる */
import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import {
  BufferGeometry,
  Color,
  CustomBlending,
  Float32BufferAttribute,
  GridHelper,
  LinearFilter,
  Material,
  Matrix4,
  Mesh,
  NoColorSpace,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Texture,
  Vector3,
  Vector4,
  VideoTexture,
  WebGLRenderer,
} from 'three'
import { COLS, ORBIT, RECT, TILE_OF, TILES } from './handsTiles'
import type { Tile } from './handsTiles'

export type ViewName = 'auto' | 'A' | 'B' | 'top'

const DIR = '/media/waza/'
/** 1周の長さ（秒）。横に並べた2台の映像と同じ */
const LEN = 320 / 30
const FLOOR = -0.1243
const AROUND = TILE_OF.A
const TURN = Math.PI * 2

const toward = (t: Tile, out: Vector3) => out.set(Math.sin(t.az) * Math.cos(t.el), Math.sin(t.el), Math.cos(t.az) * Math.cos(t.el))
const nearAngle = (a: number, ref: number) => a + TURN * Math.round((ref - a) / TURN)
const around = (az: number) => (((Math.round((az / TURN) * AROUND) % AROUND) + AROUND) % AROUND)

/** 2台の映像と時刻をそろえて流す映像 */
class Clip {
  readonly el: HTMLVideoElement
  readonly tex: VideoTexture
  constructor(host: HTMLElement, name: string) {
    const v = document.createElement('video')
    v.muted = true
    v.loop = true
    v.playsInline = true
    v.preload = 'auto'
    v.setAttribute('aria-hidden', 'true')
    v.tabIndex = -1
    Object.assign(v.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', opacity: '0', pointerEvents: 'none' })
    v.src = `${DIR}${name}.mp4`
    host.prepend(v)
    this.el = v
    const t = new VideoTexture(v)
    t.colorSpace = NoColorSpace
    t.minFilter = t.magFilter = LinearFilter
    t.generateMipmaps = false
    this.tex = t
  }
  get ready() {
    return this.el.readyState >= 2 && !this.el.seeking
  }
  /** clock（1周の中の時刻）に合わせる。映せる状態なら true */
  follow(clock: number, run: boolean) {
    const v = this.el
    if (v.readyState < 2) return false
    if (run && v.paused) v.play().catch(() => {})
    if (!run && !v.paused) v.pause()
    let gap = clock - (v.currentTime % LEN)
    gap -= LEN * Math.round(gap / LEN)
    if (v.seeking) return false
    if (Math.abs(gap) > (run ? 0.25 : 0.04)) {
      v.currentTime = (v.currentTime + gap + v.duration) % v.duration
      return false
    }
    v.playbackRate = run && Math.abs(gap) > 0.04 ? 1 + Math.max(-0.3, Math.min(0.3, gap * 1.5)) : 1
    return true
  }
  rest() {
    if (!this.el.paused) this.el.pause()
  }
  dispose() {
    this.el.pause()
    this.el.removeAttribute('src')
    this.el.load()
    this.el.remove()
    this.tex.dispose()
  }
}

interface Props {
  background: string
  /** 同じ時刻で流す映像 */
  video: RefObject<HTMLVideoElement | null>
  /** ボタンで選んだ向き。n は、同じ向きをもう一度押したことを伝える通し番号 */
  view: { name: ViewName; n: number }
  /** 引いて回したとき */
  onTurn: () => void
}

export default function HandsView({ background, video, view, onTurn }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const want = useRef(view)
  const turned = useRef(onTurn)
  useEffect(() => {
    want.current = view
    turned.current = onTurn
  }, [view, onTurn])

  useEffect(() => {
    const el = host.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
    } catch {
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(new Color(background), 1)
    el.appendChild(renderer.domElement)
    Object.assign(renderer.domElement.style, { position: 'relative', display: 'block', width: '100%', height: '100%' })

    const scene = new Scene()
    const camera = new PerspectiveCamera(30, 1, 0.01, 20)
    const grid = new GridHelper(1.6, 32, 0x3a3a3a, 0x1f1f1f)
    grid.position.y = FLOOR
    scene.add(grid)

    // 手の映像を貼る板。撮った向きに正対させる。黒い所は透かす
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute([RECT.x0, RECT.y0, 0, RECT.x1, RECT.y0, 0, RECT.x1, RECT.y1, 0, RECT.x0, RECT.y1, 0], 3))
    geo.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
    geo.setIndex([0, 1, 2, 0, 2, 3])
    const uniforms = { map: { value: null as Texture | null }, cut: { value: new Vector4(0, 0, 1, 1) }, shade: { value: 0 } }
    const mat = new ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D map; uniform vec4 cut; uniform float shade; varying vec2 vUv;
        void main() {
          vec3 c = texture2D(map, cut.xy + vUv * cut.zw).rgb;
          float a = smoothstep(0.03, 0.12, max(c.r, max(c.g, c.b)));
          gl_FragColor = vec4(c, a) * shade;
        }`,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      premultipliedAlpha: true,
    })
    const board = new Mesh(geo, mat)
    board.frustumCulled = false
    board.renderOrder = 2
    board.matrixAutoUpdate = false
    scene.add(board)
    const ax = new Vector3()
    const ay = new Vector3()
    const az = new Vector3()
    const up = new Vector3(0, 1, 0)
    const basis = new Matrix4()
    const put = (t: Tile) => {
      toward(t, az)
      ax.crossVectors(up, az).normalize()
      ay.crossVectors(az, ax)
      board.matrix.copy(basis.makeBasis(ax, ay, az))
      board.matrixWorldNeedsUpdate = true
    }

    const orbit = new Clip(el, 'orbit')
    let turn: Clip | null = null
    let still: { i: number; clip: Clip } | null = null
    const rows = Math.ceil(TILES.length / COLS)

    /* 見る向き。az: 左右の角度、el: 上下の角度 */
    const cur: Tile = { az: ORBIT.az0, el: ORBIT.el }
    const to: Tile = { az: ORBIT.az0, el: ORBIT.el }
    let auto = !reduce
    /** 向きが決まっているときの番号。引いている間は -1 */
    let goal = around(ORBIT.az0)
    let seen = want.current.n
    if (reduce) to.az = cur.az = TILES[goal].az
    const applyView = () => {
      const { name } = want.current
      auto = name === 'auto' && !reduce
      if (name === 'auto') {
        if (reduce) goal = around(cur.az)
        else {
          // 2周ぶんのうち、いまの向きに近いほうから回し始める
          const t = orbit.el.currentTime % LEN
          const off = (k: number) => {
            const a = ORBIT.az0 + (TURN * (t + k * LEN)) / (LEN * ORBIT.loops)
            return Math.abs(nearAngle(a, cur.az) - cur.az)
          }
          if (orbit.el.readyState >= 1) orbit.el.currentTime = t + (off(0) <= off(1) ? 0 : LEN)
        }
      } else goal = TILE_OF[name]
      if (!auto) {
        to.az = nearAngle(TILES[goal].az, cur.az)
        to.el = TILES[goal].el
      }
    }

    // 横に引くと左右に回る。縦は画面のスクロールに使う
    let down: { x: number; az: number } | null = null
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, az: cur.az }
      el.setPointerCapture(e.pointerId)
    }
    const onMove = (e: PointerEvent) => {
      if (!down) return
      const dx = e.clientX - down.x
      if (Math.abs(dx) < 4 && goal >= 0) return
      if (auto || want.current.name !== 'auto') turned.current()
      auto = false
      goal = -1
      el.style.cursor = 'grabbing'
      to.az = down.az - (dx / el.clientWidth) * Math.PI * 1.6
      to.el = ORBIT.el
    }
    const onUp = () => {
      if (down && goal < 0) {
        goal = around(to.az)
        to.az = nearAngle(TILES[goal].az, to.az)
      }
      down = null
      el.style.cursor = ''
    }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)

    let aspect = 1
    const resize = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      aspect = w / h
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    resize()

    let visible = true
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
    })
    io.observe(el)

    const eye = new Vector3()
    const dir = new Vector3()
    const shot: Tile = { az: 0, el: 0 }
    /** いまの視点から、いちばん近い向きの番号 */
    const closest = () => {
      let best = 0
      let top = -2
      TILES.forEach((t, i) => {
        const d = toward(t, dir).dot(eye)
        if (d > top) {
          top = d
          best = i
        }
      })
      return best
    }

    let raf = 0
    let last = performance.now()
    let clock = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!visible) {
        orbit.rest()
        turn?.rest()
        still?.clip.rest()
        return
      }
      if (seen !== want.current.n) {
        seen = want.current.n
        applyView()
      }
      // 時刻は2台の映像に合わせる。コマの切り替わりの間は、自分で進めてなめらかにする
      const v = video.current
      let run = !reduce
      if (v && v.readyState >= 2) {
        run = !v.paused
        if (run) clock += dt
        let gap = v.currentTime - clock
        gap -= LEN * Math.round(gap / LEN)
        clock += Math.abs(gap) > 0.12 || !run ? gap : gap * 0.1
      } else if (run) clock += dt
      clock = (clock + LEN) % LEN

      // 回して見るための映像は、見え始めてから読む
      if (!turn && (reduce || orbit.ready)) turn = new Clip(el, 'turn')
      if (!auto && goal >= 0 && still?.i !== goal) {
        still?.clip.dispose()
        still = { i: goal, clip: new Clip(el, `v${String(goal).padStart(2, '0')}`) }
      }

      let onOrbit = false
      if (auto) {
        onOrbit = orbit.follow(clock, run)
        const rate = TURN / (LEN * ORBIT.loops)
        to.az = nearAngle(ORBIT.az0 + orbit.el.currentTime * rate, cur.az)
        to.el = ORBIT.el
        if (run && onOrbit) cur.az += dt * rate
      } else orbit.rest()
      const k = Math.min(1, dt * 7)
      cur.az += (to.az - cur.az) * k
      cur.el += (to.el - cur.el) * k
      toward(cur, eye)

      // 映す映像を選ぶ
      const settled = !auto && goal >= 0 && toward(TILES[goal], dir).dot(eye) > 0.9998
      const onStill = !!still && !auto && still.i === goal && still.clip.follow(clock, run) && still.clip.ready
      const turning = !auto && !(settled && onStill)
      const onTurn = !!turn && turning && turn.follow(clock, run)
      if (!turning) turn?.rest()
      let shown = true
      if (settled && onStill && still) {
        uniforms.map.value = still.clip.tex
        uniforms.cut.value.set(0, 0, 1, 1)
        Object.assign(shot, TILES[goal])
      } else if (onTurn && turn) {
        const i = closest()
        uniforms.map.value = turn.tex
        // 隣の向きが縁ににじまないように、半画素ぶん内側を切り出す
        uniforms.cut.value.set((i % COLS) / COLS + 0.00013, 1 - (Math.floor(i / COLS) + 1) / rows + 0.00025, 1 / COLS - 0.00026, 1 / rows - 0.0005)
        Object.assign(shot, TILES[i])
      } else if (auto && onOrbit) {
        uniforms.map.value = orbit.tex
        uniforms.cut.value.set(0, 0, 1, 1)
        shot.az = to.az
        shot.el = ORBIT.el
      } else if (onStill && still) {
        uniforms.map.value = still.clip.tex
        uniforms.cut.value.set(0, 0, 1, 1)
        Object.assign(shot, TILES[goal])
      } else shown = !!uniforms.map.value
      put(shot)
      // 撮った向きから離れるほど薄くし、別の向きへ移る間をつなぐ
      const away = Math.acos(Math.min(1, toward(shot, dir).dot(eye)))
      const x = Math.max(0, Math.min(1, (away - 0.16) / 0.44))
      const aim = shown ? 1 - x * x * (3 - 2 * x) : 0
      uniforms.shade.value += (aim - uniforms.shade.value) * Math.min(1, dt * 14)

      const dist = 0.66 / Math.min(Math.max(aspect, 0.9), 1.4) + 0.14
      camera.position.copy(eye).multiplyScalar(dist)
      camera.lookAt(0, 0, 0)
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      orbit.dispose()
      turn?.dispose()
      still?.clip.dispose()
      geo.dispose()
      mat.dispose()
      grid.geometry.dispose()
      ;(grid.material as Material).dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }, [background, video])

  return <div ref={host} className="absolute inset-0" />
}
