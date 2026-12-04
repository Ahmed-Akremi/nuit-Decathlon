import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Calendar,
  Check,
  Gauge,
  GraduationCap,
  Leaf,
  MapPin,
  Package,
  Recycle,
  Ruler,
  ShieldCheck,
  Sparkles,
  Square,
  ThumbsUp,
  Truck,
  Volume2,
  Wrench,
} from 'lucide-react'
import { products } from '../data'
import { useStore } from '../store'
import { Button, Eyebrow, Link, ProductCard, StarRating } from '../components/UI'
import { BikeCanvas } from '../components/ThreeScenes'
import { accessoryReasons, productReviews, rankReviews, recommendSize, summariseReviews } from '../productDetails'

const money = (value) => `€${value.toLocaleString('fr-FR', { minimumFractionDigits: value % 1 ? 2 : 0 })}`
const COLOR_NAMES = ['Optic White', 'Midnight', 'Racing Blue']
const TOPIC_LABELS = {
  comfort: 'Comfort',
  durability: 'Durability',
  sizing: 'Sizing',
  performance: 'Performance',
  service: 'Workshop & service',
  value: 'Value for money',
}

// ---------------------------------------------------------------- shared bits

/**
 * Level 4: asks the Rust API, which calls Claude (and falls back to its rules).
 * Returns null while loading, or when there is no API (static hosting, offline):
 * the page then keeps the in-browser engine.
 */
function useAi(path) {
  const [state, setState] = useState({ path: null, data: null })
  useEffect(() => {
    const controller = new AbortController()
    fetch(path, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setState({ path, data }))
      .catch(() => !controller.signal.aborted && setState({ path, data: null }))
    return () => controller.abort()
  }, [path])
  return { loading: state.path !== path, data: state.path === path ? state.data : null }
}

function AiBadge({ answer }) {
  if (answer?.source !== 'claude') return null
  return <span className="pdp-ai-source" title={answer.model}>Written by Claude</span>
}

function AiExplain({ product }) {
  const { prefs } = useStore()
  const { loading, data } = useAi(`/api/products/${encodeURIComponent(product.id)}/ai/explain?level=${prefs.level}`)
  if (!product.complexity) return null
  if (!loading && data?.source !== 'claude') return null // the sheet above already shows the rule-based text
  const sheet = data?.result
  return (
    <Section id="ai-explain" eyebrow={prefs.level === 'expert' ? 'EXPERT BRIEF' : 'IN PLAIN WORDS'} title="This product, explained for you" className="pdp-extra pdp-ai-explain">
      <div aria-live="polite" aria-busy={loading}>
        {loading ? (
          <p className="pdp-ai-loading"><Sparkles size={14} /> Claude is rewriting this sheet for a {prefs.level === 'expert' ? 'expert' : 'beginner'}…</p>
        ) : (
          <>
            <p className="pdp-ai-label"><Sparkles size={14} /> {sheet.headline} <AiBadge answer={data} /></p>
            <p className="pdp-lead">{sheet.intro}</p>
            <ul className="pdp-ai-points">
              {sheet.points.map((p, i) => <li key={i}><strong>{p.title}</strong>{p.text && <> — {p.text}</>}</li>)}
            </ul>
            {sheet.tip && <p className="pdp-ticks"><Check size={15} /> {sheet.tip}</p>}
          </>
        )}
      </div>
    </Section>
  )
}

function LevelSwitch() {
  const { prefs, setPrefs } = useStore()
  return (
    <div className="pdp-level" role="radiogroup" aria-label="How much detail do you want?">
      <GraduationCap size={16} aria-hidden="true" />
      {[
        ['beginner', 'Simple'],
        ['expert', 'Expert'],
      ].map(([id, label]) => (
        <button key={id} role="radio" aria-checked={prefs.level === id} className={prefs.level === id ? 'is-active' : ''} onClick={() => setPrefs({ level: id })}>
          {label}
        </button>
      ))}
    </div>
  )
}

function ReadAloud({ text }) {
  const [speaking, setSpeaking] = useState(false)
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window
  useEffect(() => () => supported && window.speechSynthesis.cancel(), [supported])
  if (!supported) return null
  const toggle = () => {
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-GB'
    utterance.rate = 0.98
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
    setSpeaking(true)
  }
  return (
    <button className="pdp-chip-btn" onClick={toggle} aria-pressed={speaking}>
      {speaking ? <Square size={15} /> : <Volume2 size={15} />}
      {speaking ? 'Stop reading' : 'Listen to this product'}
    </button>
  )
}

