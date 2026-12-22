import type { Plate } from './plates'

const FRAG = `#version 300 es
precision highp float; uniform vec3 a0,b0,c0,a1,b1,c1; uniform vec2 R; uniform float K,T,D; out vec4 o;
vec3 wash(vec3 a,vec3 b,vec3 c,vec2 p){ float d=clamp(dot(p-.5,vec2(.42,-.91))*.85+.5,0.,1.); vec2 q=(p-vec2(.7+.05*sin(T*.21),.62+.05*cos(T*.17)))/vec2(.72,.95); vec2 r=(p-vec2(.08+.05*cos(T*.19),-.05))/vec2(.6,.5); vec3 v=mix(a,b,d); v=mix(v,b,.35*exp(-dot(r,r)*2.2)); return mix(v,c,.94*exp(-dot(q,q)*3.1)); }
void main(){ vec2 f=gl_FragCoord.xy,p=f/R; float s=13.*D; mat2 M=mat2(.7071,-.7071,.7071,.7071); vec2 g=M*f/s, at=(floor(g)+.5)*s*M; vec2 u=at/R; float x=u.x+.16*(u.y-.5)+.03*sin(u.y*7.+K*5.), front=mix(-.12,1.52,K), cov=clamp((front-x)/.34,0.,1.);
  float r=length(fract(g)-.5), rad=cov*cov*(3.-2.*cov)*.76, e=1.2/s, m=cov<=0.?0.:cov>=1.?1.:1.-smoothstep(rad-e,rad+e,r); vec3 v=mix(wash(a0,b0,c0,p),wash(a1,b1,c1,p),m); float n=fract(sin(dot(f,vec2(12.9898,78.233)))*43758.5453); o=vec4(v+(n-.5)/170.,1.); }`
const VERT = `#version 300 es
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)

/** Paints the page behind the beads. One shape's colors sweep over the last as a front of growing dots. */
export function ground(cv: HTMLCanvasElement, plates: Plate[]) {
  const g = cv.getContext('webgl2', { antialias: false, alpha: false }); if (!g) return null
  const p = g.createProgram()!; for (const [t, src] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) { const s = g.createShader(t)!; g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s) }
  g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return null
  g.useProgram(p); const at = Object.fromEntries(['a0', 'b0', 'c0', 'a1', 'b1', 'c1', 'R', 'K', 'T', 'D'].map((n) => [n, g.getUniformLocation(p, n)])), D = Math.min(1.5, devicePixelRatio || 1); let w = 0, h = 0, pair = ''
  const size = new ResizeObserver(([e]) => { w = Math.round(e.contentRect.width * D); h = Math.round(e.contentRect.height * D) }); size.observe(cv); w = Math.round(cv.clientWidth * D); h = Math.round(cv.clientHeight * D); g.uniform1f(at.D, D)
  const paint = (i: number, j: number, k: number, t: number) => {
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; g.viewport(0, 0, w, h); g.uniform2f(at.R, w, h) }
    if (pair !== `${i} ${j}`) { pair = `${i} ${j}`; [i, j].forEach((n, q) => plates[n].bg.forEach((c, l) => g.uniform3fv(at['abc'[l] + q], rgb(c)))) }
    g.uniform1f(at.K, k); g.uniform1f(at.T, t); g.drawArrays(g.TRIANGLES, 0, 3)
  }
  paint(0, Math.min(1, plates.length - 1), 0, 0)
  return Object.assign(paint, { free: () => { size.disconnect() } })
}
