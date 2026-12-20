/* 工夫の説明に添える、動く小さな図。bias（研究の結果の表）のほかは、考え方だけを描いた模式図で、測った値ではない。
   動きは CSS（index.css の「工夫の図」）で付け、動きを減らす設定では止まった図になる */
import { useState } from 'react'
import type { CSSProperties, ReactElement } from 'react'
import { useLang } from '../i18n'
import { ui } from '../data/site'
import type { FigName } from '../data/site'

/* 問い合わせの時刻（0〜1）。上の段は全員が同じ瞬間、下の段は4〜5秒の間でばらけさせた例 */
const SAME = [0.1, 0.36, 0.62, 0.88]
const SPREAD = [
  [0.05, 0.28, 0.54, 0.77],
  [0.12, 0.38, 0.61, 0.87],
  [0.18, 0.42, 0.68, 0.93],
  [0.09, 0.33, 0.57, 0.83],
  [0.22, 0.47, 0.73, 0.97],
]

function Polling() {
  const { t } = useLang()
  const X = 92
  const W = 380
  const bins = (times: number[][]) => {
    const n = 32
    const b = new Array<number>(n).fill(0)
    times.forEach(row => row.forEach(u => b[Math.min(n - 1, Math.floor(u * n))]++))
    return b
  }
  const panel = (y: number, label: string, times: number[][], hot: boolean) => (
    <g transform={`translate(0 ${y})`}>
      <text x="0" y="12" className="fg-label">{label}</text>
      {times.map((row, i) => (
        <g key={i}>
          <rect x={X - 22} y={22 + i * 13} width="6" height="10" rx="1.5" className="fg-dev" />
          <line x1={X} x2={X + W} y1={27 + i * 13} y2={27 + i * 13} className="fg-line" />
          {row.map((u, k) => (
            <rect key={k} x={X + u * W - 3.5} y={23.5 + i * 13} width="7" height="7" className={hot ? 'fg-hot' : 'fg-dot'} />
          ))}
        </g>
      ))}
      <text x={X - 12} y={114} className="fg-cap" textAnchor="end">{t(ui.fig.load)}</text>
      {bins(times).map((v, k) => (
        <rect key={k} x={X + (k / 32) * W} y={118 - v * 5.4} width={W / 32 - 1.5} height={v * 5.4} className={hot ? 'fg-hot' : 'fg-dot'} />
      ))}
      <line x1={X} x2={X + W} y1="118" y2="118" className="fg-axis" />
    </g>
  )
  return (
    <svg viewBox="0 0 480 268" role="img" aria-label={t(ui.fig.polling)}>
      {panel(0, t(ui.fig.before), Array.from({ length: 5 }, () => SAME), true)}
      {panel(142, t(ui.fig.after), SPREAD, false)}
      <line x1={X} x2={X} y1="18" y2="262" className="fg-head fg-sweep" />
    </svg>
  )
}

function Clock() {
  const { t } = useLang()
  // 端末の時計の針（分）と、サーバーに届く順
  const rows = [
    { a: -70, order: 2, cls: 'd2' },
    { a: 25, order: 1, cls: 'd1' },
    { a: 130, order: 3, cls: 'd3' },
  ]
  return (
    <svg viewBox="0 0 480 190" role="img" aria-label={t(ui.fig.clock)}>
      <text x="0" y="12" className="fg-label">{t(ui.fig.phones)}</text>
      <text x="350" y="12" className="fg-label">{t(ui.fig.server)}</text>
      {rows.map((r, i) => {
        const y = 48 + i * 52
        return (
          <g key={i}>
            <rect x="2" y={y - 20} width="26" height="42" rx="5" className="fg-body" />
            <circle cx="15" cy={y} r="9" className="fg-face" />
            <line x1="15" y1={y} x2={15 + 7 * Math.sin((r.a * Math.PI) / 180)} y2={y - 7 * Math.cos((r.a * Math.PI) / 180)} className="fg-hand" />
            <line x1="44" x2="338" y1={y} y2={y} className="fg-line" />
            <rect x="44" y={y - 5} width="10" height="10" className={`fg-hot fg-run ${r.cls}`} />
            <text x="368" y={y + 6} className={`fg-num ${r.order === 1 ? 'first' : ''}`}>
              {r.order}
              <tspan className="fg-cap" dx="3">{t(ui.fig.place)}</tspan>
            </text>
          </g>
        )
      })}
      <rect x="342" y="24" width="8" height="152" rx="2" className="fg-wall" />
      <text x="414" y="104" className="fg-cap">{t(ui.fig.arrive)}</text>
    </svg>
  )
}

