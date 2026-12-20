/* 冒頭。1画面ぶんを暗い宇宙にし、立方体の銀河（three/Mascot.tsx）の手前に名前を置く。
   写真と自己紹介は、すぐ下の明るい区画に分けて、最初の画面の情報を名前と一文だけにする */
import { useLang } from '../i18n'
import { profile } from '../data/site'

export function Hero() {
  const { t } = useLang()
  return (
    <>
      <section id="top" className="hero">
        <div className="mascot-slot hero-slot" data-mascot="top" aria-hidden />
        <div className="wrap hero-in">
          <h1 className="hero-name">
            {profile.name}
            <span className="hero-en">{profile.nameEn}</span>
          </h1>
          <div className="hero-side">
            <p className="hero-tag">{t(profile.tagline)}</p>
            <p className="hero-status">{t(profile.status)}</p>
          </div>
        </div>
      </section>

      <section className="intro">
        <div className="wrap intro-in">
          <img className="intro-photo" src={profile.photo} alt={t(profile.photoAlt)} width={480} height={640} decoding="async" />
          <p className="intro-lead">{t(profile.lead)}</p>
          <p className="t-body intro-body">{t(profile.intro)}</p>
          <dl className="facts">
            {profile.facts.map(f => (
              <div key={f.label.en}>
                <dt>{t(f.label)}</dt>
                <dd>{t(f.value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  )
}