function Section({ id, eyebrow, title, children, className = '' }) {
  return (
    <section className={`pdp-section ${className}`} aria-labelledby={`${id}-title`}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 id={`${id}-title`}>{title}</h2>
      {children}
    </section>
  )
}

function Accessories({ product }) {
  const items = (product.accessories || []).map((id) => products.find((p) => p.id === id)).filter(Boolean)
  if (!items.length) return null
  return (
    <Section id="accessories" eyebrow="GOES WELL WITH" title="Picked for this product" className="pdp-extra">
      <div className="pdp-accessories">
        {items.map((item, index) => (
          <div key={item.id} className="pdp-accessory">
            <p className="pdp-accessory-why"><Sparkles size={14} /> {accessoryReasons[item.id] || 'Often bought together'}</p>
            <ProductCard product={item} compact index={index} />
          </div>
        ))}
      </div>
    </Section>
  )
}

function Repairability({ product }) {
  const { navigate } = useStore()
  const secondLife = product.secondLifeId && products.find((p) => p.id === product.secondLifeId)
  const score = product.repair?.score
  if (!score) return null
  return (
    <Section id="repair" eyebrow="SECOND LIFE" title="Built to last, easy to repair" className="pdp-extra">
      <div className="pdp-repair">
        <div className="pdp-repair-score" role="img" aria-label={`Repairability index ${score} out of 10`} style={{ "--score": score / 10 }}>
          <strong>{score.toFixed(1)}</strong>
          <span>/10</span>
          <small>Repairability index</small>
        </div>
        <div>
          <p>{product.repair.text}</p>
          <ul className="pdp-ticks">
            <li><Wrench size={15} /> Free repair tutorials and spare parts</li>
            <li><Recycle size={15} /> Trade-in: get a voucher when you bring it back</li>
          </ul>
        </div>
        {secondLife && (
          <button className="pdp-secondlife" onClick={() => navigate(`/product?id=${secondLife.id}`)}>
            <span className="product-badge badge-green">Second Life</span>
            <strong>{secondLife.name}</strong>
            <span>{money(secondLife.price)} <s>{money(secondLife.compareAt)}</s> · {secondLife.condition}</span>
          </button>
        )}
      </div>
    </Section>
  )
}

// ------------------------------------------------------------ smart reviews

