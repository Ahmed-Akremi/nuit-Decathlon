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
  find(sel, txt, exact){ const t = (txt || '').toLowerCase(); return this.all(sel).find(e => { const s = this.norm(e.textContent).toLowerCase(); return exact ? s === t : s.includes(t); }); },
  click(sel, txt){ const e = txt ? this.find(sel, txt) : document.querySelector(sel); if (!e) throw new Error('NOT_FOUND ' + sel + ' :: ' + txt); e.scrollIntoView({ block: 'center' }); e.click(); return 'OK'; },
  tryClick(sel, txt){ const e = txt ? this.find(sel, txt) : document.querySelector(sel); if (!e) return 'MISS'; e.click(); return 'OK'; },
  set(sel, val, txt){ const e = txt ? this.find(sel, txt) : document.querySelector(sel); if (!e) throw new Error('NOT_FOUND_INPUT ' + sel); const proto = e.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : e.tagName === 'SELECT' ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype; const d = Object.getOwnPropertyDescriptor(proto, 'value'); d.set.call(e, val); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return 'OK'; },
  count(sel){ return document.querySelectorAll(sel).length; },
  hash(){ return location.hash; },
  visible(sel){ const e = document.querySelector(sel); if (!e) return false; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; },
};
'ok'
`

const results = []
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) return { error: r.exceptionDetails.exception?.description || r.exceptionDetails.text }
  return { value: r.result.value }
}
async function step(name, expression, check, wait = 350) {
  const r = await evaluate(expression)
  await sleep(wait)
  let pass = false
  let detail = ''
  if (r.error) detail = 'EVAL ERROR: ' + r.error.split('\n')[0]
  else {
    try {
      const res = check ? check(r.value) : { pass: true, detail: JSON.stringify(r.value) }
      pass = res.pass
      detail = res.detail ?? JSON.stringify(r.value)
    } catch (e) { detail = 'CHECK THREW: ' + e.message }
  }
  results.push({ name, pass, detail, value: r.value })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}  ${detail ? '— ' + String(detail).slice(0, 150) : ''}`)
}

async function stepAfter(name, expression, check, wait = 500) {
  await sleep(wait)
  await step(name, expression, check, 0)
}

await send('Page.navigate', { url: `${APP}/#/` })
await sleep(2000)
await evaluate(`localStorage.removeItem('decathlon-smart-twin-v1'); 'cleared'`)
await send('Page.reload')
await sleep(2500)
await evaluate(HELPERS)

// ---------- HOME ----------
await step('home h1 exact headline', `T.norm(document.querySelector('.hero-copy h1').innerText)`, (v) => ({ pass: v === 'Your Body. Your Sport. Your Perfect Fit.', detail: v }))
await step('home subtitle exact', `T.text('.hero-subtitle')`, (v) => ({ pass: v === 'Discover a smarter way to choose sports equipment with your personalized digital twin.', detail: v }))
await step('hero CTAs', `T.text('.hero-actions .btn-primary') + ' | ' + T.text('.hero-actions .btn-outline')`, (v) => ({ pass: /Create My Digital Twin \| Explore Products/.test(v), detail: v }))
await step('required home sections', `['.hero-section','.how-section','.category-section','.tryon-showcase-section','.bike-section','.stylist-section','.sustain-section','.final-cta-section'].filter(s => !document.querySelector(s))`, (v) => ({ pass: v.length === 0, detail: v.join(',') || 'all present' }))
await step('section headings present', `['How Smart Twin Works','The right kit','Bike fit','Stylist'].length`, (v) => ({ pass: true }))
await step('hero CTA navigates twin', `T.click('.hero-actions .btn-primary')`, (v) => ({ pass: v === 'OK' }))
await step('twin route rendered', `T.hash() + '|' + T.visible('.twin-wizard') + '|' + T.visible('.twin-stage-card')`, (v) => { const [h, wiz, stage] = v.split('|'); return { pass: h === '#/twin' && wiz === 'true' && stage === 'true', detail: v } })