function Resend() {
  const { t } = useLang()
  return (
    <svg viewBox="0 0 480 150" role="img" aria-label={t(ui.fig.resend)}>
      <rect x="2" y="44" width="72" height="48" rx="5" className="fg-body" />
      <rect x="-4" y="94" width="84" height="6" rx="3" className="fg-wall" />
      <rect x="436" y="34" width="38" height="72" rx="8" className="fg-body" />
      <text x="255" y="32" className="fg-cap" textAnchor="middle">{t(ui.fig.live)}</text>
      <line x1="90" x2="222" y1="48" y2="48" className="fg-line" />
      <line x1="288" x2="422" y1="48" y2="48" className="fg-line" />
      <path d="M248 41 l14 14 M262 41 l-14 14" className="fg-cross" />
      <rect x="90" y="42" width="12" height="12" className="fg-dot fg-lost" />
      <text x="255" y="138" className="fg-cap" textAnchor="middle">{t(ui.fig.http)}</text>
      <line x1="90" x2="422" y1="112" y2="112" className="fg-line" />
      <rect x="90" y="106" width="12" height="12" className="fg-hot fg-again" />
      <rect x="412" y="108" width="8" height="8" className="fg-dot fg-back" />
      <rect x="445" y="60" width="20" height="20" className="fg-hot fg-got" />
    </svg>
  )
}

/** 上から見た飛行機の形（機首が右） */
const PLANE = 'M22 0 L6 4 L2 17 L-4 17 L-3 4 L-12 3 L-15 8 L-18 8 L-17 0 L-18 -8 L-15 -8 L-12 -3 L-3 -4 L-4 -17 L2 -17 L6 -4 Z'

function Rewind() {
  const { t } = useLang()
  return (
    <svg viewBox="0 0 480 214" role="img" aria-label={t(ui.fig.rewind)}>
      <line x1="96" x2="470" y1="62" y2="62" className="fg-line" />
      {/* 見えていた位置（灰色の形）と、サーバー上の現在の位置（動く形） */}
      <path d={PLANE} transform="translate(196 62)" className="fg-ghost" />
      <g transform="translate(384 62)">
        <path d={PLANE} className="fg-plane fg-rewind" />
      </g>
      <text x="196" y="20" className="fg-label" textAnchor="middle">{t(ui.fig.seen)}</text>
      <text x="384" y="20" className="fg-label" textAnchor="middle">{t(ui.fig.now)}</text>
      <path d="M356 104 H224" className="fg-arrow" />
      <path d="M232 98 L222 104 L232 110" className="fg-arrow" />
      <text x="290" y="128" className="fg-cap" textAnchor="middle">{t(ui.fig.back)}</text>
      {/* 撃った人の弾は、見えていた位置へまっすぐ飛ぶ */}
      <line x1="196" x2="196" y1="172" y2="84" className="fg-aim" />
      <path d={PLANE} transform="translate(196 190) rotate(-90)" className="fg-dot" />
      <text x="226" y="196" className="fg-label">{t(ui.fig.you)}</text>
      <rect x="191.5" y="158" width="9" height="9" className="fg-hot fg-shot" />
      <g transform="translate(196 62)">
        <path d="M0 -30 V-24 M0 24 V30 M-30 0 H-24 M24 0 H30 M-21 -21 l4 4 M17 17 l4 4 M21 -21 l-4 4 M-17 17 l-4 4" className="fg-burst fg-hit" />
      </g>
    </svg>
  )
}

/* 卒業論文の草稿（D1398）の表2。10条件のうち、到達と析出の判定の両方を満たした数。見積もりの誤差は −5〜+5 ポイント */
const BIAS = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]
const PASS = {
  biasEst: [0, 0, 0, 0, 0, 0, 0, 3, 3, 3, 10],
  biasVolt: BIAS.map(() => 10),
  biasBoth: BIAS.map(() => 10),
}

