import fs from 'node:fs'
const BASE = 'http://127.0.0.1:9222'
const APP = 'http://localhost:4173'
async function target() { const r = await fetch(`${BASE}/json/new?about:blank`, { method: 'PUT' }); return r.json() }
function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url); let id = 0; const pending = new Map()
    ws.onopen = () => resolve({ ws, send })
    ws.onerror = reject
    ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result) } }
    function send(method, params = {}) { const mid = ++id; ws.send(JSON.stringify({ id: mid, method, params })); return new Promise((r, j) => pending.set(mid, { resolve: r, reject: j })) }
  })
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const t = await target(); const { ws, send } = await connect(t.webSocketDebuggerUrl)
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: `${APP}/#/twin` }); await sleep(2200)
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); return r.exceptionDetails ? { err: r.exceptionDetails.exception?.description } : r.result.value }
await ev(`localStorage.removeItem('decathlon-smart-twin-v1'); location.reload()`)
await sleep(2200)

console.log('scan button exists', await ev(`!!document.querySelector('.smart-scan-card')`))
await ev(`document.querySelector('.smart-scan-card').click(); 'ok'`)
for (let i = 0; i < 12; i++) {
  await sleep(400)
  console.log('t+' + ((i + 1) * 0.4).toFixed(1) + 's overlay=', await ev(`document.querySelectorAll('.scan-overlay').length + '|' + (document.querySelector('.smart-scan-card strong')||{}).textContent`))
}

// go to step 2
await ev(`[...document.querySelectorAll('.wizard-footer .btn')].find(b=>b.textContent.includes('Continue')).click(); 'ok'`)
await sleep(600)
console.log('goals', await ev(`[...document.querySelectorAll('.goal-chips button')].map(b=>b.textContent)`))
console.log('sports', await ev(`[...document.querySelectorAll('.sport-choice')].map(b=>b.textContent.trim())`))
console.log('click cycling', await ev(`(()=>{const b=[...document.querySelectorAll('.sport-choice')].find(b=>b.textContent.includes('Cycling')); if(!b) return 'missing'; b.click(); return b.className})()`))
await sleep(400)
console.log('sport class', await ev(`document.querySelector('.sport-choice.is-active') && document.querySelector('.sport-choice.is-active').textContent.trim()`))
console.log('click goal', await ev(`(()=>{const b=[...document.querySelectorAll('.goal-chips button')].find(b=>b.textContent.includes('Get faster')); if(!b) return 'missing'; b.click(); return b.textContent})()`))
await sleep(300)
console.log('goal active', await ev(`document.querySelector('.goal-chips .is-active') && document.querySelector('.goal-chips .is-active').textContent`))
console.log('insight', await ev(`document.querySelector('.wizard-insight p').textContent`))
await ev(`[...document.querySelectorAll('.wizard-footer .btn')].find(b=>b.textContent.includes('Continue')).click(); 'ok'`)
await sleep(600)
console.log('fits', await ev(`[...document.querySelectorAll('.fit-choice')].map(b=>b.textContent.trim())`))
console.log('click slim', await ev(`(()=>{const b=[...document.querySelectorAll('.fit-choice')].find(b=>b.textContent.includes('Slim')); if(!b) return 'missing'; b.click(); return b.className})()`))
await sleep(400)
console.log('fit active', await ev(`document.querySelector('.fit-choice.is-active') && document.querySelector('.fit-choice.is-active').textContent.trim()`))
console.log('preview', await ev(`document.querySelector('.style-preview strong').textContent`))
await send('Page.close'); ws.close()
