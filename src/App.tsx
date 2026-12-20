import { lazy, Suspense, useEffect } from 'react'
import { LanguageProvider } from './i18n'
import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { WorkIndex } from './components/WorkIndex'
import { CaseSection } from './components/CaseSection'
import { About } from './components/About'
import { Contact } from './components/Contact'
import { cases } from './data/site'

// マスコットの3Dは、最初の表示のあとで読み込む
const Mascot = lazy(() => import('./three/Mascot'))

function Page() {
  // 「#goun-fes」のような URL で開いたとき、描画のあとで該当の区画へ移る。
  // 長いページを上から送ると着くまでに数秒かかるので、送る動きは付けない
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1))
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
  }, [])
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <WorkIndex />
        {cases.map(c => (
          <CaseSection key={c.id} c={c} />
        ))}
        <About />
        <Contact />
      </main>
      <Suspense fallback={null}>
        <Mascot />
      </Suspense>
    </>
  )
}

function App() {
  return (
    <LanguageProvider>
      <Page />
    </LanguageProvider>
  )
}

export default App
