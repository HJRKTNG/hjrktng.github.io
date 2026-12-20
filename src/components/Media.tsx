/* 作品の見せ方：iPhoneを並べた実際の画面、遊んでいる映像、PCとスマホの画面、
   WAZAの手の映像と動く3D（自分で作った出力をそのまま読み込む）、研究の模式図、拡大表示 */
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useLang } from '../i18n'
import type { L } from '../i18n'
import type { CaseStudy, Clip, Film as FilmData, Shot } from '../data/site'
import { ui } from '../data/site'
import { ChargeDiagram } from './Figure'
import type { ViewName } from '../three/HandsView'

const HandsView = lazy(() => import('../three/HandsView'))

/** 要素が画面の近く（上下 margin 以内）にあるか */
function useNear<T extends Element>(margin: string) {
  const ref = useRef<T>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [margin])
  return [ref, near] as const
}

/** 画面に見えている間だけ、音なしでくり返し流す映像。box が見えている割合が threshold を超えたら流す */
function useLoop(threshold: number) {
  const ref = useRef<HTMLVideoElement>(null)
  const [box, near] = useNear<HTMLDivElement>('900px 0px')
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const v = ref.current
    const el = box.current
    if (!v || !el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !paused) v.play().catch(() => {})
        else v.pause()
      },
      { threshold },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [paused, near, box, threshold])
  const toggle = () => {
    const v = ref.current
    if (paused) v?.play().catch(() => {})
    else v?.pause()
    setPaused(!paused)
  }
  return { ref, box, near, paused, toggle }
}

function Lightbox({ shot, onClose }: { shot: Shot; onClose: () => void }) {
  const { t } = useLang()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      className={`lightbox ${shot.shape}`}
      onClose={onClose}
      onClick={e => {
        if (e.target === ref.current) ref.current?.close()
      }}
    >
      <figure>
        <img src={shot.src} alt={t(shot.alt)} />
        <figcaption>
          <span>{t(shot.alt)}</span>
          <button type="button" className="btn" onClick={() => ref.current?.close()}>
            {t(ui.case.close)}
          </button>
        </figcaption>
      </figure>
    </dialog>
  )
}

function PlayIcon({ paused }: { paused: boolean }) {
  return (
    <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden>
      {paused ? <path d="M3 1.4v9.2L10.6 6z" fill="currentColor" /> : <path d="M2.4 1.5h2.4v9H2.4zM7.2 1.5h2.4v9H7.2z" fill="currentColor" />}
    </svg>
  )
}

function PhoneCap({ title, note }: { title: L; note?: L }) {
  const { t } = useLang()
  return (
    <span className="phone-cap">
      <b>{t(title)}</b>
      {note && <span>{t(note)}</span>}
    </span>
  )
}

/** iPhoneの形の枠に、スクロールする映像を入れる（公式サイト） */
function PhoneClip({ clip }: { clip: Clip }) {
  const { t } = useLang()
  const { ref, box, near, paused, toggle } = useLoop(0.3)
  return (
    <div className="phone clip">
      <span className="phone-body" ref={box}>
        <span className="phone-screen">
          <video ref={ref} src={near ? clip.src : undefined} poster={clip.poster} muted loop playsInline preload="none" aria-label={t(clip.alt)} />
          <button type="button" className="vbtn sm" aria-label={t(paused ? ui.case.play : ui.case.pause)} onClick={toggle}>
            <PlayIcon paused={paused} />
          </button>
        </span>
      </span>
      {clip.title && <PhoneCap title={clip.title} note={clip.note} />}
    </div>
  )
}

/** iPhoneの形の枠に、実際の画面を1枚入れる（押すと拡大） */
function Phone({ shot, onOpen, label = true }: { shot: Shot; onOpen: (s: Shot) => void; label?: boolean }) {
  const { t } = useLang()
  return (
    <button type="button" className="phone" aria-label={`${t(shot.alt)}（${t(ui.case.open)}）`} onClick={() => onOpen(shot)}>
      <span className="phone-body">
        <span className="phone-screen">
          <img src={shot.src} alt="" loading="lazy" decoding="async" />
          <span className="phone-island" aria-hidden />
        </span>
      </span>
      {label && <PhoneCap title={shot.title ?? shot.alt} note={shot.note} />}
    </button>
  )
}

