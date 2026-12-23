import { Logo } from './ui/Logo'
import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router'
import { MotionConfig } from 'motion/react'
import { Icon } from './ui/controls'
import Home from './pages/Home'
import { glideTo, useGlide } from './ui/glide'
import { Backdrop } from './ui/Backdrop'
const Search = lazy(() => import('./ui/Search'))
const Explore = lazy(() => import('./pages/Explore')), Learn = lazy(() => import('./pages/Learn')), LessonPage = lazy(() => import('./pages/LessonPage')), Labs = lazy(() => import('./pages/Labs')), LabPage = lazy(() => import('./pages/LabPage')), LabPlay = lazy(() => import('./pages/LabPlay')), StartPage = lazy(() => import('./pages/StartPage')), Research = lazy(() => import('./pages/Research')), NotFound = lazy(() => import('./pages/NotFound'))

/** Handmade AI, the companion site where people build their own models. Set VITE_BUILD_URL to its public address before publishing. Without it, the link shows only on this computer. */
const BUILD_URL: string = import.meta.env.VITE_BUILD_URL || (location.hostname === 'localhost' ? 'http://localhost:5182/' : '')

export default function App() {
  return <MotionConfig reducedMotion="user"><BrowserRouter><Shell /></BrowserRouter></MotionConfig>
}
function Shell() {
  const [search, setSearch] = useState(false), [menu, setMenu] = useState(false), loc = useLocation()
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest?.('input, textarea, select')
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); setSearch(true) }
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [])
  useGlide()
  useEffect(() => { // a soft light follows the pointer across the button under it
    const m = (e: PointerEvent) => { const b = (e.target as Element).closest?.<HTMLElement>('.btn, .cta'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', `${e.clientX - r.left}px`); b.style.setProperty('--my', `${e.clientY - r.top}px`) }
    addEventListener('pointermove', m, { passive: true }); return () => removeEventListener('pointermove', m)
  }, [])
  useEffect(() => {
    setMenu(false)
    if (!loc.hash) return
    // Lazy pages may not have mounted yet, so wait briefly for the target.
    let n = 0
    const t = setInterval(() => { const el = document.getElementById(loc.hash.slice(1)); if (el || ++n > 40) { clearInterval(t); if (el) glideTo(el) } }, 50)
    return () => clearInterval(t)
  }, [loc.pathname, loc.hash])
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="nav"><div className="wrap nav-in">
        <Link to="/" className="brand" aria-label="Neural home"><Logo /></Link>
        <button type="button" className="btn icon nav-menu" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name={menu ? 'close' : 'menu'} /></button>
        <nav className={'nav-links' + (menu ? ' open' : '')} aria-label="Main">
          {['Explore', 'Learn', 'Labs', 'Research'].map((n) => <NavLink key={n} to={`/${n.toLowerCase()}`}>{n}</NavLink>)}
          <button type="button" onClick={() => { setMenu(false); setSearch(true) }}>Search<kbd>/</kbd></button>
          {BUILD_URL && <a href={BUILD_URL}>Projects to build</a>}
        </nav>
      </div></header>
      <main id="main"><Suspense fallback={<div style={{ minHeight: '80vh' }} />}><Routes>
        <Route path="/" element={<Home />} /><Route path="/explore" element={<Explore />} /><Route path="/learn" element={<Learn />} /><Route path="/learn/:id" element={<LessonPage />} /><Route path="/labs" element={<Labs />} /><Route path="/labs/:id" element={<LabPage />} /><Route path="/labs/:id/play" element={<LabPlay />} /><Route path="/learn/:id/start" element={<StartPage />} /><Route path="/research" element={<Research />} /><Route path="*" element={<NotFound />} />
      </Routes></Suspense></main>
      {!/\/start\/?$/.test(loc.pathname) && <footer className="foot"><Backdrop art="contour" glow /><div className="wrap"><p className="foot-big">Every model on this site runs in your browser.</p></div><div className="wrap foot-in"><Link to="/" className="brand" aria-label="Neural home"><Logo /></Link><nav aria-label="Footer"><Link to="/explore">Explore</Link><Link to="/learn">Learn</Link><Link to="/labs">Labs</Link><Link to="/research">Research</Link></nav></div></footer>}
      {search && <Suspense fallback={null}><Search onClose={() => setSearch(false)} /></Suspense>}
    </>
  )
}
