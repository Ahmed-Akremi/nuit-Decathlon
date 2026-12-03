import fs from 'node:fs'

const BASE = 'http://127.0.0.1:9222'
const APP = process.env.APP_URL || 'http://localhost:4173'
const WIDTH = Number(process.env.W || 1440)
const HEIGHT = Number(process.env.H || 900)
const TAG = process.env.TAG || 'd'
const STEP = Number(process.env.STEP || 880)

const route = process.argv[2] || '/'
const forceY = process.argv[3] ? Number(process.argv[3]) : null

async function target() {
  const res = await fetch(`${BASE}/json/new?about:blank`, { method: 'PUT' })
  return res.json()
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    let id = 0
    const pending = new Map()
    ws.onopen = () => resolve({ ws, send })
    ws.onerror = reject
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && pending.has(msg.id)) {
        const p = pending.get(msg.id)
        pending.delete(msg.id)
        msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result)
      }
    }
    function send(method, params = {}) {
      const mid = ++id
      ws.send(JSON.stringify({ id: mid, method, params }))
      return new Promise((r, j) => pending.set(mid, { resolve: r, reject: j }))
    }
  })
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const t = await target()
const { ws, send } = await connect(t.webSocketDebuggerUrl)
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: TAG === 'mobile' })
await send('Page.navigate', { url: `${APP}/#${route}` })
await sleep(4000)

const m = await send('Runtime.evaluate', {
  expression: `(async () => {
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y < h; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 80)); }
    return h;
  })()`,
  awaitPromise: true,
  returnByValue: true,
})
await sleep(600)
const total = m.result.value
const ys = forceY !== null ? [forceY] : Array.from({ length: Math.ceil(total / STEP) }, (_, i) => i * STEP)
const name = route.replace(/[/?=]+/g, '_') || '_home'
for (const y of ys) {
  if (y >= total) break
  await send('Runtime.evaluate', { expression: `window.scrollTo(0, ${y})` })
  await sleep(450)
  const shot = await send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(`.shots/${TAG}${name}-${String(y).padStart(5, '0')}.png`, Buffer.from(shot.data, 'base64'))
}
console.log(name, 'total', total, 'slices', ys.length)
await send('Page.close')
ws.close()
