import Lenis from 'lenis'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { flight, turn } from './flight'
import { lab } from '../content/labs'
import { webgl } from './hooks'

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
let lenis: Lenis | null = null
/** Scroll to an element or position with the same glide as the wheel. */
export function glideTo(to: HTMLElement | number, now = false) {
  const el = typeof to === 'number' ? null : to // the room for the header comes from scroll-padding in the styles
  lenis?.resize() // a page that has just appeared is taller than the last measurement
  if (lenis) lenis.scrollTo(to, { immediate: now, force: true, duration: 1.1, easing: (t) => 1 - (1 - t) ** 4 })
  else if (el) el.scrollIntoView(); else scrollTo(0, to as number)
}
/** Hold the page still while a dialog is open. */
export const holdScroll = (on: boolean) => { if (on) lenis?.stop(); else lenis?.start() }

// Registered when this file loads, so it runs before the router's own listener.
let onPop: ((e: PopStateEvent) => void) | null = null
addEventListener('popstate', (e) => onPop?.(e), true)

/** Lesson and lab pages open on a large 3D scene, so its code is fetched along with the page. */
const withScene = (page: Promise<unknown>) => Promise.all([page, webgl && !still() && import('../worlds/scenes')])
const withBeads = (page: Promise<unknown>) => Promise.all([page, webgl && import('../beads/Shared')])
/** Loads the next page before the slide begins, so it never slides in empty. */
export const PAGES: [RegExp, (at: string) => Promise<unknown>][] = [
  [/^\/explore/, () => withBeads(import('../pages/Explore'))], [/^\/learn\/[^/]+\/start/, () => Promise.all([import('../pages/StartPage'), webgl && import('../craft/Machine')])], [/^\/learn\/./, () => withScene(import('../pages/LessonPage'))], [/^\/learn/, () => withBeads(import('../pages/Learn'))],
  [/^\/labs\/[^/]+\/play/, (at) => Promise.all([import('../pages/LabPlay'), lab(at.split('/')[2])?.C.load()])], [/^\/labs\/./, () => withBeads(withScene(import('../pages/LabPage')))], [/^\/labs/, () => withBeads(import('../pages/Labs'))], [/^\/research/, () => Promise.all([import('../pages/Research'), webgl && import('../research/Beads')])],
]
export const load = (path: string) => PAGES.find(([r]) => r.test(path))?.[1](path) ?? Promise.resolve()

/** Smooth wheel scrolling for the whole site, and a sideways slide between pages. */
export function useGlide() {
  const loc = useLocation(), nav = useNavigate(), arrived = useRef<(() => void) | null>(null), path = useRef(loc.pathname), key = useRef(loc.key), spot = useRef(new Map<string, number>()), popped = useRef(false), idx = useRef<number>(history.state?.idx ?? 0)
  useEffect(() => {
    if (still()) return
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, autoRaf: true, prevent: (n) => !!n.closest?.('.scene.live, .pal, [data-native-scroll]') })
    return () => { lenis?.destroy(); lenis = null }
  }, [])
  useLayoutEffect(() => {
    if (path.current !== loc.pathname && !loc.hash) { lenis?.resize(); glideTo((popped.current && spot.current.get(loc.key)) || 0, true) }
    path.current = loc.pathname; key.current = loc.key; idx.current = history.state?.idx ?? 0; popped.current = false
    arrived.current?.(); arrived.current = null
  }, [loc])
  useEffect(() => {
    const go = async (href: string, from?: Element | null) => {
      spot.current.set(key.current, scrollY)
      const url = new URL(href, location.href), to = url.pathname + url.search + url.hash
      if (url.pathname === location.pathname || still() || !document.startViewTransition) { nav(to); return }
      const root = document.documentElement, model = from?.querySelector<HTMLElement>('[data-model]')
      if (root.dataset.go || root.dataset.dive) return // one page change at a time
      const way = turn(location.pathname, url.pathname), fly = way === 'dive' && !!document.querySelector('.world-3d.ready')
      // Start: the words step aside and the camera flies into the scene while the next page loads.
      if (fly) { root.dataset.dive = ''; flight.on = true }
      await Promise.all([Promise.race([load(url.pathname), new Promise((r) => setTimeout(r, 1200))]).catch(() => {}), fly && new Promise((r) => setTimeout(r, 460))])
      root.dataset.go = way
      // Only one element may hold the name, so the clicked model takes it from the page header.
      if (model) { document.querySelectorAll<HTMLElement>('.top .show, .world-bg').forEach((e) => { e.style.viewTransitionName = 'none' }); model.style.viewTransitionName = 'model' }
      const t = document.startViewTransition(() => new Promise<void>((done) => {
        if (model) model.style.viewTransitionName = ''
        const end = setTimeout(done, 900); arrived.current = () => { clearTimeout(end); setTimeout(done, 20) } // frames are paused while the page is swapped, so a timer is needed
        nav(to)
      }))
      t.finished.finally(() => { delete root.dataset.go; delete root.dataset.dive; flight.on = false }).catch(() => {})
      t.ready.catch(() => {})
    }
    // The browser's own Back and Forward slide too, and return to the place that was left.
    history.scrollRestoration = 'manual'
    const pop = (e: PopStateEvent) => {
      if (!e.isTrusted) return
      spot.current.set(key.current, scrollY); popped.current = true
      if (location.pathname === path.current || still() || !document.startViewTransition || (e as { hasUAVisualTransition?: boolean }).hasUAVisualTransition) return
      e.stopImmediatePropagation(); const root = document.documentElement; const way = turn(path.current, location.pathname); root.dataset.go = way === 'dive' || way === 'rise' ? way : (history.state?.idx ?? 0) >= idx.current ? 'next' : 'back'
      const t = document.startViewTransition(() => new Promise<void>((done) => { const end = setTimeout(done, 900); arrived.current = () => { clearTimeout(end); setTimeout(done, 20) }; dispatchEvent(new PopStateEvent('popstate', { state: e.state })) }))
      t.finished.finally(() => { delete root.dataset.go }).catch(() => {}); t.ready.catch(() => {})
    }
    onPop = pop
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || a.getAttribute('href')!.startsWith('#')) return
      e.preventDefault(); e.stopPropagation(); go(a.href, a)
    }
    const near = (e: Event) => { const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null; if (a && a.origin === location.origin) load(a.pathname) }
    const app = document.getElementById('root')!
    app.addEventListener('click', click, true); app.addEventListener('pointerover', near, { passive: true })
    return () => { onPop = null; app.removeEventListener('click', click, true); app.removeEventListener('pointerover', near) }
  }, [nav])
}
