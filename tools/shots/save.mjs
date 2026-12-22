import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const pub = fileURLToPath(new URL('../../public/', import.meta.url)), SAFE = /^[a-z0-9-]+$/; const runs = new Map()
const ff = (args) => spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['pipe', 'inherit', 'inherit'] }), ended = (p) => new Promise((r) => p.on('close', r))
createServer(async (q, s) => {
  s.setHeader('Access-Control-Allow-Origin', 'http://localhost:5178'); s.setHeader('Access-Control-Allow-Headers', '*'); if (q.method === 'OPTIONS') return s.end()
  const u = new URL(q.url, 'http://x'), id = u.searchParams.get('id') ?? '', b = []; for await (const c of q) b.push(c); const body = Buffer.concat(b)
  if (!SAFE.test(id)) { s.statusCode = 400; return s.end() }
  await mkdir(pub + 'labs', { recursive: true })
  if (u.pathname === '/start') runs.set(id, ff(['-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-an', '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', u.searchParams.get('crf') ?? '25', '-tune', 'animation', '-movflags', '+faststart', `${pub}labs/${id}.mp4`]))
  else if (u.pathname === '/frame') await new Promise((r) => runs.get(id).stdin.write(body, r))
  else if (u.pathname === '/end') { const p = runs.get(id), w = ended(p); p.stdin.end(); await w }
  else if (u.pathname === '/image') { const p = ff(['-f', 'image2pipe', '-i', '-', '-c:v', 'libwebp', '-quality', '86', '-compression_level', '6', '-frames:v', '1', `${pub}labs/${id}.webp`]), w = ended(p); p.stdin.end(body); await w }
  s.end('ok')
}).listen(5191, '127.0.0.1', () => console.log('ready'))