function Phones({ lp, shots, inset, onOpen }: { lp?: Clip; shots: Shot[]; inset?: Shot; onOpen: (s: Shot) => void }) {
  const { t } = useLang()
  return (
    <div className="phones">
      <ul className="phone-row">
        {lp && (
          <li>
            <PhoneClip clip={lp} />
          </li>
        )}
        {shots.map(s => (
          <li key={s.src}>
            <Phone shot={s} onOpen={onOpen} />
          </li>
        ))}
      </ul>
      {inset && (
        <button type="button" className="inset" aria-label={`${t(inset.alt)}（${t(ui.case.open)}）`} onClick={() => onOpen(inset)}>
          <span className="browser">
            <span className="browser-bar" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <img src={inset.src} alt="" loading="lazy" decoding="async" />
          </span>
          <span className="inset-cap">{t(ui.case.admin)}</span>
        </button>
      )}
    </div>
  )
}

/** 遊んでいる映像。画面に見えている間だけ、音なしでくり返し流す */
function Video({ clip }: { clip: Clip }) {
  const { t } = useLang()
  const { ref, box, near, paused, toggle } = useLoop(0.35)
  return (
    <div ref={box} className="tablet">
      <div className="tablet-screen">
        <video ref={ref} src={near ? clip.src : undefined} poster={clip.poster} muted loop playsInline preload="none" aria-label={t(clip.alt)} />
        <button type="button" className="vbtn" aria-label={t(paused ? ui.case.play : ui.case.pause)} onClick={toggle}>
          <PlayIcon paused={paused} />
        </button>
      </div>
    </div>
  )
}

