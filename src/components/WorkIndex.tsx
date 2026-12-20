/* 一覧：作品ごとに実際の画面と一行だけを並べ、全体を先に見渡せるようにする */
import { useLang } from '../i18n'
import type { CaseStudy } from '../data/site'
import { cases, ui } from '../data/site'
import { ChargeDiagram } from './Figure'

function Thumb({ c }: { c: CaseStudy }) {
  const m = c.media
  if (m.kind === 'phones') {
    return (
      <div className="card-thumb phones-thumb">
        {[...(m.lp ? [m.lp.poster] : []), ...m.shots.map(s => s.src)].slice(0, 3).map(src => (
          <img key={src} src={src} alt="" loading="lazy" decoding="async" />
        ))}
      </div>
    )
  }
  const src = m.video?.poster ?? m.shots[0]?.src
  if (!src) {
    return (
      <div className="card-thumb drawn">
        <ChargeDiagram compact />
      </div>
    )
  }
  return (
    <div className="card-thumb">
      <img src={src} alt="" loading="lazy" decoding="async" />
      {m.video && (
        <span className="play-mark" aria-hidden>
          <svg viewBox="0 0 12 12" width="12" height="12">
            <path d="M3 1.4v9.2L10.6 6z" fill="currentColor" />
          </svg>
        </span>
      )}
    </div>
  )
}

export function WorkIndex() {
  const { t } = useLang()
  const main = cases.filter(c => c.media.kind !== 'none')
  const rest = cases.filter(c => c.media.kind === 'none')
  return (
    <section id="work" className="index">
      <div className="wrap">
        <div className="sec-head">
          <h2 className="t-sec">{t(ui.index.title)}</h2>
          <div className="mascot-slot side-slot" data-mascot="work" aria-hidden />
          <p className="t-sub">{t(ui.index.note)}</p>
        </div>
        <ul className="cards">
          {main.map(c => (
            <li key={c.id}>
              <a href={`#${c.id}`} className="card">
                <Thumb c={c} />
                <div className="card-body">
                  <p className="card-type">{t(c.type)}</p>
                  <p className="card-name">{c.name}</p>
                  {c.nameJa && <p className="name-ja sm">{c.nameJa}</p>}
                  <p className="card-sum">{t(c.summary)}</p>
                  <p className="card-meta">
                    {t(c.status)} · {c.period}
                  </p>
                </div>
              </a>
            </li>
          ))}
        </ul>
        {rest.map(c => (
          <a key={c.id} href={`#${c.id}`} className="row-link">
            <span className="row-name">{c.nameJa ?? c.name}</span>
            <span className="row-sum">{t(c.summary)}</span>
          </a>
        ))}
      </div>
    </section>
  )
}
