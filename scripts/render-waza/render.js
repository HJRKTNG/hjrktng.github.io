/* 手の表面の3Dデータ（local/waza、公開しない）を向きごとに描き、1コマずつ撮影係（shoot.py）へ渡す。
   サイトには、ここで撮った映像だけを置く。 */
import {
  BufferAttribute, BufferGeometry, DirectionalLight, HemisphereLight, InstancedMesh, LineBasicMaterial, LineSegments,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, Object3D, PerspectiveCamera, Scene, SphereGeometry,
  Vector3, WebGLRenderer,
} from 'three'
import { RECT, SHOT_DIST, TILES, ORBIT } from '../../src/three/handsTiles.ts'

const VERTS = 778
const BONES = [
  0, 1, 1, 2, 2, 3, 3, 4, 0, 5, 5, 6, 6, 7, 7, 8, 5, 9, 9, 10, 10, 11, 11, 12,
  9, 13, 13, 14, 14, 15, 15, 16, 13, 17, 0, 17, 17, 18, 18, 19, 19, 20,
]
const f = await (await fetch('/local/waza/waza-motion.json')).json()
const buf = await (await fetch('/local/waza/waza-motion.bin')).arrayBuffer()
const n = f.points * 3
const K = f.bases

const scene = new Scene()
scene.add(new HemisphereLight(0xffffff, 0x2a2a2a, 1.5))
const key = new DirectionalLight(0xffffff, 2.6)
scene.add(key)

const hands = f.hands.map(h => {
  const right = h.label === 'Right'
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(new Float32Array(VERTS * 3), 3))
  geo.setIndex(new BufferAttribute(new Uint16Array(buf, h.faces, f.faces * 3), 1))
  const mesh = new Mesh(geo, new MeshStandardMaterial({ color: right ? 0xff4a1c : 0xf0f0ee, roughness: 0.58, metalness: 0 }))
  const lines = new BufferGeometry()
  lines.setAttribute('position', new BufferAttribute(new Float32Array(BONES.length * 3), 3))
  const seg = new LineSegments(lines, new LineBasicMaterial({ color: 0x1c1c1c, depthTest: false, transparent: true, opacity: 0.75, toneMapped: false }))
  seg.renderOrder = 5
  const balls = new InstancedMesh(new SphereGeometry(0.0034, 16, 12), new MeshBasicMaterial({ color: 0x1c1c1c, depthTest: false, transparent: true, opacity: 0.85, toneMapped: false }), 21)
  balls.renderOrder = 6
  for (const o of [mesh, seg, balls]) {
    o.frustumCulled = false
    scene.add(o)
  }
  return {
    geo, lines, balls,
    mean: new Float32Array(buf, h.mean, n), center: new Float32Array(buf, h.center, f.frames * 3),
    base: Float32Array.from(new Int16Array(buf, h.base, K * n), (v, i) => v * h.scaleBase[(i / n) | 0]),
    coef: Float32Array.from(new Int16Array(buf, h.coef, f.frames * K), (v, i) => v * h.scaleCoef[i % K]),
  }
})

const dummy = new Object3D()
function pose(i) {
  for (const h of hands) {
    const p = Float32Array.from(h.mean)
    for (let k = 0; k < K; k++) {
      const w = h.coef[i * K + k]
      for (let a = 0, o = k * n; a < n; a++) p[a] += w * h.base[o + a]
    }
    for (let a = 0; a < n; a++) p[a] += h.center[i * 3 + (a % 3)]
    h.geo.attributes.position.array.set(p.subarray(0, VERTS * 3))
    h.geo.attributes.position.needsUpdate = true
    h.geo.computeVertexNormals()
    BONES.forEach((j, q) => h.lines.attributes.position.setXYZ(q, ...p.subarray((VERTS + j) * 3, (VERTS + j) * 3 + 3)))
    h.lines.attributes.position.needsUpdate = true
    for (let j = 0; j < 21; j++) {
      dummy.position.set(...p.subarray((VERTS + j) * 3, (VERTS + j) * 3 + 3))
      dummy.updateMatrix()
      h.balls.setMatrixAt(j, dummy.matrix)
    }
    h.balls.instanceMatrix.needsUpdate = true
  }
}

const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.toneMapping = NeutralToneMapping
renderer.setClearColor(0x000000, 1)
renderer.setPixelRatio(1)
renderer.autoClear = false
document.body.append(renderer.domElement)

/* 原点を通る面で RECT の範囲がちょうど写るように、視錐台をずらして撮る */
const camera = new PerspectiveCamera()
const near = 0.05
function aim(az, el) {
  const ce = Math.cos(el)
  camera.position.set(Math.sin(az) * ce, Math.sin(el), Math.cos(az) * ce).multiplyScalar(SHOT_DIST)
  camera.lookAt(0, 0, 0)
  const s = near / SHOT_DIST
  camera.projectionMatrix.makePerspective(RECT.x0 * s, RECT.x1 * s, RECT.y1 * s, RECT.y0 * s, near, 10)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  key.position.copy(camera.position).add(new Vector3(0.3, 0.8, 0))
}

const count = {}
/** 1コマ送る。通信が切れたら送り直す（番号が同じコマは、撮影係が1回だけ受け取る） */
const send = async name => {
  const blob = await new Promise(r => renderer.domElement.toBlob(r, 'image/png'))
  const body = await blob.arrayBuffer()
  const i = (count[name] = (count[name] ?? -1) + 1)
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(`http://127.0.0.1:5199/${name}/${i}`, { method: 'POST', body })
      if (r.ok) return
    } catch (e) {
      if (k > 5) throw e
    }
    await new Promise(r => setTimeout(r, 300))
  }
}

window.info = { frames: f.frames, tiles: TILES.length }
/** 1方向を大きく撮る */
window.shootOne = async (name, w, h, i, az, el) => {
  renderer.setSize(w, h)
  renderer.setViewport(0, 0, w, h)
  renderer.setScissorTest(false)
  pose(i % f.frames)
  aim(az, el)
  renderer.clear()
  renderer.render(scene, camera)
  await send(name)
}
window.still = async (w, h) => {
  for (let t = 0; t < TILES.length; t++) for (let i = 0; i < f.frames; i++) await window.shootOne(`v${String(t).padStart(2, '0')}`, w, h, i, TILES[t].az, TILES[t].el)
  return 'ok'
}
/** 2周ぶんの時間で1回転する */
window.orbit = async (w, h) => {
  const N = f.frames * ORBIT.loops
  for (let i = 0; i < N; i++) await window.shootOne('orbit', w, h, i, ORBIT.az0 + (Math.PI * 2 * i) / N, ORBIT.el)
  return 'ok'
}
/** 全方向を1枚に並べて撮る。step コマおき */
window.turn = async (cols, w, h, step) => {
  const rows = Math.ceil(TILES.length / cols)
  renderer.setSize(cols * w, rows * h)
  for (let i = 0; i < f.frames; i += step) {
    renderer.setScissorTest(true)
    pose(i)
    renderer.setScissor(0, 0, cols * w, rows * h)
    renderer.clear()
    TILES.forEach((t, q) => {
      const x = (q % cols) * w
      const y = (rows - 1 - ((q / cols) | 0)) * h
      renderer.setViewport(x, y, w, h)
      renderer.setScissor(x, y, w, h)
      aim(t.az, t.el)
      renderer.render(scene, camera)
    })
    await send('turn')
  }
  return 'ok'
}
window.ready = true