function Stills({ shots, onOpen, title }: { shots: Shot[]; onOpen: (s: Shot) => void; title: string }) {
  const { t } = useLang()
  return (
    <div className="shots">
      <p className="t-label">{title}</p>
      <ul className={`shot-row n${shots.length}`}>
        {shots.map(s => (
          <li key={s.src}>
            <button type="button" className={`shot ${s.shape}`} aria-label={`${t(s.alt)}（${t(ui.case.open)}）`} onClick={() => onOpen(s)}>
              <img src={s.src} alt="" loading="lazy" decoding="async" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** PCの画面とスマホの画面を、平面の枠で重ねて見せる */
function Devices({ desk, phone, onOpen }: { desk: Shot; phone: Shot; onOpen: (s: Shot) => void }) {
  const { t } = useLang()
  return (
    <div className="devices">
      <button type="button" className="laptop" aria-label={`${t(desk.alt)}（${t(ui.case.open)}）`} onClick={() => onOpen(desk)}>
        <span className="laptop-lid">
          <span className="laptop-screen">
            <img src={desk.src} alt="" loading="lazy" decoding="async" />
          </span>
        </span>
        <span className="laptop-base" aria-hidden />
      </button>
      <div className="devices-phone">
        <Phone shot={phone} onOpen={onOpen} label={false} />
      </div>
    </div>
  )
}

/** WAZAの動き：2台で撮った映像と、そこから復元した両手の3Dを、同じ時刻でくり返し流す。
    映像は2台ぶんを左右に並べた1本で、左半分はそのまま、右半分は同じコマを canvas に写す。
    3Dは引いて回すか、ボタンで見る向きを選ぶ。区画が画面の近くに来たときだけ作る */
function Motion({ clip, app, onOpen }: { clip: Clip; app?: Shot; onOpen: (s: Shot) => void }) {
  const { t } = useLang()
  const { ref: video, box, near, paused, toggle } = useLoop(0.1)
  const right = useRef<HTMLCanvasElement>(null)
  const [view, setView] = useState<{ name: ViewName | 'free'; n: number }>({ name: 'auto', n: 0 })

  useEffect(() => {
    const v = video.current
    const g = right.current?.getContext('2d')
    if (!v || !g || !near) return
    let raf = 0
    let last = -1
    const draw = () => {
      raf = requestAnimationFrame(draw)
      if (v.readyState < 2 || v.currentTime === last) return
      last = v.currentTime
      g.drawImage(v, v.videoWidth / 2, 0, v.videoWidth / 2, v.videoHeight, 0, 0, g.canvas.width, g.canvas.height)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [near, video])

  const names: ViewName[] = ['auto', 'A', 'B', 'top']
  return (
    <>
      <div ref={box} className="motion">
        <div className="cams">
          <div className="cam">
            <video ref={video} src={near ? clip.src : undefined} poster={clip.poster} muted loop playsInline preload="auto" aria-label={t(clip.alt)} />
            <span className="cam-tag">{t(ui.motion.camA)}</span>
          </div>
          <div className="cam b">
            <canvas ref={right} width={640} height={480} style={{ backgroundImage: `url(${clip.poster})` }} aria-hidden />
            <span className="cam-tag">{t(ui.motion.camB)}</span>
          </div>
        </div>
        <div className="stage3d">
          {near && (
            <Suspense fallback={null}>
              <HandsView
                background="#0b0b0b"
                video={video}
                view={{ name: view.name === 'free' ? 'auto' : view.name, n: view.n }}
                onTurn={() => setView(v => ({ name: 'free', n: v.n }))}
              />
            </Suspense>
          )}
          <span className="cam-tag">{t(ui.motion.made)}</span>
          <span className="stage-hint">{t(ui.case.drag)}</span>
          <div className="motion-bar">
            <button type="button" className="vbtn still" aria-label={t(paused ? ui.case.play : ui.case.pause)} onClick={toggle}>
              <PlayIcon paused={paused} />
            </button>
            <div className="views" role="group" aria-label={t(ui.motion.views)}>
              {names.map(n => (
                <button key={n} type="button" aria-pressed={view.name === n} onClick={() => setView(v => ({ name: n, n: v.n + 1 }))}>
                  {t(ui.motion[n])}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      {app && (
        <button type="button" className="app-shot" aria-label={`${t(app.alt)}（${t(ui.case.open)}）`} onClick={() => onOpen(app)}>
          <img src={app.src} alt="" loading="lazy" decoding="async" />
          <span>{t(ui.case.app)}</span>
        </button>
      )}
    </>
  )
}

/** 音つきの映像。押すまで読み込まず、再生の操作はブラウザのものを使う */
export function Film({ film }: { film: FilmData }) {
  const { t } = useLang()
  return (
    <figure id={film.id} className="film">
      <p className="film-title">{t(film.title)}</p>
      <video src={film.src} poster={film.poster} controls playsInline preload="none" width={1920} height={1080} aria-label={t(film.alt)} />
      <figcaption className="media-cap">
        {t(film.caption)}{' '}
        <a href={film.src} target="_blank" rel="noopener noreferrer" className="link">
          {t(ui.case.film)}
        </a>
      </figcaption>
    </figure>
  )
}

export function Media({ c }: { c: CaseStudy }) {
  const { t } = useLang()
  const m = c.media
  const [open, setOpen] = useState<Shot | null>(null)

  if (m.kind === 'none') return null

  let body: ReactNode = null
  if (m.kind === 'diagram')
    body = (
      <div className="diagram">
        <ChargeDiagram />
      </div>
    )
  else if (m.kind === 'phones') body = <Phones lp={m.lp} shots={m.shots} inset={m.inset} onOpen={setOpen} />
  else if (m.kind === 'video' && m.video)
    body = (
      <div className="play">
        <Video clip={m.video} />
        {m.shots.length > 0 && <Stills shots={m.shots} onOpen={setOpen} title={t(ui.case.shots)} />}
      </div>
    )
  else if (m.kind === 'devices') body = <Devices desk={m.shots[0]} phone={m.shots[1]} onOpen={setOpen} />
  else if (m.kind === 'hands' && m.video)
    body = <Motion clip={m.video} app={m.shots[0]} onOpen={setOpen} />

  return (
    <figure className={`media k-${m.kind}`}>
      {body}
      {m.caption && <figcaption className="media-cap">{t(m.caption)}</figcaption>}
      {open && <Lightbox shot={open} onClose={() => setOpen(null)} />}
    </figure>
  )
}
