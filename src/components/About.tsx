import { useLang } from '../i18n'
import { about, otherWorks, skills, timeline, ui } from '../data/site'

export function About() {
  const { t } = useLang()
  return (
    <section id="about" className="about">
      <div className="wrap">
        <div className="sec-head">
          <h2 className="t-sec">{t(ui.about.title)}</h2>
          <div className="mascot-slot side-slot" data-mascot="about" aria-hidden />
        </div>

        <div className="about-grid">
          <div>
            {about.body.map((b, i) => (
              <p key={i} className="t-body mb-5">
                {t(b)}
              </p>
            ))}
            <dl className="specs mt-8">
              {about.rows.map(r => (
                <div key={r.label.en}>
                  <dt>{t(r.label)}</dt>
                  <dd>{t(r.value)}</dd>
                </div>
              ))}
              <div>
                <dt>{t(ui.about.abroad)}</dt>
                <dd>{t(about.abroad)}</dd>
              </div>
            </dl>
          </div>

          <div>
            <h3 className="t-h3">{t(ui.about.timeline)}</h3>
            <ol className="timeline">
              {timeline.map(item => (
                <li key={item.date}>
                  <span className="tl-date">{item.date}</span>
                  <span>{t(item.text)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <h3 className="t-h3 mt-20">{t(ui.about.skills)}</h3>
        <div className="skills">
          {skills.map(g => (
            <div key={g.group.en} className="skill-g">
              <p className="skill-h">{t(g.group)}</p>
              <ul>
                {g.items.map(s => (
                  <li key={s.name}>
                    <span className="skill-n">{s.name}</span>
                    <span className="skill-w">{t(s.where)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <details className="more mt-14">
          <summary>
            <span>
              {t(ui.about.others)}（{otherWorks.length}）
            </span>
          </summary>
          <ul className="others">
            {otherWorks.map(w => (
              <li key={w.name}>
                <p className="others-h">
                  <span>{w.name}</span>
                  <span className="t-label">{w.period}</span>
                </p>
                <p className="t-body">{t(w.text)}</p>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  )
}
