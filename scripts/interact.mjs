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
    const evs = []
    ws.onopen = () => resolve({ ws, send, evs })
    ws.onerror = reject
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && pending.has(msg.id)) {
        const p = pending.get(msg.id)
        pending.delete(msg.id)
        msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result)
      } else if (msg.method) evs.push(msg)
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
const { ws, send, evs } = await connect(t.webSocketDebuggerUrl)
await send('Page.enable')
await send('Runtime.enable')
await send('Log.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 950, deviceScaleFactor: 1, mobile: false })

const HELPERS = `
window.T = {
  norm(s){ return (s || '').replace(/\\s+/g, ' ').trim(); },
  all(sel){ return [...document.querySelectorAll(sel)]; },
  text(sel){ const e = document.querySelector(sel); return e ? this.norm(e.textContent) : null; },
  find(sel, txt, exact){ const t = txt.toLowerCase(); return this.all(sel).find(e => { const s = this.norm(e.textContent).toLowerCase(); return exact ? s === t : s.includes(t); }); },
  click(sel, txt){ const e = txt ? this.find(sel, txt) : document.querySelector(sel); if (!e) return 'NOT_FOUND:' + (txt || sel); e.click(); return 'OK'; },
  type(sel, val, txt){ const e = txt ? this.find(sel, txt) : document.querySelector(sel); if (!e) return 'NOT_FOUND'; const d = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value'); d.set.call(e, val); e.dispatchEvent(new Event('input', { bubbles: true })); return 'OK'; },
  typeArea(sel, val, txt){ const e = txt ? this.find(sel, txt) : document.querySelector(sel); if (!e) return 'NOT_FOUND'; const d = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value'); d.set.call(e, val); e.dispatchEvent(new Event('input', { bubbles: true })); return 'OK'; },
  count(sel){ return document.querySelectorAll(sel).length; },
  hash(){ return location.hash; },
  visible(sel){ const e = document.querySelector(sel); if (!e) return false; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; },
};
'ok'
`

const steps = []
const results = []

async function evaluate(expression, { awaitPromise = true } = {}) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true })
  if (r.exceptionDetails) return { error: r.exceptionDetails.exception?.description || r.exceptionDetails.text }
  return { value: r.result.value }
}

async function step(name, expression, check, wait = 350) {
  const r = await evaluate(expression)
  await sleep(wait)
  let pass = false
  let detail = ''
  if (r.error) {
    detail = 'EVAL ERROR: ' + r.error.split('\n')[0]
  } else {
    try {
      const res = check ? check(r.value) : { pass: true, detail: String(r.value) }
      pass = res.pass
      detail = res.detail ?? String(r.value)
    } catch (e) {
      detail = 'CHECK THREW: ' + e.message
    }
  }
  results.push({ name, pass, detail, value: r.value })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}  ${detail ? '— ' + String(detail).slice(0, 160) : ''}`)
}

const is = (v) => ({ pass: Boolean(v), detail: JSON.stringify(v)?.slice(0, 150) })

await send('Page.navigate', { url: `${APP}/#/` })
await sleep(2500)
await evaluate(HELPERS)

await step('home h1 contains exact headline', `T.norm(document.querySelector('.hero-copy h1').innerText)`, (v) => ({
  pass: v === 'Your Body. Your Sport. Your Perfect Fit.',
  detail: v,
}))
await step('home subtitle exact', `document.querySelector('.hero-subtitle') && T.norm(document.querySelector('.hero-subtitle').textContent)`, (v) => ({
  pass: v === 'Discover a smarter way to choose sports equipment with your personalized digital twin.',
  detail: v,
}))
await step('hero primary CTA label', `T.text('.hero-actions .btn-primary')`, (v) => ({ pass: /Create My Digital Twin/i.test(v || ''), detail: v }))
await step('hero secondary CTA label', `T.text('.hero-actions .btn-outline')`, (v) => ({ pass: /Explore Products/i.test(v || ''), detail: v }))
await step('nav links count 5 desktop', `T.count('.desktop-nav .nav-link')`, (v) => ({ pass: v === 5, detail: v }))
await step('click primary → twin', `T.click('.hero-actions .btn-primary'); 'clicked'`, () => ({ pass: true }))
await step('twin route rendered', `T.hash() + '|' + T.visible('.twin-wizard') + '|' + T.visible('.twin-stage-card')`, (v) => {
  const [h, wiz, stage] = v.split('|')
  return { pass: h === '#/twin' && wiz === 'true' && stage === 'true', detail: v }
})
await step('twin h1 exists', `T.text('.page-hero h1')`, (v) => ({ pass: Boolean(v), detail: v }))
await step('twin scan starts', `T.click('.smart-scan-card'); 'clicked'`, () => ({ pass: true }), 200)
await step('scan completes', `T.count('.scan-overlay')`, (v) => ({ pass: v === 0, detail: 'overlay count ' + v }), 2200)
await step('twin next step → sport', `T.click('button', 'Continue'); 'clicked'`, () => ({ pass: true }))
await step('sport step visible', `T.count('.sport-choice-card') + '|' + T.count('.goal-chip')`, (v) => ({ pass: v.split('|')[0] > 0, detail: v }))
await step('pick cycling + goal', `T.click('.sport-choice-card', 'Cycling'); T.click('.goal-chip', 'Endurance'); 'ok'`, () => ({ pass: true }))
await step('twin next → fit style', `T.click('button', 'Continue'); 'ok'`, () => ({ pass: true }))
await step('fit style visible', `T.count('.fit-choice-card') + '|' + T.count('.flex-chip')`, (v) => ({ pass: v.split('|')[0] > 0, detail: v }))
await step('create twin', `T.click('button', 'Create my twin'); 'ok'`, () => ({ pass: true }), 900)
await step('twin completed view', `T.visible('.twin-complete') + '|' + T.text('.twin-complete h2')`, (v) => ({ pass: v.split('|')[0] === 'true', detail: v }))

