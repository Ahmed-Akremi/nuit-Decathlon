import fs from 'node:fs'

const BASE = 'http://127.0.0.1:9222'
const APP = 'http://localhost:4173'
const routes = process.argv.slice(2)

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

const AUDIT = `(() => {
  const vw = window.innerWidth;
  const doc = document.documentElement;
  const out = { vw, scrollWidth: doc.scrollWidth, docHeight: doc.scrollHeight };

  out.overflowing = [];
  const seen = new Set();
  document.querySelectorAll('body *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    if (r.right > vw + 1.5 || r.left < -1.5) {
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed') return;
      // ignore intentionally clipped children
      let p = el.parentElement, clipped = false;
      while (p && p !== document.body) {
        const pcs = getComputedStyle(p);
        if (/(hidden|clip)/.test(pcs.overflowX) || /(hidden|clip)/.test(pcs.overflow)) { clipped = true; break; }
        p = p.parentElement;
      }
      if (clipped) return;
      const key = el.tagName + '.' + (el.className && typeof el.className === 'string' ? el.className.split(' ').slice(0,3).join('.') : '');
      if (seen.has(key)) return;
      seen.add(key);
      out.overflowing.push({ key, left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width) });
    }
  });

  out.brokenImages = [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src);
  out.emptyButtons = [...document.querySelectorAll('button')].filter((b) => !b.textContent.trim() && !b.getAttribute('aria-label') && !b.querySelector('img,svg')).length;
  out.hashLinks = [...document.querySelectorAll('a[href="#"], a:not([href])')].map((a) => a.textContent.trim().slice(0, 40));
  out.h1 = [...document.querySelectorAll('h1')].map((h) => h.textContent.trim());
  out.smallText = [...document.querySelectorAll('p,span,small,li')].filter((el) => {
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize);
    return fs < 8.5 && el.textContent.trim().length > 12 && el.offsetParent !== null;
  }).length;
  // text that is clipped by its own box
  out.clipped = [...document.querySelectorAll('h1,h2,h3,h4,p,span,strong,button,a')].filter((el) => {
    const cs = getComputedStyle(el);
    return cs.overflow === 'hidden' && cs.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 2 && el.clientHeight < 40;
  }).slice(0, 12).map((el) => el.tagName + '.' + (typeof el.className === 'string' ? el.className.split(' ')[0] : '') + ' :: ' + el.textContent.trim().slice(0, 40));
  return out;
})()`

const widths = [
  { name: '1440', w: 1440, h: 900 },
  { name: '1024', w: 1024, h: 820 },
  { name: '768', w: 768, h: 900 },
  { name: '390', w: 390, h: 844 },
]

const t = await target()
const { ws, send } = await connect(t.webSocketDebuggerUrl)
await send('Page.enable')
await send('Runtime.enable')

const report = []
for (const route of routes) {
  for (const vp of widths) {
    await send('Emulation.setDeviceMetricsOverride', { width: vp.w, height: vp.h, deviceScaleFactor: 1, mobile: vp.w < 500 })
    await send('Page.navigate', { url: `${APP}/#${route}` })
    await sleep(1800)
    await send('Runtime.evaluate', {
      expression: `(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 900) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } window.scrollTo(0,0); })()`,
      awaitPromise: true,
    })
    await sleep(400)
    const r = await send('Runtime.evaluate', { expression: AUDIT, returnByValue: true })
    report.push({ route, vp: vp.name, ...r.result.value })
  }
}
console.log(JSON.stringify(report, null, 2))
fs.writeFileSync('.shots/audit.json', JSON.stringify(report, null, 2))
await send('Page.close')
ws.close()