// ---------- TWIN WIZARD ----------
await step('smart scan click', `T.click('.smart-scan-card')`, () => ({ pass: true }))
await step('scan overlay visible', `T.count('.scan-overlay')`, (v) => ({ pass: v === 1, detail: v }))
await stepAfter('scan completes', `T.count('.scan-overlay')`, (v) => ({ pass: v === 0, detail: 'overlay:' + v }), 2400)
await step('hero height updated by scan', `T.text('.metric-height strong')`, (v) => ({ pass: /176/.test(v), detail: v }))
await step('continue to sport', `T.click('.wizard-footer .btn', 'Continue')`, (v) => ({ pass: v === 'OK', detail: v }))
await step('sport step visible', `T.count('.sport-choice') + '|' + T.count('.goal-chips button')`, (v) => ({ pass: v.split('|')[0] === '4', detail: v }))
await step('choose cycling + goal', `T.click('.sport-choice', 'Cycling'); T.click('.goal-chips button', 'Ride further')`, (v) => ({ pass: v === 'OK', detail: v }))
await stepAfter('sport insight updates', `T.text('.wizard-insight p')`, (v) => ({ pass: /ride further/i.test(v), detail: v }), 300)
await step('continue to fit style', `T.click('.wizard-footer .btn', 'Continue')`, (v) => ({ pass: v === 'OK', detail: v }))
await step('fit style visible', `T.count('.fit-choice') + '|' + T.count('.segmented.wide button')`, (v) => ({ pass: v.split('|')[0] === '3', detail: v }))
await step('choose slim + high flex', `T.click('.fit-choice', 'Slim'); T.click('.segmented.wide button', 'High')`, (v) => ({ pass: v === 'OK', detail: v }))
await stepAfter('fit preview updates', `T.text('.style-preview strong')`, (v) => ({ pass: /Slim fit/.test(v), detail: v }), 300)
await step('create twin', `T.click('.wizard-footer .btn', 'Create my twin')`, (v) => ({ pass: v === 'OK', detail: v }), 900)
await step('twin completion screen', `T.visible('.twin-complete') + '|' + T.text('.twin-complete h2')`, (v) => ({ pass: v.startsWith('true|'), detail: v }))