await step('go try-on via completed CTA', `T.click('a', 'Try on your first look'); 'ok'`, () => ({ pass: true }))
await step('try-on rendered', `T.hash() + '|' + T.visible('.studio-stage') + '|' + T.count('.wear-option')`, (v) => {
  const [h, stage, opts] = v.split('|')
  return { pass: h === '#/try-on' && stage === 'true' && Number(opts) > 0, detail: v }
})
await step('try-on second top option', `T.all('.wear-option')[1].click(); 'ok'`, () => ({ pass: true }))
await step('try-on colour swatch', `document.querySelector('[aria-label^="Top colour"]') && document.querySelector('[aria-label^="Top colour"]').click(); 'ok'`, () => ({ pass: true }))
await step('try-on bottoms tab', `T.click('.tryon-tabs button, .studio-tabs button', 'Bottoms'); 'ok'`, (v) => ({ pass: v === 'OK', detail: v }))
await step('try-on bottoms options', `T.count('.wear-option')`, (v) => ({ pass: v > 0, detail: v }))
await step('try-on shoes tab', `T.click('button', 'Shoes'); 'ok'`, () => ({ pass: true }))
await step('try-on shoes options', `T.count('.wear-option')`, (v) => ({ pass: v > 0, detail: v }))
await step('add look to bag', `T.click('button', 'Add look to bag'); 'ok'`, () => ({ pass: true }), 700)
await step('cart opened with items', `T.visible('.cart-drawer') + '|' + T.count('.cart-item')`, (v) => ({ pass: v.split('|')[0] === 'true' && Number(v.split('|')[1]) > 0, detail: v }))
await step('close cart', `T.click('.cart-header .icon-btn'); 'ok'`, () => ({ pass: true }), 600)
await step('save look', `T.click('button', 'Save this look') || T.click('button', 'Save look'); 'ok'`, () => ({ pass: true }), 500)
await step('saved look note', `T.count('.saved-look-note')`, (v) => ({ pass: v > 0, detail: v }))

await step('go bike fit', `T.click('a[href="#/bike-fit"]') || (location.hash = '/bike-fit'); 'ok'`, () => ({ pass: true }), 1200)
await step('bikefit rendered', `T.hash() + '|' + T.visible('.bikefit-studio')`, (v) => ({ pass: v === '#/bike-fit|true', detail: v }))
await step('read frame rec', `T.text('.bikeframe-hero strong') + '|' + T.text('.bikeframe-hero small')`, (v) => ({ pass: Boolean(v.split('|')[0]), detail: v }))
await step('change inseam range', `(() => { const el = document.querySelector('input[aria-label^="Inseam"]'); const d = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value'); d.set.call(el, '90'); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return 'ok'; })()`, () => ({ pass: true }))
await step('frame rec updated', `T.text('.bikeframe-hero strong') + '|' + T.text('.bikeframe-hero small')`, (v) => ({ pass: Boolean(v), detail: v }))
await step('flexibility change', `T.click('button', 'High'); 'ok'`, () => ({ pass: true }))
await step('open booking modal', `T.click('button', 'Book a free fit session'); 'ok'`, () => ({ pass: true }))
await step('booking modal open', `T.visible('.booking-modal') + '|' + T.count('.booking-slots button')`, (v) => ({ pass: v.split('|')[0] === 'true' && Number(v.split('|')[1]) > 0, detail: v }))
await step('select slot & confirm', `T.all('.booking-slots button')[1].click(); 'ok'`, () => ({ pass: true }))
await step('confirm booking', `T.click('button', 'Confirm'); 'ok'`, () => ({ pass: true }), 700)
await step('booking success', `T.visible('.booking-success')`, (v) => ({ pass: v === true, detail: v }))
await step('view booking in profile', `T.click('button', 'View in my profile'); 'ok'`, () => ({ pass: true }), 900)
await step('profile shows booking', `T.hash() + '|' + T.count('.next-session-date')`, (v) => ({ pass: v.split('|')[0] === '#/profile' && Number(v.split('|')[1]) > 0, detail: v }))

