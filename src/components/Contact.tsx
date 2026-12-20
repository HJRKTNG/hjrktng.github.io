import { useLang } from '../i18n'
import { profile, ui } from '../data/site'

export function Contact() {
  const { t } = useLang()
  return (
    <section id="contact" className="contact">
      <div className="wrap">
        <div className="contact-top">
          <h2 className="contact-title">{t(ui.contact.title)}</h2>
          <div className="mascot-slot contact-slot" data-mascot="contact" data-theme="dark" aria-hidden />
        </div>
        <p className="contact-note">{t(ui.contact.note)}</p>
        <a href={`mailto:${profile.email}`} className="contact-mail">
          {profile.email}
        </a>
        <p className="mt-6">
          <a href={profile.github} target="_blank" rel="noopener noreferrer" className="link">
            GitHub
          </a>
        </p>
        <footer className="contact-foot">
          <span>
            © {new Date().getFullYear()} {profile.nameEn}
          </span>
          <span>{t(ui.footer.note)}</span>
        </footer>
      </div>
    </section>
  )
}
