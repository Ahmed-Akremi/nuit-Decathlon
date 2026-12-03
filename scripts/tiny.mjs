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
const t = await target()
const { ws, send } = await connect(t.webSocketDebuggerUrl)
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 950, deviceScaleFactor: 1, mobile: false })
const routes = process.argv.slice(2)
const all = {}
for (const route of routes) {
  await send('Page.navigate', { url: `${APP}/#${route}` })
  await sleep(2000)
  await send('Runtime.evaluate', { expression: `(async()=>{const h=document.documentElement.scrollHeight; for(let y=0;y<h;y+=800){scrollTo(0,y);await new Promise(r=>setTimeout(r,30));} scrollTo(0,0);})()`, awaitPromise: true })
  await sleep(500)
  const r = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const out = [];
      document.querySelectorAll('p,span,small,strong,button,a,li,label,em').forEach(el => {
        if (el.offsetParent === null) return;
        const txt = el.textContent.trim().replace(/\\s+/g,' ');
        if (txt.length < 20) return;
        if (el.querySelector('p,span,strong,small,a,button')) return;
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs >= 10.5) return;
        out.push({ cls: typeof el.className === 'string' ? el.className : '', tag: el.tagName, fs, len: txt.length, txt: txt.slice(0,70) });
      });
      return out;
    })()`,
  })
  all[route] = r.result.value
}
fs.writeFileSync('.shots/tiny.json', JSON.stringify(all, null, 2))
for (const [route, list] of Object.entries(all)) {
  console.log('\n## ' + route + ' (' + list.length + ')')
  const byCls = {}
  list.forEach(o => { const k = o.tag + '.' + o.cls; (byCls[k] ||= []).push(o) })
  Object.entries(byCls).sort((a,b)=>b[1].length-a[1].length).forEach(([k, arr]) => {
    console.log(`${String(arr.length).padStart(3)} x ${arr[0].fs}px  ${k}  :: ${arr[0].txt}`)
  })
}
await send('Page.close'); ws.close()
