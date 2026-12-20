/* プロジェクトの区画。どれも同じ並び：名前と4項目 → 見出しと要約 → 実際の画面 → 仕組みの流れ図 → 課題と工夫 → 得られた知見。
   見出しの右にマスコットの置き場があり、そこまでの流れに乗って立方体が組み上がる（three/Mascot.tsx） */
import { useLang } from '../i18n'
import type { CaseStudy } from '../data/site'
import { ui } from '../data/site'
import { Figure } from './Figure'
import { Flow } from './Flow'
import { Film, Media } from './Media'

export function CaseSection({ c }: { c: CaseStudy }) {
  const { t } = useLang()
  const meta = [
    { k: ui.case.type, v: t(c.type) },
    { k: ui.case.team, v: t(c.team) },
    { k: ui.case.period, v: c.period },
    { k: ui.case.status, v: t(c.status) },
  ]
  const split = c.layout === 'split'

  return (
    <section id={c.id} className={`case ${c.layout}`} aria-labelledby={`${c.id}-name`}>
      <div className="wrap">
        <header className="case-head">
          <div className="case-top">
            <div className="case-title">
              <h2 id={`${c.id}-name`} className="t-name">
                {c.name}
              </h2>
              {c.nameJa && <p className="name-ja">{c.nameJa}</p>}
            </div>
            <div className="mascot-slot case-slot" data-mascot={c.id} aria-hidden />
          </div>
          <dl className="meta">
            {meta.map(m => (
              <div key={m.k.en}>
                <dt>{t(m.k)}</dt>
                <dd>{m.v}</dd>
              </div>
            ))}
          </dl>
          <div className="case-intro">
            <p className="t-headline">{t(c.headline)}</p>
            <p className="t-body">{t(c.lead)}</p>
          </div>
        </header>

        {split && <Flow c={c} />}

        <div className="case-grid">
          {c.media.kind !== 'none' && (
            <div className="case-media">
              <Media c={c} />
              {c.media.film && <Film film={c.media.film} />}
            </div>
          )}
          {!split && <Flow c={c} />}

          <div className="case-body">
            <div className="sub-head">
              <h3 className="sub-h">{t(ui.case.craft)}</h3>
            </div>
            <ol className="craft">
              {c.craft.map(k => (
                <li key={k.title.en}>
                  <h4>{t(k.title)}</h4>
                  <p className="t-body">{t(k.text)}</p>
                  {k.fig && <Figure name={k.fig} />}
                </li>
              ))}
            </ol>

            {c.aside && (
              <div className="aside">
                <h4>{t(c.aside.label)}</h4>
                <p className="t-body">{t(c.aside.text)}</p>
              </div>
            )}

            {c.learned && (
              <div className="learned">
                <h3>{t(ui.case.learned)}</h3>
                <p>{t(c.learned)}</p>
              </div>
            )}

            <div className="case-facts">
              <details className="more">
                <summary>{t(ui.case.specs)}</summary>
                <dl className="specs">
                  {c.specs.map(s => (
                    <div key={s.label.en}>
                      <dt>{t(s.label)}</dt>
                      <dd>{t(s.value)}</dd>
                    </div>
                  ))}
                </dl>
              </details>
              {c.links && (
                <p className="case-links">
                  {c.links.map(l => (
                    <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="link">
                      {l.label}
                    </a>
                  ))}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
