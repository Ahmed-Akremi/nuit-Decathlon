import fs from 'node:fs'

const BASE = 'http://127.0.0.1:9222'
const APP = 'http://localhost:4173'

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

const expr = `(() => {
  const vw = innerWidth;
  const path = (el) => {
    const parts = [];
    let n = el;
    while (n && n.tagName !== 'HTML' && parts.length < 6) {
      let s = n.tagName.toLowerCase();
      if (n.id) s += '#' + n.id;
      else if (typeof n.className === 'string' && n.className.trim()) s += '.' + n.className.trim().split(/\\s+/).slice(0,3).join('.');
      parts.unshift(s);
      n = n.parentElement;
    }
    return parts.join(' > ');
  };
  const bad = [];
  document.querySelectorAll('body *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed' || cs.position === 'absolute') return;
    if (el.closest('.product-rail, .cart-drawer, .search-overlay, .modal-backdrop, .drawer-backdrop')) return;
    if (r.right > vw + 1.5) bad.push({ path: path(el), text: el.textContent.trim().replace(/\\s+/g,' ').slice(0,60), left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width) });
  });
  return bad;
})()`

const t = await target()
const { ws, send } = await connect(t.webSocketDebuggerUrl)
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
await send('Page.navigate', { url: `${APP}/#/profile` })
await sleep(2500)
await send('Runtime.evaluate', { expression: `document.querySelector('.profile-tab-content') && window.scrollTo(0, 1400)` })
await sleep(400)
const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true })
console.log(JSON.stringify(r.result.value, null, 2))
await send('Page.close'); ws.close()