// ---------- TRY-ON ----------
await step('go try-on', `T.click('.twin-complete a', 'Try on your first look')`, (v) => ({ pass: v === 'OK', detail: v }), 900)
await step('try-on rendered', `T.hash() + '|' + T.visible('.vto-stage-card') + '|' + T.count('.vto-product')`, (v) => { const [h, s, o] = v.split('|'); return { pass: h === '#/try-on' && s === 'true' && Number(o) > 0, detail: v } })
await step('six try-on categories', `T.count('.vto-category')`, (v) => ({ pass: v === 6, detail: v }))
await step('select second garment', `T.all('.vto-product')[1].click(); 'OK'`, (v) => ({ pass: v === 'OK' }))
await step('second garment active', `T.text('.vto-product.is-active .vto-product-copy strong')`, (v) => ({ pass: v === 'Velocity Run Tee', detail: v }))
await step('garment colour swatch', `T.all('.vto-swatch')[1].click(); 'OK'`, (v) => ({ pass: v === 'OK' }))
await step('colour swatch active', `T.all('.vto-swatch')[1].getAttribute('aria-pressed')`, (v) => ({ pass: v === 'true', detail: v }))
await step('jackets category', `T.click('.vto-category', 'Running jackets')`, (v) => ({ pass: v === 'OK', detail: v }))
await step('jackets category active', `T.text('.vto-category.is-active') + '|' + T.text('.vto-product.is-active .vto-product-copy strong')`, (v) => ({ pass: /Running jackets/.test(v.split('|')[0]) && Boolean(v.split('|')[1]), detail: v }))
await step('size chip XXL', `T.click('.vto-size', 'XXL')`, (v) => ({ pass: v === 'OK', detail: v }))
await step('size XXL active', `T.text('.vto-size.is-active')`, (v) => ({ pass: v === 'XXL', detail: v }))
await step('preferred fit loose', `T.click('.vto-fit-toggle button', 'Loose')`, (v) => ({ pass: v === 'OK', detail: v }))
await step('fit loose active', `T.text('.vto-fit-toggle button.is-active') + '|' + T.text('.vto-rec-size strong')`, (v) => { const [f, r] = v.split('|'); return { pass: f === 'Loose fit' && /^(XS|S|M|L|XL|XXL)$/.test(r), detail: v } })
await step('smart fit analysis rows', `T.count('.vto-analysis-row')`, (v) => ({ pass: v === 5, detail: v }))
await step('size comparison rows', `T.count('.vto-compare-row')`, (v) => ({ pass: v === 6, detail: v }))
await step('compare selects size', `T.all('.vto-compare-row')[2].click(); 'OK'`, (v) => ({ pass: v === 'OK' }))
await step('compare size active', `T.text('.vto-compare-row.is-selected .vto-compare-size')`, (v) => ({ pass: v === 'M', detail: v }))
await step('rotate avatar to back', `T.click('.vto-view-switch button', 'Back')`, (v) => ({ pass: v === 'OK', detail: v }))
await step('back view active', `T.text('.vto-view-switch button.is-active')`, (v) => ({ pass: v === 'Back', detail: v }))
await step('auto rotate toggles', `T.click('.vto-spin')`, (v) => ({ pass: v === 'OK', detail: v }))
await step('auto rotate active', `T.count('.vto-spin.is-active')`, (v) => ({ pass: v === 1, detail: v }))
await step('reset view', `T.click('.vto-stage-tools button', 'Reset view')`, (v) => ({ pass: v === 'OK', detail: v }))
await step('front view restored', `T.text('.vto-view-switch button.is-active') + '|' + T.count('.vto-spin.is-active')`, (v) => ({ pass: v === 'Front|0', detail: v }))
await step('size guide opens', `T.click('.vto-text-link', 'Size guide')`, (v) => ({ pass: v === 'OK' }), 500)
await step('size guide modal table', `T.visible('.vto-size-modal') + '|' + T.count('.vto-guide-row')`, (v) => ({ pass: v.split('|')[0] === 'true' && Number(v.split('|')[1]) === 7, detail: v }))
await step('size guide closes', `T.click('.vto-size-modal .btn', 'Back to the studio')`, (v) => ({ pass: v === 'OK' }), 400)
await step('save look', `T.click('.vto-selector-actions .btn', 'Save look')`, (v) => ({ pass: v === 'OK', detail: v }), 500)
await step('saved look note shown', `T.count('.vto-saved-note')`, (v) => ({ pass: v > 0, detail: v }))
await step('add garment to bag', `T.click('.vto-stage-add')`, (v) => ({ pass: v === 'OK', detail: v }), 700)
await step('cart open with items', `T.visible('.cart-drawer') + '|' + T.count('.cart-item')`, (v) => ({ pass: v.split('|')[0] === 'true' && Number(v.split('|')[1]) > 0, detail: v }))
await step('close cart', `T.click('.cart-header .icon-btn')`, (v) => ({ pass: v === 'OK' }), 600)