for (const tab of ['My Twin', 'Wishlist', 'Orders', 'Saved Looks', 'Settings', 'Overview']) {
  await step(`profile tab ${tab}`, `T.click('.profile-tabs button', '${tab}'); 'ok'`, () => ({ pass: true }), 500)
  await step(`profile tab content ${tab}`, `T.count('.profile-tab-content') + '|' + T.text('.profile-tab-content h2')`, (v) => ({ pass: Number(v.split('|')[0]) === 1, detail: v }))
}

await step('open edit profile', `T.click('button', 'Edit profile'); 'ok'`, () => ({ pass: true }))
await step('edit modal open', `T.visible('.edit-profile-modal')`, (v) => ({ pass: v === true, detail: v }))
await step('change name', `T.type('.edit-profile-form input', 'Jordan Lee'); 'ok'`, () => ({ pass: true }))
await step('save profile', `T.click('.edit-profile-modal .btn', 'Save'); 'ok'`, () => ({ pass: true }), 600)
await step('name updated', `T.text('.profile-name-row h1')`, (v) => ({ pass: v === 'Jordan Lee', detail: v }))

await step('go products (hash)', `location.hash = '/products'; 'ok'`, () => ({ pass: true }), 1200)
await step('products rendered', `T.count('.products-grid .product-card')`, (v) => ({ pass: v >= 8, detail: v }))
await step('filter running', `T.click('.filter-list button', 'Running') || T.click('.filters button', 'Running'); 'ok'`, () => ({ pass: true }), 600)
await step('grid after filter', `T.count('.products-grid .product-card')`, (v) => ({ pass: v > 0, detail: v }))
await step('reset category all', `T.click('.filter-list button', 'All gear') || T.click('.filters button', 'All'); 'ok'`, () => ({ pass: true }), 600)
await step('sort price low', `(() => { const s = document.querySelector('.products-toolbar select'); if (!s) return 'NO_SELECT'; const d = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value'); d.set.call(s, 'price-asc'); s.dispatchEvent(new Event('change', { bubbles: true })); return 'ok'; })()`, (v) => ({ pass: v === 'ok', detail: v }))
await step('first price after sort', `T.text('.products-grid .product-card .product-price strong')`, (v) => ({ pass: Boolean(v), detail: v }))
await step('wishlist toggle first', `(() => { const b = document.querySelector('.products-grid .wishlist-btn'); const before = b.getAttribute('aria-label'); b.click(); return before; })()`, () => ({ pass: true }), 500)
await step('wishlist label changed', `document.querySelector('.products-grid .wishlist-btn').getAttribute('aria-label')`, (v) => ({ pass: /Remove/.test(v), detail: v }))
await step('quick view first', `T.click('.products-grid .quick-add'); 'ok'`, () => ({ pass: true }), 600)
await step('quickview open', `T.visible('.quickview-modal') + '|' + T.text('#quickview-title')`, (v) => ({ pass: v.startsWith('true|'), detail: v }))
await step('quickview add to bag', `T.click('.quickview-modal button', 'Add to bag'); 'ok'`, () => ({ pass: true }), 700)
await step('cart open item', `T.visible('.cart-drawer') + '|' + T.count('.cart-item')`, (v) => ({ pass: v.split('|')[0] === 'true' && Number(v.split('|')[1]) > 0, detail: v }))
await step('apply promo SMART10', `T.type('.cart-promo input', 'SMART10'); T.click('.cart-promo button', 'Apply'); 'ok'`, () => ({ pass: true }), 500)
await step('discount row shown', `T.count('.cart-summary .discount')`, (v) => ({ pass: v === 1, detail: v }))
await step('checkout', `T.click('.cart-drawer button', 'Checkout'); 'ok'`, () => ({ pass: true }), 500)
await step('checkout form visible', `T.visible('.checkout-form')`, (v) => ({ pass: v === true, detail: v }))
await step('place order', `T.click('.checkout-form button', 'Place order'); 'ok'`, () => ({ pass: true }), 900)
await step('order success', `T.text('.checkout-success h3') + '|' + T.text('.checkout-success .eyebrow')`, (v) => ({ pass: /on its way/i.test(v), detail: v }))
await step('track order → profile', `T.click('.checkout-success button', 'Track your order'); 'ok'`, () => ({ pass: true }), 900)
await step('profile orders tab', `T.click('.profile-tabs button', 'Orders'); 'ok'`, () => ({ pass: true }), 500)
await step('new processing order present', `T.count('.order-card') + '|' + T.count('.order-status.processing')`, (v) => ({ pass: Number(v.split('|')[1]) > 0, detail: v }))
await step('open tracking modal', `T.click('.order-card-actions button', 'Track'); 'ok'`, () => ({ pass: true }), 600)
await step('tracking modal open', `T.visible('.tracking-modal') + '|' + T.count('.tracking-step')`, (v) => ({ pass: v.split('|')[0] === 'true' && Number(v.split('|')[1]) > 0, detail: v }))
await step('close tracking', `T.click('.tracking-modal .btn', 'Close'); 'ok'`, () => ({ pass: true }), 400)

