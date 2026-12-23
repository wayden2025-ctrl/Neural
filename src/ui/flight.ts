/** Shared by the page changes and the 3D openings: while `on`, the camera flies into its scene. */
export const flight = { on: false }
/** A lab bench or a walkthrough: the page you reach by pressing Start. */
export const inside = (path: string) => /^\/(labs|learn)\/[^/]+\/(play|start)\/?$/.test(path)
const ORDER = ['/', '/explore', '/learn', '/labs', '/research']
const rank = (p: string) => ORDER.indexOf('/' + p.split('/')[1]) * 10 + (p.split('/').length > 2 ? 5 : 0)
/** How a page change should move: into a scene, back out of it, or sideways. */
export function turn(from: string, to: string): 'dive' | 'rise' | 'next' | 'back' {
  if (inside(to)) return 'dive'
  if (inside(from) && to === from.replace(/\/(play|start)\/?$/, '')) return 'rise'
  return rank(to) >= rank(from) ? 'next' : 'back'
}