function SmartReviews({ product }) {
  const { prefs, twin } = useStore()
  const reviews = productReviews[product.id] || []
  const uses = [...new Set(reviews.map((r) => r.use))]
  const defaultUse = uses.find((u) => u === (twin.sport || '').toLowerCase()) || ''
  const [use, setUse] = useState(defaultUse)
  const [topic, setTopic] = useState('')
  const [sort, setSort] = useState('smart')
  const summary = useMemo(() => summariseReviews(reviews), [reviews])
  const ai = useAi(`/api/products/${encodeURIComponent(product.id)}/ai/review-summary?level=${prefs.level}&use=${encodeURIComponent(use)}`)
  const claude = ai.data?.source === 'claude' ? ai.data.result : null
  const ranked = useMemo(() => {
    const list = rankReviews(reviews, { level: prefs.level, use, topic })
    if (sort === 'recent') return [...list].sort((a, b) => b.date.localeCompare(a.date))
    if (sort === 'critical') return [...list].sort((a, b) => a.rating - b.rating)
    return list
  }, [reviews, prefs.level, use, topic, sort])

  if (!reviews.length) return null
  return (
    <Section id="reviews" eyebrow="CUSTOMER REVIEWS" title="Reviews sorted for you" className="pdp-extra">
      <div className="pdp-review-summary">
        <div className="pdp-review-avg">
          <strong>{product.rating}</strong>
          <StarRating value={product.rating} count={product.reviews} />
        </div>
        <div className="pdp-review-ai" aria-live="polite">
          <p className="pdp-ai-label"><Sparkles size={14} /> Summary of {reviews.length} detailed reviews <AiBadge answer={ai.data} /></p>
          {claude ? (
            <>
              <p><strong>{claude.headline}</strong></p>
              <p><strong>Customers like:</strong> {claude.pros.join(' · ') || '—'}.</p>
              <p><strong>Watch out for:</strong> {claude.cons.join(' · ') || 'nothing major'}.</p>
              {claude.forYou && <p className="pdp-ai-foryou">{claude.forYou}</p>}
            </>
          ) : (
            <p>
              {ai.loading && <span className="pdp-ai-loading">Asking Claude… </span>}
              <strong>Customers like:</strong> {summary.pros.map((t) => TOPIC_LABELS[t].toLowerCase()).join(', ') || '—'}.{' '}
              <strong>Watch out for:</strong> {summary.cons.map((t) => TOPIC_LABELS[t].toLowerCase()).join(', ') || 'nothing major'}.
            </p>
          )}
        </div>
      </div>

      <div className="pdp-review-tools">
        <label>
          <span>Your use</span>
          <select value={use} onChange={(e) => setUse(e.target.value)}>
            <option value="">Any</option>
            {uses.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </label>
        <label>
          <span>Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="smart">Most relevant for me</option>
            <option value="recent">Most recent</option>
            <option value="critical">Critical first</option>
          </select>
        </label>
        <div className="pdp-topic-chips" role="group" aria-label="Filter by topic">
          {summary.topics.map((t) => (
            <button key={t} className={topic === t ? 'is-active' : ''} aria-pressed={topic === t} onClick={() => setTopic(topic === t ? '' : t)}>
              {TOPIC_LABELS[t]}
            </button>
          ))}
        </div>
      </div>

      <ul className="pdp-review-list">
        {ranked.map((r) => (
          <li key={r.id} className="pdp-review">
            <div className="pdp-review-head">
              <StarRating value={r.rating} />
              <strong>{r.author}</strong>
              <span className="pdp-review-meta">{r.level} · {r.use} · {new Date(r.date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>
            </div>
            <p>{r.text}</p>
            <div className="pdp-review-tags">
              {r.reasons.map((reason) => <span key={reason} className="pdp-tag is-reason">{reason}</span>)}
              {r.topics.map((t) => (
                <span key={t} className={`pdp-tag ${r.sentiment >= 0 ? 'is-pos' : 'is-neg'}`}>{TOPIC_LABELS[t]}</span>
              ))}
              <span className="pdp-helpful"><ThumbsUp size={13} /> {r.helpful}</span>
            </div>
          </li>
        ))}
        {!ranked.length && <li className="pdp-review-empty">No review mentions this topic yet.</li>}
      </ul>
    </Section>
  )
}

// ---------------------------------------------------------- simple layout

function SimpleProduct({ product }) {
  const { prefs, twin, addToCart } = useStore()
  const [pack, setPack] = useState(product.packs?.[1] || product.packs?.[0])
  const [shoeSize, setShoeSize] = useState(42)
  const [color, setColor] = useState(0)
  const rec = recommendSize(product, twin, { shoeSize })
  const [size, setSize] = useState(rec.size)
  useEffect(() => setSize(rec.size), [rec.size])
  const perPair = pack.price / pack.qty
  const copy = product.simple?.[prefs.level] || product.description

  return (
    <>
      <div className="pdp-hero pdp-hero-simple">
        <div className="pdp-media">
          <img src={product.image} alt={product.name} />
          <span className="pdp-media-badge">{product.badge}</span>
        </div>
        <div className="pdp-buy">
          <Eyebrow>{product.type.toUpperCase()} · EVERYDAY</Eyebrow>
          <h1>{product.name}</h1>
          <StarRating value={product.rating} count={product.reviews} />
          <p className="pdp-lead">{copy}</p>

          <fieldset className="pdp-field">
            <legend>Choose your pack</legend>
            <div className="pdp-packs">
              {product.packs.map((option) => (
                <label key={option.qty} className={`pdp-pack ${pack.qty === option.qty ? 'is-active' : ''}`}>
                  <input type="radio" name="pack" checked={pack.qty === option.qty} onChange={() => setPack(option)} />
                  <strong>{option.qty} {option.qty > 1 ? 'pairs' : 'pair'}</strong>
                  <span>{money(option.price)}</span>
                  <small>{money(option.price / option.qty)} / pair</small>
                  {option.tag && <em>{option.tag}</em>}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="pdp-field">
            <legend>Colour: {COLOR_NAMES[color]}</legend>
            <div className="swatch-row">
              {product.colors.map((hex, index) => (
                <button key={hex} className={`swatch ${color === index ? 'is-active' : ''}`} style={{ '--swatch': hex }} aria-label={`Colour ${index + 1}`} aria-pressed={color === index} onClick={() => setColor(index)} />
              ))}
            </div>
          </fieldset>

          <div className="pdp-sizer">
            <label htmlFor="shoe-size"><Ruler size={15} /> Your shoe size</label>
            <input id="shoe-size" type="number" min="35" max="50" value={shoeSize} onChange={(e) => setShoeSize(Number(e.target.value))} />
            <div className="pdp-size-row" role="radiogroup" aria-label="Sock size">
              {product.sizes.map((s) => (
                <button key={s} role="radio" aria-checked={size === s} className={`${size === s ? 'is-active' : ''} ${rec.size === s ? 'is-rec' : ''}`} onClick={() => setSize(s)}>
                  {s}
                </button>
              ))}
            </div>
            <p className="pdp-size-note"><Sparkles size={14} /> {rec.note}</p>
          </div>

          <div className="pdp-cta">
            <Button onClick={() => addToCart(product, { size: pack.qty > 1 ? `${size} · pack of ${pack.qty}` : size, unitPrice: pack.price, color: COLOR_NAMES[color] })}>
              Add {pack.qty > 1 ? `${pack.qty} pairs` : 'to bag'} · {money(pack.price)}
            </Button>
            <span className="pdp-saving">{pack.qty > 1 ? `You save ${money(product.price * pack.qty - pack.price)}` : `${money(perPair)} per pair`}</span>
          </div>
          <ul className="pdp-ticks pdp-delivery">
            <li><Truck size={15} /> Free delivery from €25 · tomorrow</li>
            <li><Package size={15} /> Free return in store for 365 days</li>
          </ul>
        </div>
      </div>

      <Section id="durability" eyebrow="RESISTANCE" title="How long will they last?" className="pdp-durability-wrap">
        <div className="pdp-durability">
          <div>
            <span className="pdp-big">{product.durability.washes}</span>
            <span>washes tested</span>
          </div>
          <div className="pdp-meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={product.durability.abrasion} aria-label="Abrasion resistance">
            <span>Abrasion resistance</span>
            <div><i style={{ width: `${product.durability.abrasion}%` }} /></div>
            <small>{product.durability.abrasion}/100 {prefs.level === 'expert' ? '· Martindale-type test, heel & toe zones' : '· better than 8 socks out of 10'}</small>
          </div>
          <p>{product.durability.label}</p>
        </div>
        <ul className="pdp-benefits">
          {product.features.map((f) => <li key={f}><Check size={16} /> {f}</li>)}
        </ul>
      </Section>
    </>
  )
}

// ------------------------------------------------------- technical layout

function nextSlots(days) {
  const base = new Date('2026-12-04T09:00:00')
  return days.map((d, i) => {
    const date = new Date(base)
    date.setDate(base.getDate() + d)
    date.setHours(9 + ((i * 3) % 8), i % 2 ? 30 : 0)
    return date
  })
}

function TechnicalProduct({ product }) {
  const { prefs, twin, addToCart, notify, setBooking } = useStore()
  const expert = prefs.level === 'expert'
  const rec = recommendSize(product, twin)
  const [sizeIndex, setSizeIndex] = useState(rec.index)
  const [terrain, setTerrain] = useState(product.terrains[0])
  const [service, setService] = useState(product.workshop.services[0])
  const [slot, setSlot] = useState(null)
  const { columns, riderHeight, rows } = product.geometry
  const size = columns[sizeIndex]

  const book = () => {
    if (!slot) return
    const when = slot.date.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    setBooking({ slot: when, location: slot.store, type: service.name, fit: `${product.name} · size ${size}` })
    notify(`Workshop booked: ${service.name}, ${when}`)
  }

  return (
    <>
      <div className="pdp-hero pdp-hero-technical">
        <div className="pdp-media pdp-media-3d" style={{ '--terrain': terrain.tone }}>
          <BikeCanvas accent="#4B5D3A" variant="gravel" label={`3D view of the ${product.name}`} />
          <div className="pdp-terrain-card" aria-live="polite">
            <strong>{terrain.label}</strong>
            <span><Gauge size={14} /> Tyre pressure {terrain.pressure}</span>
          </div>
        </div>
        <div className="pdp-buy">
          <Eyebrow>{product.type.toUpperCase()} · TECHNICAL</Eyebrow>
          <h1>{product.name}</h1>
          <StarRating value={product.rating} count={product.reviews} />
          <p className="pdp-lead">
            {expert
              ? `${product.features.join(' · ')}. ${product.weight}.`
              : product.description}
          </p>
          <div className="pdp-price">
            <strong>{money(product.price)}</strong>
            {product.compareAt && <s>{money(product.compareAt)}</s>}
            <span>or 4 × {money(Math.round(product.price / 4))}</span>
          </div>

          <div className="pdp-sizer">
            <p className="pdp-sizer-label"><Ruler size={15} /> Frame size for your twin ({twin.height} cm, inseam {twin.inseam} cm)</p>
            <div className="pdp-size-row" role="radiogroup" aria-label="Frame size">
              {columns.map((c, i) => (
                <button key={c} role="radio" aria-checked={sizeIndex === i} className={`${sizeIndex === i ? 'is-active' : ''} ${rec.index === i ? 'is-rec' : ''}`} onClick={() => setSizeIndex(i)}>
                  {c}
                  <small>{riderHeight[i][0]}–{riderHeight[i][1]}</small>
                </button>
              ))}
            </div>
            <p className="pdp-size-note"><Sparkles size={14} /> {rec.note} <span className="pdp-confidence">{rec.confidence}% confidence</span></p>
          </div>

          <ul className="pdp-ticks pdp-delivery">
            <li><Truck size={15} /> {product.workshop.stock.online}</li>
            <li><MapPin size={15} /> {product.workshop.stock.store}</li>
            <li><ShieldCheck size={15} /> {product.sustainability}</li>
          </ul>
          <div className="pdp-cta">
            <Button onClick={() => addToCart(product, { size })}>Add size {size} to bag</Button>
            <a className="pdp-chip-btn" href="#workshop">Book workshop set-up</a>
          </div>
        </div>
      </div>

      <Section id="terrain" eyebrow="IN THE FIELD" title="Where will you ride it?">
        <div className="pdp-terrains" role="radiogroup" aria-label="Terrain">
          {product.terrains.map((t) => (
            <button key={t.id} role="radio" aria-checked={terrain.id === t.id} className={terrain.id === t.id ? 'is-active' : ''} style={{ '--terrain': t.tone }} onClick={() => setTerrain(t)}>
              {t.label}
            </button>
          ))}
        </div>
        <p className="pdp-terrain-text">{terrain.text}</p>
      </Section>

      <Section id="geometry" eyebrow="GEOMETRY" title={expert ? 'Full geometry chart' : 'Will it fit me?'}>
        {expert ? (
          <div className="pdp-table-wrap">
            <table className="pdp-geometry">
              <caption className="sr-only">Geometry by frame size, recommended size {rec.size} highlighted</caption>
              <thead>
                <tr>
                  <th scope="col">Measure</th>
                  {columns.map((c, i) => <th key={c} scope="col" className={i === sizeIndex ? 'is-active' : ''}>{c}{i === rec.index && ' ★'}</th>)}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Rider height</th>
                  {riderHeight.map((r, i) => <td key={i} className={i === sizeIndex ? 'is-active' : ''}>{r[0]}–{r[1]} cm</td>)}
                </tr>
                {rows.map((row) => (
                  <tr key={row.key}>
                    <th scope="row" title={row.hint}>{row.label}</th>
                    {row.values.map((v, i) => <td key={i} className={i === sizeIndex ? 'is-active' : ''}>{v}{row.unit === '°' ? '°' : ''}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <ul className="pdp-geo-simple">
            {rows.filter((r) => ['stack', 'reach', 'standover'].includes(r.key)).map((row) => (
              <li key={row.key}>
                <strong>{row.label}: {row.values[sizeIndex]} mm</strong>
                <span>{row.hint}</span>
              </li>
            ))}
            <li><strong>Your size: {size}</strong><span>Switch to “Expert” above to see the full chart.</span></li>
          </ul>
        )}
      </Section>

      <Section id="components" eyebrow="COMPONENTS" title={expert ? 'Specification' : 'What’s on it, in plain words'}>
        <dl className="pdp-components">
          {product.components.map((c) => (
            <div key={c.group}>
              <dt>{c.group}</dt>
              <dd>
                {expert && <strong>{c.name}</strong>}
                <span>{expert ? c.expert : c.beginner}</span>
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="workshop" eyebrow="WORKSHOP" title="Book your set-up in a store">
        <div className="pdp-workshop">
          <div className="pdp-services" role="radiogroup" aria-label="Workshop service">
            {product.workshop.services.map((s) => (
              <button key={s.id} role="radio" aria-checked={service.id === s.id} className={service.id === s.id ? 'is-active' : ''} onClick={() => setService(s)}>
                <Wrench size={16} />
                <strong>{s.name}</strong>
                <span>{s.minutes} min · {s.price ? money(s.price) : 'Free'}</span>
              </button>
            ))}
          </div>
          <div className="pdp-stores">
            {product.workshop.stores.map((store) => (
              <div key={store.name} className="pdp-store">
                <p><MapPin size={14} /> <strong>{store.name}</strong> <span>{store.distanceKm} km</span></p>
                <div className="pdp-slots">
                  {nextSlots(store.slotsInDays).map((date) => {
                    const active = slot && slot.store === store.name && slot.date.getTime() === date.getTime()
                    return (
                      <button key={date.toISOString()} className={active ? 'is-active' : ''} aria-pressed={active} onClick={() => setSlot({ store: store.name, date })}>
                        <Calendar size={13} />
                        {date.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
            <Button onClick={book} disabled={!slot}>{slot ? `Confirm ${service.name}` : 'Pick a slot'}</Button>
          </div>
        </div>
      </Section>
    </>
  )
}

// ------------------------------------------------------------------ page

function speechText(product, level) {
  const parts = [`${product.name}. ${product.subtitle}. Price ${product.price} euros. Rated ${product.rating} out of 5.`]
  if (product.complexity === 'simple') {
    parts.push(product.simple?.[level] || product.description)
    parts.push(`Tested for ${product.durability.washes} washes.`)
  } else {
    parts.push(level === 'expert' ? product.features.join('. ') : product.description)
    product.components.forEach((c) => parts.push(`${c.group}: ${level === 'expert' ? c.expert : c.beginner}`))
  }
  return parts.join(' ')
}

export default function ProductDetail() {
  const { route, prefs } = useStore()
  const id = route.query.get('id')
  const product = products.find((p) => p.id === id)

  if (!product) {
    return (
      <main className="pdp container">
        <h1>Product not found</h1>
        <Link to="/products">Back to products</Link>
      </main>
    )
  }

  const technical = product.complexity === 'technical' || (!product.complexity && product.type === 'Bikes')
  const rich = Boolean(product.complexity)

  return (
    <main className={`pdp container ${technical ? 'pdp-technical' : 'pdp-simple'}`} id="main">
      <div className="pdp-toolbar">
        <Link to="/products" className="pdp-back"><ArrowLeft size={16} /> All products</Link>
        <div className="pdp-toolbar-right">
          <LevelSwitch />
          <ReadAloud text={speechText(rich ? product : { ...product, complexity: 'technical', components: [] }, prefs.level)} />
        </div>
      </div>

      {rich ? (
        technical ? <TechnicalProduct product={product} /> : <SimpleProduct product={product} />
      ) : (
        <div className="pdp-hero pdp-hero-simple">
          <div className="pdp-media"><img src={product.image} alt={product.name} /></div>
          <div className="pdp-buy">
            <Eyebrow>{product.type}</Eyebrow>
            <h1>{product.name}</h1>
            <StarRating value={product.rating} count={product.reviews} />
            <p className="pdp-lead">{product.description}</p>
            <ul className="pdp-benefits">{product.features?.map((f) => <li key={f}><Check size={16} /> {f}</li>)}</ul>
            <p className="pdp-ticks"><Leaf size={15} /> {product.sustainability}</p>
          </div>
        </div>
      )}

      <AiExplain product={product} />
      <Accessories product={product} />
      <Repairability product={product} />
      <SmartReviews product={product} />
    </main>
  )
}