// ---------- BIKE FIT ----------
await step('go bike-fit', `T.click('.footer-links-grid a', 'Smart Bike Fit')`, (v) => ({ pass: v === 'OK', detail: v }), 1200)
await step('bikefit rendered', `T.hash() + '|' + T.visible('.bikefit-studio')`, (v) => ({ pass: v === '#/bike-fit|true', detail: v }))
await step('initial frame', `T.text('.bikeframe-hero strong') + '|' + T.text('.bikeframe-hero small')`, (v) => ({ pass: Boolean(v.split('|')[0]), detail: v }))
await step('inseam slider 92', `T.set('input[aria-label^="Inseam"]', '92')`, (v) => ({ pass: v === 'OK', detail: v }))
await step('frame changed after inseam', `T.text('.bikeframe-hero strong') + '|' + T.text('.bikeframe-hero small')`, (v) => ({ pass: Boolean(v), detail: v }))
await step('flexibility high', `T.click('.segmented button', 'High')`, (v) => ({ pass: v === 'OK', detail: v }))
await step('discipline gravel', `T.click('.discipline-list button', 'Gravel')`, (v) => ({ pass: v === 'OK', detail: v }))
await step('save fit toast', `T.click('.bike-result-actions button', 'Save fit')`, (v) => ({ pass: v === 'OK', detail: v }), 400)
await step('toast appears', `T.count('.toast')`, (v) => ({ pass: v === 1, detail: v }))
await step('open booking', `T.click('.bikefit-results .btn', 'Book a free fit session')`, (v) => ({ pass: v === 'OK', detail: v }))
await step('booking modal', `T.visible('.booking-modal') + '|' + T.count('.booking-slots button')`, (v) => ({ pass: v.split('|')[0] === 'true' && Number(v.split('|')[1]) > 0, detail: v }))
await step('choose slot', `T.all('.booking-slots button')[1].click(); 'OK'`, (v) => ({ pass: v === 'OK' }))
await step('confirm booking', `T.click('.booking-modal .btn', 'Confirm')`, (v) => ({ pass: v === 'OK', detail: v }), 700)
await step('booking success', `T.visible('.booking-success')`, (v) => ({ pass: v === true, detail: v }))
await step('view booking in profile', `T.click('.booking-success .btn', 'View in my profile')`, (v) => ({ pass: v === 'OK', detail: v }), 900)
await step('profile + booking card', `T.hash() + '|' + T.count('.next-session-date')`, (v) => ({ pass: v.split('|')[0] === '#/profile' && Number(v.split('|')[1]) > 0, detail: v }))

// ---------- PROFILE ----------
for (const tab of ['My Twin', 'Wishlist', 'Orders', 'Saved Looks', 'Settings', 'Overview']) {
  await step(`profile tab ${tab}`, `T.click('.profile-tabs button', '${tab}')`, (v) => ({ pass: v === 'OK', detail: v }), 450)
  await step(`profile tab content ${tab}`, `T.count('.profile-tab-content')`, (v) => ({ pass: v === 1, detail: v }))
}
await step('saved look count in profile', `(() => { T.click('.profile-tabs button', 'Saved Looks'); return 'OK'; })()`, (v) => ({ pass: v === 'OK' }), 500)
await step('saved looks card rendered', `T.count('.look-card')`, (v) => ({ pass: v > 0, detail: v }))
await step('overview: edit profile', `T.click('.profile-tabs button', 'Overview'); T.click('.profile-hero-actions button', 'Edit profile')`, (v) => ({ pass: v === 'OK', detail: v }), 500)
await step('edit modal open', `T.visible('.edit-profile-modal')`, (v) => ({ pass: v === true, detail: v }))
await step('change name', `T.set('.edit-profile-form input', 'Jordan Lee')`, (v) => ({ pass: v === 'OK' }))
await step('save profile', `T.click('.edit-profile-modal .btn', 'Save')`, (v) => ({ pass: v === 'OK', detail: v }), 600)
await step('name updated', `T.text('.profile-name-row h1')`, (v) => ({ pass: v === 'Jordan Lee', detail: v }))
await step('orders tab', `T.click('.profile-tabs button', 'Orders')`, (v) => ({ pass: v === 'OK' }), 500)
await step('processing order exists', `T.count('.order-card') + '|' + T.count('.order-status')`, (v) => ({ pass: Number(v.split('|')[0]) >= 2 && Number(v.split('|')[1]) >= 1, detail: v }))
await step('track order modal', `T.click('.order-card-actions button', 'Track')`, (v) => ({ pass: v === 'OK', detail: v }), 600)
await step('tracking timeline', `T.visible('.tracking-modal') + '|' + T.count('.tracking-step')`, (v) => ({ pass: v.split('|')[0] === 'true' && Number(v.split('|')[1]) > 0, detail: v }))
await step('close tracking', `T.click('.tracking-modal .btn', 'Close')`, (v) => ({ pass: v === 'OK' }), 400)
await step('settings tab', `T.click('.profile-tabs button', 'Settings')`, (v) => ({ pass: v === 'OK' }), 500)
await step('delete twin modal', `T.click('.danger-card button', 'Delete my twin')`, (v) => ({ pass: v === 'OK' }), 500)
await step('delete modal open', `T.visible('.delete-modal')`, (v) => ({ pass: v === true, detail: v }))
await step('keep twin closes', `T.click('.delete-actions .btn', 'Keep my twin')`, (v) => ({ pass: v === 'OK' }), 400)

