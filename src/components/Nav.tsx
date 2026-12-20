import { useEffect, useRef, useState } from 'react'
import { useLang } from '../i18n'
import { cases, profile, ui } from '../data/site'

export function Nav() {
  const { lang, setLang, t } = useLang()
  // 冒頭の暗い画面の上にいる間は、帯も暗くして一続きに見せる
  const [over, setOver] = useState(true)
  const [open, setOpen] = useState(false)
  const bar = useRef<HTMLElement>(null)

  useEffect(() => {
    const hero = document.getElementById('top')
    if (!hero) return
    const h = bar.current?.offsetHeight ?? 60
    const io = new IntersectionObserver(([e]) => setOver(e.isIntersecting), { rootMargin: `-${h}px 0px 0px 0px` })
    io.observe(hero)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const out = (e: PointerEvent) => !bar.current?.contains(e.target as Node) && setOpen(false)
    window.addEventListener('keydown', key)
    window.addEventListener('pointerdown', out)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('pointerdown', out)
    }
  }, [open])

  const close = () => setOpen(false)
  return (
    <header ref={bar} className={`nav ${over && !open ? 'over' : ''}`}>
      <div className="wrap nav-in">
        <a href="#top" className="nav-name" onClick={close}>
          {profile.name}
          <span className="nav-en">{profile.nameEn}</span>
        </a>
        <nav className="nav-links" aria-label="Sections">
          <a href="#work">{t(ui.nav.work)}</a>
          <a href="#about">{t(ui.nav.about)}</a>
          <a href="#contact">{t(ui.nav.contact)}</a>
        </nav>
        <div className="lang" role="group" aria-label="Language">
          {(['ja', 'en'] as const).map(l => (
            <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <button type="button" className="nav-menu" aria-expanded={open} aria-controls="nav-sheet" onClick={() => setOpen(o => !o)}>
          {t(open ? ui.case.close : ui.nav.menu)}
        </button>
      </div>
      <nav id="nav-sheet" className="nav-sheet" hidden={!open} aria-label={t(ui.nav.menu)}>
        <div className="wrap">
          <a href="#work" onClick={close}>
            {t(ui.nav.work)}
          </a>
          <ul>
            {cases.map(c => (
              <li key={c.id}>
                <a href={`#${c.id}`} onClick={close}>
                  {c.name}
                </a>
              </li>
            ))}
          </ul>
          <a href="#about" onClick={close}>
            {t(ui.nav.about)}
          </a>
          <a href="#contact" onClick={close}>
            {t(ui.nav.contact)}
          </a>
        </div>
      </nav>
    </header>
  )
}
