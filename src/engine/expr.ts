/** A small safe expression parser: "sin(x) * y^2 - 1" -> (x, y) => number. No eval. */
type Fn = (x: number, y: number) => number
const FUNCS: Record<string, (v: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, log: Math.log, ln: Math.log, sqrt: Math.sqrt, abs: Math.abs, tanh: Math.tanh,
}
export function parseExpr(src: string): Fn {
  const toks = src.toLowerCase().match(/\d*\.\d+|\d+|[a-z]+|\S/g) ?? []
  let i = 0
  const fail = (m: string): never => { throw new Error(m) }
  const expect = (t: string) => { if (toks[i++] !== t) fail(`Expected "${t}"`) }
  function sum(): Fn {
    let l = product()
    while (toks[i] === '+' || toks[i] === '-') {
      const op = toks[i++], a = l, b = product()
      l = op === '+' ? (x, y) => a(x, y) + b(x, y) : (x, y) => a(x, y) - b(x, y)
    }
    return l
  }
  function product(): Fn {
    let l = unary()
    for (;;) {
      const t = toks[i]
      const implicit = t !== undefined && /^[a-z0-9.(]/.test(t)
      if (t !== '*' && t !== '/' && !implicit) return l
      if (!implicit) i++
      const a = l, b = unary()
      l = t === '/' ? (x, y) => a(x, y) / b(x, y) : (x, y) => a(x, y) * b(x, y)
    }
  }
  function unary(): Fn {
    if (toks[i] === '-') { i++; const a = unary(); return (x, y) => -a(x, y) }
    if (toks[i] === '+') { i++; return unary() }
    const base = atom()
    if (toks[i] === '^') { i++; const e = unary(); return (x, y) => Math.pow(base(x, y), e(x, y)) }
    return base
  }
  function atom(): Fn {
    const t = toks[i++]
    if (t === undefined) return fail('The expression ends too early')
    if (/^[\d.]/.test(t)) { const v = parseFloat(t); return Number.isNaN(v) ? fail(`Unexpected "${t}"`) : () => v }
    if (t === 'x') return (x) => x
    if (t === 'y') return (_, y) => y
    if (t === 'pi') return () => Math.PI
    if (t === 'e') return () => Math.E
    if (t === '(') { const e = sum(); expect(')'); return e }
    if (Object.hasOwn(FUNCS, t)) { expect('('); const e = sum(); expect(')'); const f = FUNCS[t]; return (x, y) => f(e(x, y)) }
    return fail(`Unknown symbol "${t}"`)
  }
  const f = sum()
  if (i < toks.length) fail(`Unexpected "${toks[i]}"`)
  return f
}