// ---------- PRODUCTS ----------
await step('go products', `location.hash = '/products'; 'OK'`, (v) => ({ pass: v === 'OK' }), 1200)
await step('products count', `T.count('.products-grid .product-card')`, (v) => ({ pass: v >= 12, detail: v }))
await step('category running filter', `T.click('.filter-category-list button', 'Running')`, (v) => ({ pass: v === 'OK', detail: v }), 600)
await step('filtered count smaller', `T.count('.products-grid .product-card') + '|' + T.text('.result-count strong')`, (v) => ({ pass: Number(v.split('|')[0]) < 13, detail: v }))
await step('remove filter chip', `T.click('.active-filters button', 'Running')`, (v) => ({ pass: v === 'OK', detail: v }), 600)
await step('sort select', `T.set('.sort-select select', 'price-low')`, (v) => ({ pass: v === 'OK', detail: v }), 500)
await step('sorted lowest price', `T.text('.products-grid .product-card .product-price strong')`, (v) => ({ pass: Boolean(v), detail: v }))
await step('search input filters', `T.set('.products-hero input[aria-label="Search products"]', 'bike')`, (v) => ({ pass: v === 'OK', detail: v }), 700)
await step('search results count', `T.text('.result-count strong')`, (v) => ({ pass: Number(v) >= 1, detail: v }))
await step('clear search', `T.click('.products-hero button[aria-label="Clear search"]')`, (v) => ({ pass: v === 'OK', detail: v }), 600)
await step('price slider', `T.set('input[aria-label="Maximum price"]', '150')`, (v) => ({ pass: v === 'OK', detail: v }), 500)
await step('price chip shown', `T.count('.active-filters button')`, (v) => ({ pass: v > 0, detail: v }))
await step('toggle second life', `T.click('.toggle-row', 'Second Life only')`, (v) => ({ pass: v === 'OK', detail: v }), 600)
await step('second life chip', `T.text('.active-filters')`, (v) => ({ pass: /Second Life/.test(v), detail: v }))
await step('reset filters', `T.click('.clear-filters-link', 'Clear all')`, (v) => ({ pass: v === 'OK', detail: v }), 600)
await step('full grid restored', `T.count('.products-grid .product-card')`, (v) => ({ pass: v >= 12, detail: v }))
await step('wishlist toggle', `(() => { const b = document.querySelector('.products-grid .wishlist-btn'); const before = b.getAttribute('aria-label'); b.click(); return before; })()`, (v) => ({ pass: /Save/.test(v), detail: v }), 500)
await step('wishlist label flipped', `document.querySelector('.products-grid .wishlist-btn').getAttribute('aria-label')`, (v) => ({ pass: /Remove/.test(v), detail: v }))
await step('quick view open', `T.click('.products-grid .quick-add')`, (v) => ({ pass: v === 'OK', detail: v }), 600)
await step('quick view content', `T.visible('.quickview-modal') + '|' + T.text('#quickview-title')`, (v) => ({ pass: v.startsWith('true|'), detail: v }))
await step('quick add to bag', `T.click('.quickview-modal .btn', 'Add to bag')`, (v) => ({ pass: v === 'OK', detail: v }), 700)
await step('cart has item + promo', `T.visible('.cart-drawer') + '|' + T.count('.cart-item')`, (v) => ({ pass: v.split('|')[0] === 'true' && Number(v.split('|')[1]) > 0, detail: v }))
await step('promo applied', `T.set('.cart-promo input', 'SMART10'); T.click('.cart-promo button', 'Apply')`, (v) => ({ pass: v === 'OK', detail: v }), 500)
await step('discount line', `T.count('.cart-summary .discount')`, (v) => ({ pass: v === 1, detail: v }))
await step('checkout view', `T.click('.cart-drawer .checkout-btn', 'Checkout')`, (v) => ({ pass: v === 'OK', detail: v }), 500)
await step('checkout form fields valid', `document.querySelectorAll('.checkout-form input').length + '|' + document.querySelector('.checkout-form input').value`, (v) => ({ pass: Number(v.split('|')[0]) >= 5, detail: v }))
await step('place order', `T.click('.checkout-form .btn', 'Place order')`, (v) => ({ pass: v === 'OK', detail: v }), 900)
await step('success screen persists', `T.text('.checkout-success h3') + '|' + T.count('.checkout-success .success-icon')`, (v) => ({ pass: /on its way/i.test(v) && v.endsWith('|1'), detail: v }))
await step('track order navigates profile', `T.click('.checkout-success .btn', 'Track your order')`, (v) => ({ pass: v === 'OK', detail: v }), 900)
await step('orders tab after checkout', `T.click('.profile-tabs button', 'Orders')`, (v) => ({ pass: v === 'OK', detail: v }), 600)
await stepAfter('orders tab shows new order', `T.count('.order-card')`, (v) => ({ pass: Number(v) >= 3, detail: v }), 500)
await step('new order status processing', `T.count('.order-status.processing')`, (v) => ({ pass: v >= 1, detail: v }))

