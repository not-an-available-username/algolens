import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, Database, Home, Layers3, Moon, Sun } from 'lucide-react'
import MatrixRain from './components/MatrixRain'
import PointCloudComputer from './components/PointCloudComputer'
import Logo from './components/Logo'
import Visualizer from './components/Visualizer'
import Library from './components/Library'
import Tour from './components/Tour'
import { readPref, writePref } from './components/fx'
import { getModule, modules } from './algorithms/registry'
import type { ModuleId, Section } from './algorithms/registry'

type Page = 'home' | 'library' | 'visualizer'
const ZOOM_MS = 950

// Hash routes, so every page has a link that works on GitHub Pages:
//   (none) home · #/algorithms · #/structures · #/algorithms/quick · #/structures/trie
type Route = { page: Page; section: Section; id: ModuleId | null }
function parseRoute(hash: string): Route {
  const m = hash.match(/^#\/(algorithms|structures)(?:\/([a-z]+))?\/?$/)
  if (!m) return { page: 'home', section: 'algorithms', id: null }
  const mod = m[2] ? modules.find(x => x.id === m[2] && x.section === m[1]) : undefined
  return mod ? { page: 'visualizer', section: mod.section, id: mod.id } : { page: 'library', section: m[1] as Section, id: null }
}
const routeHash = (page: Page, section: Section, id: ModuleId) =>
  page === 'home' ? '' : page === 'library' ? `#/${section}` : `#/${getModule(id).section}/${id}`
const initial = parseRoute(window.location.hash)

export default function App() {
  const [page, setPageRaw] = useState<Page>(initial.page)
  const [moduleId, setModuleId] = useState<ModuleId>(initial.id ?? 'bubble')
  const [lightMode, setLightMode] = useState(false)
  const [language, setLanguage] = useState<'en' | 'zh'>('en')
  const [zooming, setZooming] = useState(false)
  const [powerOn, setPowerOn] = useState(false)
  const [returnTo, setReturnTo] = useState<ModuleId | null>(null)
  const [section, setSection] = useState<Section>(initial.section)
  const [detailed, setDetailed] = useState(() => readPref('algolens-detail', false))
  const [touring, setTouring] = useState(false)
  const setView = (d: boolean) => { setDetailed(d); writePref('algolens-detail', d) }
  const endTour = () => { setTouring(false); writePref('algolens-tour-done', true) }
  // First module page ever: offer the tour once the cartridge has loaded. Leaving the page closes it.
  useEffect(() => {
    if (page !== 'visualizer') { setTouring(false); return }
    if (readPref('algolens-tour-done', false)) return
    const id = window.setTimeout(() => setTouring(true), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 1200)
    return () => window.clearTimeout(id)
  }, [page, moduleId])
  const zoomTimer = useRef(0)
  const zh = language === 'zh'
  const t = (en: string, cn: string) => zh ? cn : en
  const setPage = (p: Page) => { window.clearTimeout(zoomTimer.current); setZooming(false); setPowerOn(false); setReturnTo(page === 'visualizer' && p === 'library' ? moduleId : null); setPageRaw(p) }
  const open = useCallback((id: ModuleId) => { setModuleId(id); setPowerOn(false); setPageRaw('visualizer'); window.scrollTo(0, 0) }, [])
  // Home -> library: the camera dives into the 3D computer's screen, then the library powers on inside a CRT.
  const enterLibrary = (s: Section = 'algorithms') => {
    if (zooming) return
    setSection(s)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setPage('library'); return }
    setZooming(true)
    zoomTimer.current = window.setTimeout(() => { setZooming(false); setPowerOn(true); setPageRaw('library'); window.scrollTo(0, 0) }, ZOOM_MS)
  }
  useEffect(() => () => window.clearTimeout(zoomTimer.current), [])
  const openSection = (s: Section) => { if (page === 'home') { enterLibrary(s); return } setSection(s); setPage('library') }
  // Keep the address bar in step with the page, and let Back / Forward move between pages.
  useEffect(() => {
    const want = routeHash(page, section, moduleId)
    if (want !== window.location.hash) {
      // An address that already means this page (e.g. an unknown module id) is tidied in place, not pushed.
      const cur = parseRoute(window.location.hash)
      const same = cur.page === page && (page === 'home' || (page === 'library' ? cur.section === section : cur.id === moduleId))
      window.history[same ? 'replaceState' : 'pushState'](null, '', want || window.location.pathname + window.location.search)
    }
    document.title = page === 'home' ? 'AlgoLens' : page === 'library' ? `${section === 'algorithms' ? 'Algorithm Library' : 'Data Structures'} · AlgoLens` : `${getModule(moduleId).en} · AlgoLens`
  }, [page, section, moduleId])
  const applyRoute = useRef<(r: Route) => void>(() => {})
  applyRoute.current = r => {
    if (r.page === 'visualizer' && r.id) open(r.id)
    else if (r.page === 'library') { setSection(r.section); setPage('library') }
    else setPage('home')
  }
  useEffect(() => {
    const onPop = () => applyRoute.current(parseRoute(window.location.hash))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const activeSection: Section | null = page === 'home' ? null : page === 'library' ? section : getModule(moduleId).section

  return <div className={`app-shell page-${page} ${lightMode ? 'light-theme' : ''}`}>
    <MatrixRain light={lightMode} />
    <header className="topbar">
      <button className="brand" onClick={() => setPage('home')}><span className="brand-mark"><Logo size={26} /></span> AlgoLens</button>
      <nav className="top-nav">
        <button className={page === 'home' ? 'nav-active' : ''} onClick={() => setPage('home')}><Home size={13} /> <span className="nav-home-text">{t('HOME', '首頁')}</span></button>
        <button className={activeSection === 'algorithms' ? 'nav-active' : ''} onClick={() => openSection('algorithms')}><Layers3 size={13} /> <span className="nav-long">{t('ALGORITHM LIBRARY', '演算法庫')}</span><span className="nav-short">{t('ALGORITHMS', '演算法')}</span></button>
        <button className={activeSection === 'structures' ? 'nav-active' : ''} onClick={() => openSection('structures')}><Database size={13} /> <span className="nav-long">{t('DATA STRUCTURES', '資料結構')}</span><span className="nav-short">{t('STRUCTURES', '資料結構')}</span></button>
      </nav>
      <div className="top-right">
        {page === 'visualizer' && <>
          <div className="top-view" role="group" aria-label={t('How much to show', '顯示多少資訊')}>
            <button className={!detailed ? 'picked' : ''} aria-pressed={!detailed} onClick={() => setView(false)} title={t('Just the essentials', '只顯示重點')}>{t('SIMPLE', '簡易')}</button>
            <button className={detailed ? 'picked' : ''} aria-pressed={detailed} onClick={() => setView(true)} title={t('Add variables, log and counters', '加入變數、紀錄與計數')}>{t('DETAILED', '詳細')}</button>
          </div>
          <button className="utility-toggle tour-button" onClick={() => setTouring(true)} aria-label={t('Show the tour', '顯示導覽')} title={t('Tour', '導覽')}>?</button>
          <span className="top-divider" />
        </>}
        <button className="utility-toggle" onClick={() => setLightMode(v => !v)}>{lightMode ? <Moon size={17} /> : <Sun size={17} />} {lightMode ? t('DARK', '深色') : t('LIGHT', '淺色')}</button><span className="top-divider" /><button className="utility-toggle language-toggle" onClick={() => setLanguage(v => v === 'en' ? 'zh' : 'en')}>{t('中文', 'EN')}</button></div>
    </header>
    {!powerOn && <div key={`glitch-${page}-${moduleId}`} className="glitch-flash" aria-hidden="true" />}

    {page === 'home' && <main className={`home-screen page-enter ${zooming ? 'zooming' : ''}`}>
      <PointCloudComputer light={lightMode} zoom={zooming} />
      <div className="crt-overlay" aria-hidden="true" />
      <div className="crt-vignette" aria-hidden="true" />
      <div className="sys-strip">
        <div><span className="pulse-dot" /><b>ALGOLENS // SYS.42</b><span className="sep">|</span><span className="hide-sm">CRTC-HD6845 [P31 PHOSPHOR]</span></div>
        <div><span className="hide-md">RENDER: <em>STIPPLE POINT-CLOUD</em></span><span className="sep hide-md">|</span><span>STATUS: <b>[ONLINE]</b></span></div>
      </div>
      <div className="home-dock">
        <button className="dock-button" onClick={() => enterLibrary('algorithms')} disabled={zooming}>{t('OPEN ALGORITHM LIBRARY', '開啟演算法庫')} <ArrowRight size={15} /></button>
      </div>
    </main>}

    {page === 'library' && <main className="workspace library-page page-enter">
      <Library key={section} section={section} t={t} zh={zh} light={lightMode} powerOn={powerOn} returnTo={returnTo} onOpen={open} />
    </main>}

    {page === 'visualizer' && <Visualizer key={moduleId} mod={getModule(moduleId)} t={t} zh={zh} light={lightMode} detailed={detailed} onLibrary={() => { setSection(getModule(moduleId).section); setPage('library') }} onOpen={open} />}
    {touring && page === 'visualizer' && <Tour key={`tour-${moduleId}`} t={t} mod={getModule(moduleId)} onDone={endTour} />}

    <footer className="global-footer"><span>ALGOLENS // {t('ALGORITHM VISUALIZER', '演算法視覺化工具')}</span></footer>
  </div>
}
