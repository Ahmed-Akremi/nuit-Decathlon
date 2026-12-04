import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Edit3,
  Heart,
  RefreshCcw,
  Send,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react'
import { useStore } from '../store'
import DecathlonLogo from '../components/DecathlonLogo'
import { products, stylistPrompts, getRecommendedSize } from '../data'
import { TwinOrb } from '../components/ThreeScenes'
import { Button, Eyebrow, StarRating } from '../components/UI'

const quickReplies = [
  'Make it more weatherproof',
  'Do I need a different size?',
  'Build a cycling commute kit',
  'Show me something under $150',
]

function buildReply(prompt) {
  const q = prompt.toLowerCase()
  if (q.includes('rain') || q.includes('wet') || q.includes('weather') || q.includes('cold')) {
    return {
      title: 'A fast, weather-ready 10K kit.',
      text: 'For a wet 10K I would keep the weight low and make every layer work harder. The AeroShell blocks wind and light rain, the FlexForm tights stay warm without bulk, and the TrailPulse gives you grip on wet pavement. This is your size M kit, matched to your neutral stride.',
      products: ['aeroshell-jacket', 'flexform-tights', 'trailpulse-gtx'],
      tags: ['Rain-ready', 'Breathable', 'Race pace'],
    }
  }
  if (q.includes('bike') || q.includes('commute') || q.includes('cycl')) {
    return {
      title: 'The all-weather commute kit.',
      text: 'You want pieces that work on the bike and off it. The AeroShell is cut for reach without flapping, while the TrailPack keeps a laptop and change of clothes close to your back. I would add the AeroRoad 900 only if you are ready for a dedicated road setup — otherwise your current bike plus these pieces is the smarter move.',
      products: ['aeroshell-jacket', 'trail-pack-32', 'velocity-knit'],
      tags: ['Commute', 'Packable', 'Low light'],
    }
  }
  if (q.includes('gym') || q.includes('train') || q.includes('strength') || q.includes('lift')) {
    return {
      title: 'Your versatile strength kit.',
      text: 'This three-piece set handles lifting, HIIT and the walk home. The CoreTech tee breathes under a hoodie, the FlexForm tights support deep squats without pressure points, and the Velocity Knit gives a stable base for lateral work. Everything is available in your recommended size M.',
      products: ['coretech-tee', 'flexform-tights', 'velocity-knit'],
      tags: ['Gym floor', '4-way stretch', 'Everyday'],
    }
  }
  if (q.includes('recovery') || q.includes('rest') || q.includes('sore')) {
    return {
      title: 'Recovery, made comfortable.',
      text: 'Recovery is training too. I would keep compression moderate and prioritise softness. The FlexForm tights can be worn post-session, the CoreTech tee is breathable enough for sleep, and the AdjustaBell is there for light mobility work when you feel ready.',
      products: ['flexform-tights', 'coretech-tee', 'adjustabell-20'],
      tags: ['Rest day', 'Gentle support', 'At home'],
    }
  }
  if (q.includes('under') || q.includes('budget') || q.includes('cheap')) {
    return {
      title: 'High performance, considered price.',
      text: 'You do not need to spend more to get a great fit. The AeroSplit shorts, CoreTech tee and Velocity Knit come in under $170 together and cover most training days. Each is scored above 90% against your twin.',
      products: ['aerosplit-shorts', 'coretech-tee', 'velocity-knit'],
      tags: ['Under $170', 'Twin approved', 'Everyday'],
    }
  }
  if (q.includes('size') || q.includes('fit') || q.includes('measure')) {
    return {
      title: 'Your size, confirmed.',
      text: 'Across this collection you are a size M top and M bottom. Your 96 cm chest and 81 cm waist sit comfortably in our M range. If you prefer a closer feel, stay true to size; for layering, take the jacket one size up. I have included the pieces where your twin scores highest.',
      products: ['coretech-tee', 'aeroshell-jacket', 'flexform-tights'],
      tags: ['Size M', 'True to size', 'Layer up'],
    }
  }
  return {
    title: 'Your strongest all-round kit.',
    text: 'I would build around three things: breathable layers, reliable cushioning and pieces you can wear more than once a week. These are your highest-match products for a running-led week, all available in your recommended size.',
    products: ['cloudstride-elite', 'aerorun-pro', 'aerosplit-shorts'],
    tags: ['Top matched', 'Run ready', 'Size M'],
  }
}

const welcomeMessage = {
  id: 'welcome',
  role: 'assistant',
  title: 'Hi Alex — I know your twin.',
  text: 'I have your measurements, your running goal and your fit preferences. Tell me what you are training for, where you will be, or simply ask for a kit. I will build it around what actually fits you.',
  products: [],
  tags: ['178 cm twin', 'Size M', 'Half marathon goal'],
}