await step('go stylist', `location.hash = '/stylist'; 'ok'`, () => ({ pass: true }), 1500)
await step('stylist rendered', `T.visible('.stylist-chat') + '|' + T.count('.message-row')`, (v) => ({ pass: v.split('|')[0] === 'true' && Number(v.split('|')[1]) > 0, detail: v }))
await step('type prompt', `T.type('.stylist-input-bar input, .stylist-input-bar textarea', 'I need a kit for a rainy 10k'); 'ok'`, (v) => ({ pass: v === 'ok', detail: v }))
await step('send prompt', `T.click('.stylist-input-bar button[type="submit"]'); 'ok'`, () => ({ pass: true }), 400)
await step('message added', `T.count('.message-row')`, (v) => ({ pass: v >= 3, detail: v }))
await step('await reply', `T.count('.message-row')`, (v) => ({ pass: v >= 4, detail: v }), 2000)
await step('quick reply works', `T.all('.chat-quick-replies button')[0] && T.all('.chat-quick-replies button')[0].click(); 'ok'`, () => ({ pass: true }), 1500)

await step('go home', `location.hash = '/'; 'ok'`, () => ({ pass: true }), 1500)
await step('home sections', `['.hero-section','.how-section','.category-section','.tryon-showcase-section','.bike-section','.stylist-section','.sustainability-section','.final-cta-section'].map(s => s + ':' + (document.querySelector(s) ? '1' : '0')).join(' ')`, (v) => ({ pass: !/ :0/.test(v), detail: v }))
await step('recommendation tabs', `T.click('[role="tab"]', 'Run ready'); 'ok'`, () => ({ pass: true }), 500)
await step('rail has products', `T.count('.product-rail .product-card')`, (v) => ({ pass: v > 0, detail: v }))
await step('rail next arrow', `T.click('.rail-arrow[aria-label="Next products"]'); 'ok'`, () => ({ pass: true }), 600)
await step('trade-in open', `T.click('button', 'Estimate my trade-in'); 'ok'`, () => ({ pass: true }), 500)
await step('trade-in estimate', `T.text('.trade-in-estimate strong') || T.count('.trade-in-modal')`, (v) => ({ pass: Boolean(v), detail: v }))
await step('newsletter invalid', `T.type('#newsletter-email', 'nope'); T.click('.newsletter-form button'); 'ok'`, () => ({ pass: true }), 500)
await step('toast shown', `T.count('.toast')`, (v) => ({ pass: v === 1, detail: v }))
await step('newsletter valid', `T.type('#newsletter-email', 'a@b.com'); T.click('.newsletter-form button'); 'ok'`, () => ({ pass: true }), 500)
await step('newsletter success', `T.count('.newsletter-success')`, (v) => ({ pass: v === 1, detail: v }))
await step('footer policy modal', `T.click('.footer-bottom button', 'Privacy'); 'ok'`, () => ({ pass: true }), 500)
await step('policy modal open', `T.visible('.policy-modal')`, (v) => ({ pass: v === true, detail: v }))
await step('close policy', `T.click('.policy-modal .btn', 'Close'); 'ok'`, () => ({ pass: true }), 400)

fs.writeFileSync('.shots/interact.json', JSON.stringify(results, null, 2))
const fails = results.filter((r) => !r.pass)
console.log(`\nTOTAL ${results.length}  PASS ${results.length - fails.length}  FAIL ${fails.length}`)
fails.forEach((f) => console.log('FAILED:', f.name, '::', f.detail))
const errs = evs.filter((m) => m.method === 'Runtime.exceptionThrown').map((m) => m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)
console.log('RUNTIME EXCEPTIONS:', errs.length ? errs.join('\n') : 'none')
await send('Page.close')
ws.close()