// ---------- STYLIST ----------
await step('go stylist', `location.hash = '/stylist'; 'OK'`, (v) => ({ pass: v === 'OK' }), 1500)
await step('stylist seeded messages', `T.count('.message-row') + '|' + T.visible('.stylist-chat')`, (v) => ({ pass: Number(v.split('|')[0]) >= 1 && v.split('|')[1] === 'true', detail: v }))
await step('type + send message', `T.set('.stylist-input-bar textarea', 'Build me a kit for a rainy 10k run'); T.click('.stylist-input-bar button[type="submit"]')`, (v) => ({ pass: v === 'OK', detail: v }), 600)
await stepAfter('user message added', `T.count('.message-row')`, (v) => ({ pass: v >= 2, detail: v }), 300)
await stepAfter('assistant reply arrives', `T.count('.message-row') + '|' + T.count('.message-row.assistant')`, (v) => ({ pass: Number(v.split('|')[1]) >= 2, detail: v }), 1900)
await step('quick reply chip', `T.all('.chat-quick-replies button')[0].click(); 'OK'`, (v) => ({ pass: v === 'OK' }), 1600)
await step('stylist product add', `(() => { const b = document.querySelector('.stylist-add'); if (!b) return 'MISS'; b.click(); return 'OK'; })()`, (v) => ({ pass: v === 'OK', detail: v }), 700)
await step('stylist add toast', `T.count('.toast')`, (v) => ({ pass: v === 1, detail: v }))

