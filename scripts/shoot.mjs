// Headless CDP screenshot + console error harness
import fs from 'node:fs'

const BASE = 'http://127.0.0.1:9222'
const APP = process.env.APP_URL || 'http://localhost:4173'
const WIDTH = Number(process.env.W || 1440)
const HEIGHT = Number(process.env.H || 1000)
const TAG = process.env.TAG || 'desktop'

const routes = process.argv.slice(2)

async function getWs() {
  const res = await fetch(`${BASE}/json/new?about:blank`, { method: 'PUT' })
  const target = await res.json()
  return target
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    let id = 0
    const pending = new Map()
    const listeners = []
    ws.onopen = () => resolve({ ws, send, on })
    ws.onerror = (e) => reject(e)
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && pending.has(msg.id)) {
        const { resolve: r, reject: j } = pending.get(msg.id)
        pending.delete(msg.id)
        msg.error ? j(new Error(msg.error.message)) : r(msg.result)
      } else if (msg.method) {
        listeners.forEach((l) => l(msg))
      }
    }
    function send(method, params = {}) {
      const mid = ++id
      ws.send(JSON.stringify({ id: mid, method, params }))
      return new Promise((r, j) => pending.set(mid, { resolve: r, reject: j }))
    }
    function on(fn) {
      listeners.push(fn)
    }
  })
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const target = await getWs()
const { ws, send, on } = await connect(target.webSocketDebuggerUrl)

const problems = []
on((msg) => {
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails
    problems.push(`EXCEPTION: ${d.exception?.description || d.text}`)
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    problems.push(`CONSOLE: ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`)
  }
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    problems.push(`LOG: ${msg.params.entry.text} ${msg.params.entry.url || ''}`)
  }
})

await send('Page.enable')
await send('Runtime.enable')
await send('Log.enable')
await send('Emulation.setDeviceMetricsOverride', {
  width: WIDTH,
  height: HEIGHT,
  deviceScaleFactor: 1,
  mobile: TAG === 'mobile',
})

const results = []
for (const route of routes) {
  problems.length = 0
  const url = `${APP}/#${route}`
  await send('Page.navigate', { url })
  await sleep(3500)
  // scroll through page to trigger reveal animations / lazily rendered sections
  const metrics = await send('Runtime.evaluate', {
    expression: `(async () => {
      const h = document.documentElement.scrollHeight;
      for (let y = 0; y < h; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 90)); }
      window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 500));
      return { h, sw: document.documentElement.scrollWidth, iw: window.innerWidth };
    })()`,
    awaitPromise: true,
    returnByValue: true,
  })
  await sleep(900)
  const dims = metrics.result.value
  const shot = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: WIDTH, height: Math.min(dims.h, 12000), scale: 1 },
  })
  const name = `${TAG}${route.replace(/[/?=]+/g, '_') || '_home'}`
  fs.writeFileSync(`.shots/${name}.png`, Buffer.from(shot.data, 'base64'))
  results.push({ route, height: dims.h, scrollWidth: dims.sw, inner: dims.iw, overflow: dims.sw > dims.iw + 1, problems: [...new Set(problems)] })
}

await send('Page.close')
ws.close()
console.log(JSON.stringify(results, null, 2))