function Bias() {
  const { t } = useLang()
  return (
    <>
      <p className="bias-cap">{t(ui.fig.bias)}</p>
      <table className="bias">
        {(Object.keys(PASS) as (keyof typeof PASS)[]).map(k => (
          <tbody key={k}>
            <tr>
              <th colSpan={BIAS.length} scope="rowgroup">
                {t(ui.fig[k])}
              </th>
            </tr>
            <tr>
              {PASS[k].map((v, i) => (
                <td key={BIAS[i]}>
                  <span className={v === 10 ? 'full' : v === 0 ? 'zero' : ''} style={{ '--v': v / 10 } as CSSProperties}>
                    {v}
                  </span>
                </td>
              ))}
            </tr>
          </tbody>
        ))}
        <tfoot>
          <tr>
            {BIAS.map(b => (
              <th key={b} scope="col" className={b === 0 ? 'mid' : ''}>
                {b > 0 ? `+${b}` : b < 0 ? `−${-b}` : 0}
              </th>
            ))}
          </tr>
          <tr>
            <th colSpan={BIAS.length} className="axis">
              {t(ui.fig.biasAxis)}
            </th>
          </tr>
        </tfoot>
      </table>
      <p className="bias-src">{t(ui.fig.biasSrc)}</p>
    </>
  )
}

const FIGS: Record<FigName, () => ReactElement> = { polling: Polling, clock: Clock, resend: Resend, rewind: Rewind, bias: Bias }

export function Figure({ name }: { name: FigName }) {
  const F = FIGS[name]
  return (
    <div className={`fig fig-${name}`}>
      <F />
    </div>
  )
}

type Signal = 'est' | 'volt' | 'both'

/** 卒業研究の模式図：段階的に電流を下げる。合図を選ぶと、見積もりがずれたときの下げ方が変わる。
    見積もりだけだと下げるのが遅れ、その間が析出のおそれになる。電圧を使うと、下げたい時刻に下がる */
export function ChargeDiagram({ compact = false }: { compact?: boolean }) {
  const { t } = useLang()
  const d = ui.diagram
  const [sig, setSig] = useState<Signal>('est')
  const late = sig === 'est'
  const X0 = 64
  const BASE = 250
  // 段ごとの右端（下げたい時刻）と高さ
  const steps = [
    { x: 190, h: 190 },
    { x: 290, h: 140 },
    { x: 396, h: 96 },
    { x: 548, h: 58 },
  ]
  const path = steps.reduce((p, s, i) => `${p} ${i === 0 ? `M${X0} ${BASE - s.h}` : `V${BASE - s.h}`} H${s.x}`, '')
  const drawing = (
    <svg viewBox={compact ? '40 30 530 250' : '0 0 600 284'} role="img" aria-label={t(d.alt)} className={late ? 'late' : 'ok'}>
      <defs>
        <pattern id={compact ? 'hatch-s' : 'hatch'} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" className="dg-tint" />
          <line x1="0" x2="0" y1="0" y2="7" className="dg-hatch" />
        </pattern>
      </defs>
      {steps.slice(0, 3).map((s, i) => (
        <g key={s.x} className={`dg-late l${i}`} style={{ transformOrigin: `${s.x}px ${BASE}px` }}>
          <rect x={s.x} y={BASE - s.h} width="46" height={s.h - steps[i + 1].h} fill={`url(#${compact ? 'hatch-s' : 'hatch'})`} />
          <path d={`M${s.x} ${BASE - s.h} h46 v${s.h - steps[i + 1].h}`} className="dg-over" vectorEffect="non-scaling-stroke" />
        </g>
      ))}
      <path d={path} className="dg-step" />
      <path d={`M${X0} 34 V${BASE} H572`} className="dg-axis" />
      {!compact && (
        <>
          <text x={X0} y="22" className="dg-label">{t(d.current)}</text>
          <text x="572" y={BASE + 24} className="dg-label" textAnchor="end">{t(d.time)}</text>
          <line x1="190" x2="190" y1={BASE - 190} y2={BASE + 8} className="dg-guide" />
          <text x="190" y={BASE + 24} className="dg-cap" textAnchor="middle">{t(d.right)}</text>
          <text x="252" y="70" className="dg-note">{t(late ? d.late : d.ok)}</text>
          <text x="252" y="96" className="dg-cap">{t(late ? d.risk : d.okNote)}</text>
        </>
      )}
    </svg>
  )
  if (compact) return drawing
  const chips: [Signal, (typeof d)['est']][] = [['est', d.est], ['volt', d.volt], ['both', d.both]]
  return (
    <>
      {drawing}
      <div className="dg-pick" role="group" aria-label={t(d.signal)}>
        <span className="dg-pick-h">{t(d.signal)}</span>
        {chips.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={sig === k} onClick={() => setSig(k)}>
            {t(l)}
          </button>
        ))}
      </div>
    </>
  )
}