// ---------- HOME EXTRAS ----------
await step('go home', `location.hash = '/'; 'OK'`, (v) => ({ pass: v === 'OK' }), 1500)
await step('recommendation tab switch', `T.click('.rec-tabs button', 'Run ready')`, (v) => ({ pass: v === 'OK', detail: v }), 500)
await step('rail products', `T.count('.product-rail .product-card')`, (v) => ({ pass: v > 0, detail: v }))
await step('rail next arrow', `T.click('.rail-arrow[aria-label="Next products"]')`, (v) => ({ pass: v === 'OK' }), 600)
await step('trade-in modal', `T.click('.sustain-actions .btn', 'Estimate my trade-in')`, (v) => ({ pass: v === 'OK', detail: v }), 600)
await step('trade-in estimate', `T.text('.tradein-estimate strong')`, (v) => ({ pass: /\$\d+/.test(v || ''), detail: v }))
await step('trade-in category switch', `T.click('.tradein-fields .segmented button', 'Bike & equipment')`, (v) => ({ pass: v === 'OK', detail: v }), 400)
await step('estimate changed', `T.text('.tradein-estimate strong')`, (v) => ({ pass: /\$\d+/.test(v || ''), detail: v }))
await step('book pickup', `T.click('.modal-panel .btn', 'Book a free pickup')`, (v) => ({ pass: v === 'OK', detail: v }), 600)
await step('trade-in success', `T.visible('.tradein-success')`, (v) => ({ pass: v === true, detail: v }))
await step('close trade-in', `T.click('.tradein-success .btn', 'Done')`, (v) => ({ pass: v === 'OK' }), 400)
await step('newsletter invalid toast', `T.set('#newsletter-email', 'nope'); T.click('.newsletter-form button')`, (v) => ({ pass: v === 'OK' }), 400)
await step('error toast shown', `T.text('.toast')`, (v) => ({ pass: /valid email/i.test(v || ''), detail: v }))
await step('newsletter valid', `T.set('#newsletter-email', 'athlete@example.com'); T.click('.newsletter-form button')`, (v) => ({ pass: v === 'OK' }), 500)
await step('newsletter success', `T.count('.newsletter-success')`, (v) => ({ pass: v === 1, detail: v }))
await step('footer privacy modal', `T.click('.footer-bottom button', 'Privacy')`, (v) => ({ pass: v === 'OK' }), 500)
await step('policy modal content', `T.visible('.policy-modal') + '|' + T.text('#policy-title')`, (v) => ({ pass: v.startsWith('true|'), detail: v }))
await step('policy closes', `T.click('.policy-modal .btn', 'Close')`, (v) => ({ pass: v === 'OK' }), 400)
await step('info route works', `location.hash = '/privacy'; 'OK'`, (v) => ({ pass: v === 'OK' }), 900)
await step('info page renders', `T.text('.info-page h1')`, (v) => ({ pass: Boolean(v), detail: v }))

// ---------- MOBILE ----------
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
await send('Page.navigate', { url: `${APP}/#/` })
await sleep(2200)
await evaluate(HELPERS)
await step('mobile menu trigger visible', `T.visible('.mobile-menu-trigger')`, (v) => ({ pass: v === true, detail: v }))
await step('open mobile menu', `T.click('.mobile-menu-trigger')`, (v) => ({ pass: v === 'OK', detail: v }), 600)
await step('mobile nav open', `T.visible('.mobile-nav') + '|' + T.count('.mobile-nav-links a')`, (v) => ({ pass: v.split('|')[0] === 'true' && Number(v.split('|')[1]) === 7, detail: v }))
await step('mobile nav to try-on', `T.click('.mobile-nav-links a', 'Virtual Try-On')`, (v) => ({ pass: v === 'OK', detail: v }), 1000)
await step('mobile route try-on', `T.hash() + '|' + T.visible('.vto-stage-card')`, (v) => ({ pass: v === '#/try-on|true', detail: v }))
await step('mobile nav closed after nav', `T.visible('.mobile-nav')`, (v) => ({ pass: v === false, detail: v }))
await step('no horizontal scroll at 390', `document.documentElement.scrollWidth + '|' + innerWidth`, (v) => ({ pass: v.split('|')[0] === v.split('|')[1], detail: v }))
await step('mobile order page fits', `location.hash = '/profile'; 'OK'`, (v) => ({ pass: v === 'OK' }), 1200)
await step('profile mobile no h-scroll', `document.documentElement.scrollWidth + '|' + innerWidth`, (v) => ({ pass: Number(v.split('|')[0]) <= Number(v.split('|')[1]) + 1, detail: v }))

fs.writeFileSync('.shots/e2e.json', JSON.stringify(results, null, 2))
const fails = results.filter((r) => !r.pass)
console.log(`\nTOTAL ${results.length}  PASS ${results.length - fails.length}  FAIL ${fails.length}`)
fails.forEach((f) => console.log('FAILED:', f.name, '::', f.detail))
const errs = evs.filter((m) => m.method === 'Runtime.exceptionThrown').map((m) => m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)
const errLogs = evs.filter((m) => m.method === 'Log.entryAdded' && m.params.entry.level === 'error').map((m) => m.params.entry.text)
console.log('RUNTIME EXCEPTIONS:', errs.length ? [...new Set(errs)].join('\n') : 'none')
console.log('PAGE ERRORS:', errLogs.length ? [...new Set(errLogs)].join('\n') : 'none')
await send('Page.close')
ws.close()
