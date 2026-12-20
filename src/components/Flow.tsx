/* 仕組みの流れ図。どのプロジェクトも、左から右へ（スマホでは上から下へ）同じ形で読める。
   差し色の立方体が段の順に渡っていく（動きは index.css。動きを減らす設定では矢印だけになる） */
import type { CSSProperties } from 'react'
import { useLang } from '../i18n'
import type { CaseStudy } from '../data/site'
import { ui } from '../data/site'
import { ICONS } from './icons'
import type { IconName } from './icons'

function Icon({ name }: { name: IconName }) {
  const { ink, mid, acc } = ICONS[name]
  return (
    <svg viewBox="-0.05 -0.05 14 14" aria-hidden>
      <path d={ink} className="ic-ink" />
      <path d={mid} className="ic-mid" />
      <path d={acc} className="ic-acc" />
    </svg>
  )
}

export function Flow({ c }: { c: CaseStudy }) {
  const { t } = useLang()
  const { note, steps } = c.flow
  return (
    <section className="flow" aria-labelledby={`${c.id}-flow`}>
      <div className="sub-head">
        <h3 id={`${c.id}-flow`} className="sub-h">
          {t(ui.case.flow)}
        </h3>
        <p className="t-sub">{t(note)}</p>
      </div>
      <ol className={`flow-row n${steps.length}`}>
        {steps.map((s, i) => (
          <li key={s.title.en} style={{ '--i': i } as CSSProperties}>
            <div className="flow-mark">
              <span className="flow-icon">
                <Icon name={s.icon} />
              </span>
              {i < steps.length - 1 && (
                <span className="flow-link" aria-hidden>
                  <i />
                </span>
              )}
            </div>
            <div className="flow-text">
              <h4>{t(s.title)}</h4>
              <p>{t(s.text)}</p>
              {s.tech && <p className="flow-tech">{typeof s.tech === 'string' ? s.tech : t(s.tech)}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