function StylistProduct({ id, onOpen, onAdd, index }) {
  const product = products.find((p) => p.id === id)
  const saved = false
  if (!product) return null
  return (
    <div className="stylist-product" style={{ '--delay': `${index * 70}ms` }}>
      <button className="stylist-product-image" onClick={() => onOpen(product.id)}>
        <img src={product.image} alt={product.name} />
        <span className="stylist-match"><span className="match-dot" /> {product.match}%</span>
      </button>
      <div className="stylist-product-info">
        <span>{product.type}</span>
        <button onClick={() => onOpen(product.id)}><strong>{product.name}</strong></button>
        <div className="stylist-product-bottom">
          <em>${product.price}</em>
          <button className="stylist-add" onClick={() => onAdd(product)} aria-label={`Add ${product.name} to bag`}><ShoppingBag size={14} /> Add</button>
        </div>
      </div>
    </div>
  )
}

export default function Stylist() {
  const { twin, addToCart, addManyToCart, setQuickViewId, notify, navigate, stylistSeed, setStylistSeed, route } = useStore()
  const [messages, setMessages] = useState([welcomeMessage])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const messagesEndRef = useRef(null)
  const timersRef = useRef([])
  const startedRef = useRef(false)
  const topSize = getRecommendedSize(twin, 'top')
  const bottomSize = getRecommendedSize(twin, 'bottom')

  const scrollToEnd = () => {
    window.setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 60)
  }

  const processPrompt = (prompt) => {
    if (!prompt.trim() || typing) return
    const userMessage = { id: Date.now(), role: 'user', text: prompt.trim() }
    setMessages((current) => [...current, userMessage])
    setInput('')
    setTyping(true)
    scrollToEnd()
    const timer = window.setTimeout(() => {
      const reply = buildReply(prompt)
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: 'assistant',
          ...reply,
        },
      ])
      setTyping(false)
      scrollToEnd()
    }, 1250)
    timersRef.current.push(timer)
  }

  useEffect(() => {
    const initial = stylistSeed || route.query.get('q')
    if (!initial || startedRef.current) return
    startedRef.current = true
    setStylistSeed('')
    if (window.location.hash.includes('?')) {
      window.history.replaceState(null, '', '#/stylist')
    }
    const timer = window.setTimeout(() => processPrompt(initial), 450)
    timersRef.current.push(timer)
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    scrollToEnd()
  }, [messages, typing])

  useEffect(() => () => timersRef.current.forEach((t) => window.clearTimeout(t)), [])

  const addMessageLook = (message) => {
    const items = message.products
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean)
      .map((product) => ({
        product,
        size: product.type === 'Footwear' ? '10' : product.type === 'Bikes' ? 'M' : topSize,
        color: product.colorName,
      }))
    addManyToCart(items)
  }

  const totalForMessage = (ids) =>
    ids.reduce((sum, id) => sum + (products.find((p) => p.id === id)?.price || 0), 0)

  const clearChat = () => {
    setMessages([welcomeMessage])
    setInput('')
    setTyping(false)
    notify('Conversation cleared', 'neutral')
  }

  return (
    <main className="stylist-page">
      <section className="stylist-page-hero">
        <div className="container stylist-hero-inner">
          <div>
            <Eyebrow>AI STYLIST / PERSONAL SPORTS SHOPPER</Eyebrow>
            <h1>Style that knows<br />your <em>body.</em></h1>
          </div>
          <div className="stylist-hero-side">
            <p>Not a generic chatbot. A personal sports stylist with your measurements, your goals and every product's fit data.</p>
            <span className="hero-inline-badge"><span className="online-dot" /> Online · trained on your twin</span>
          </div>
        </div>
      </section>

      <div className="container stylist-layout">
        <aside className="stylist-context">
          <div className="stylist-context-card">
            <div className="context-twin-head">
              <div className="context-avatar">
                <span>AM</span>
                <span className="online-dot" />
              </div>
              <div><span className="eyebrow">YOUR TWIN</span><strong>Alex's Twin</strong><small>DS-4821 · synced now</small></div>
              <button onClick={() => navigate('/twin')} aria-label="Edit twin"><Edit3 size={15} /></button>
            </div>
            <div className="context-stats">
              <div><span>Height</span><strong>{twin.height} cm</strong></div>
              <div><span>Top</span><strong>{topSize}</strong></div>
              <div><span>Bottom</span><strong>{bottomSize}</strong></div>
              <div><span>Fit</span><strong>{twin.fit}</strong></div>
            </div>
            <button className="context-link" onClick={() => navigate('/profile')}>View full twin profile <ArrowUpRight size={14} /></button>
          </div>

          <div className="stylist-context-card context-notes">
            <span className="eyebrow">WHAT I KNOW</span>
            <ul>
              <li><Check size={13} /> Your sport: {twin.sport}</li>
              <li><Check size={13} /> Goal: {twin.goal}</li>
              <li><Check size={13} /> {twin.flexibility} flexibility</li>
              <li><Check size={13} /> Prefers {twin.fit.toLowerCase()} fits</li>
            </ul>
            <div className="context-sync"><RefreshCcw size={12} /> Last synced just now</div>
          </div>

          <div className="stylist-context-card quick-prompts">
            <span className="eyebrow">TRY ASKING</span>
            {stylistPrompts.map((prompt) => (
              <button key={prompt} onClick={() => processPrompt(prompt)}>{prompt} <ChevronRight size={13} /></button>
            ))}
          </div>

          <div className="stylist-context-note">
            <Sparkles size={16} />
            <p>Your stylist learns from every try-on and fit you save. The more you explore, the sharper it gets.</p>
          </div>
        </aside>

        <section className="stylist-chat">
          <div className="stylist-chat-head">
            <div className="stylist-chat-identity">
              <div className="stylist-orb-wrap"><TwinOrb /></div>
              <div>
                <strong>Smart Stylist</strong>
                <span><span className="online-dot" /> Online · usually replies instantly</span>
              </div>
            </div>
            <div className="chat-head-actions">
              <span className="chat-context-pill"><Sparkles size={12} /> Twin context on</span>
              <button onClick={clearChat} aria-label="Clear conversation"><RefreshCcw size={16} /></button>
              <button onClick={() => navigate('/profile')} aria-label="Close stylist"><X size={17} /></button>
            </div>
          </div>

          <div className="chat-messages">
            <div className="chat-date"><span>Today</span></div>
            {messages.map((message) => (
              <div key={message.id} className={`message-row ${message.role}`}>
                {message.role === 'assistant' && (
                  <div className="message-avatar"><TwinOrb /></div>
                )}
                <div className="message-content">
                  {message.role === 'assistant' && <span className="message-brand"><DecathlonLogo markOnly className="brand-orbit" title="Decathlon" />SMART STYLIST</span>}
                  {message.title && <h3>{message.title}</h3>}
                  <p>{message.text}</p>
                  {message.tags && (
                    <div className="message-tags">
                      {message.tags.map((tag) => <span key={tag}>{tag}</span>)}
                    </div>
                  )}
                  {message.products?.length > 0 && (
                    <>
                      <div className="stylist-products">
                        {message.products.map((id, index) => (
                          <StylistProduct
                            key={id}
                            id={id}
                            index={index}
                            onOpen={setQuickViewId}
                            onAdd={(product) =>
                              addToCart(product, {
                                size: product.type === 'Footwear' ? '10' : topSize,
                                open: false,
                              })
                            }
                          />
                        ))}
                      </div>
                      <div className="stylist-look-actions">
                        <Button onClick={() => addMessageLook(message)} size="sm" icon={<ShoppingBag size={14} />}>
                          Add all to bag · ${totalForMessage(message.products).toFixed(2)}
                        </Button>
                        <button onClick={() => notify('Look saved to your profile')}><Heart size={14} /> Save look</button>
                        <button onClick={() => navigate('/try-on')}>Try this look <ArrowRight size={14} /></button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}

            {typing && (
              <div className="message-row assistant">
                <div className="message-avatar"><TwinOrb /></div>
                <div className="message-content">
                  <span className="message-brand"><DecathlonLogo markOnly className="brand-orbit" title="Decathlon" />SMART STYLIST</span>
                  <div className="typing-bubble">
                    <span /><span /><span />
                    <em>Checking your fit and the collection…</em>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-quick-replies">
            {quickReplies.map((reply) => (
              <button key={reply} onClick={() => processPrompt(reply)} disabled={typing}>{reply}</button>
            ))}
          </div>

          <form
            className="stylist-input-bar"
            onSubmit={(event) => {
              event.preventDefault()
              processPrompt(input)
            }}
          >
            <div className="stylist-input-wrap">
              <textarea
                rows={1}
                placeholder="Tell me about your next session…"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    processPrompt(input)
                  }
                }}
                disabled={typing}
              />
              <div className="input-bar-actions">
                <span className="input-context"><Sparkles size={12} /> Using your twin</span>
                <button type="submit" disabled={!input.trim() || typing} aria-label="Send message"><Send size={17} /></button>
              </div>
            </div>
            <p className="chat-disclaimer">Smart Stylist provides fit guidance, not medical advice. Powered by your digital twin.</p>
          </form>
        </section>
      </div>

      <section className="container stylist-lower">
        <div className="stylist-lower-head">
          <div>
            <Eyebrow>THE STYLIST EDIT</Eyebrow>
            <h2>How your stylist thinks.</h2>
          </div>
          <p>Every recommendation balances body fit, sport-specific performance, your preferences and the planet.</p>
        </div>
        <div className="stylist-values">
          <div><span>01</span><Sparkles size={20} /><h3>Fit first</h3><p>Your measurements narrow the field before a single product is suggested.</p></div>
          <div><span>02</span><Heart size={20} /><h3>Preference aware</h3><p>Cut, colour and the way you like gear to feel all shape the edit.</p></div>
          <div><span>03</span><ArrowUpRight size={20} /><h3>Performance led</h3><p>Only gear that meets its sport's demands makes the cut.</p></div>
          <div><span>04</span><Check size={20} /><h3>Lower impact</h3><p>Durable, recycled and Second Life options get a second look.</p></div>
        </div>
      </section>
    </main>
  )
}
