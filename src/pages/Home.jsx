import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Bike,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Footprints,
  Heart,
  Leaf,
  MapPin,
  Mountain,
  RefreshCcw,
  Ruler,
  ScanFace,
  Shirt,
  Sparkles,
  Star,
  Waves,
  Zap,
} from 'lucide-react'
import { useStore } from '../store'
import DecathlonLogo from '../components/DecathlonLogo'
import { categories, getBikeFit, products, stylistPrompts } from '../data'
import {
  Button,
  Eyebrow,
  Link,
  Modal,
  ProductCard,
  SectionHeading,
  StarRating,
} from '../components/UI'
import { AvatarCanvas, BikeCanvas, TwinOrb } from '../components/ThreeScenes'

const heroSwatches = [
  { name: 'Midnight', top: '#101828', bottom: '#3643BA' },
  { name: 'Racing Blue', top: '#3643BA', bottom: '#101828' },
  { name: 'Optic White', top: '#E8EDF3', bottom: '#101828' },
]

function Hero() {
  const { twin, navigate, setQuickViewId } = useStore()
  const [swatch, setSwatch] = useState(0)
  const appearance = useMemo(
    () => ({
      ...twin,
      topColor: heroSwatches[swatch].top,
      bottomColor: heroSwatches[swatch].bottom,
    }),
    [twin, swatch],
  )

  return (
    <section className="hero-section">
      <div className="hero-grid-bg" aria-hidden="true" />
      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="hero-eyebrow">
            <span className="live-indicator"><span /></span>
            AI-POWERED SPORTS SHOPPING
          </div>
          <h1>
            <span>Your Body.</span>
            <span>Your Sport.</span>
            <span className="hero-accent">Your Perfect Fit.</span>
          </h1>
          <p className="hero-subtitle">
            Discover a smarter way to choose sports equipment with your personalized digital twin.
          </p>
          <div className="hero-actions">
            <Button to="/twin" size="lg" icon={<ArrowUpRight size={18} />}>
              Create My Digital Twin
            </Button>
            <Button to="/products" variant="outline" size="lg">
              Explore Products
            </Button>
          </div>
          <div className="hero-proof">
            <div className="avatar-stack" aria-hidden="true">
              <span className="proof-avatar proof-avatar-1">AN</span>
              <span className="proof-avatar proof-avatar-2">MK</span>
              <span className="proof-avatar proof-avatar-3">JS</span>
              <span className="proof-avatar proof-avatar-more">+</span>
            </div>
            <div>
              <div className="proof-stars">
                {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={13} fill="currentColor" />)}
                <strong>4.9</strong>
              </div>
              <span>Trusted by 2.4M athletes worldwide</span>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-stage">
            <div className="stage-topbar">
              <div className="stage-status"><span className="live-indicator"><span /></span> LIVE DIGITAL TWIN</div>
              <span className="stage-id">TWIN / DS-4821</span>
            </div>
            <div className="stage-word" aria-hidden="true">TWIN</div>
            <div className="hero-canvas-wrap">
              <AvatarCanvas appearance={appearance} realistic label={`3D digital twin of a ${twin.height} centimetre athlete wearing a ${heroSwatches[swatch].name.toLowerCase()} kit`} />
            </div>
            <div className="float-card fit-card">
              <div className="fit-ring"><span>98</span><small>%</small></div>
              <div>
                <strong>Fit accuracy</strong>
                <span>tuned to your body</span>
              </div>
            </div>
            <div className="float-card match-card">
              <div className="match-product-image">
                <img src="/images/shoe1.jpg" alt="" />
              </div>
              <div>
                <span className="mini-label">YOUR TOP MATCH</span>
                <strong>AeroRun Pro 2</strong>
                <span className="match-score"><span className="match-dot" /> 98% twin match</span>
              </div>
              <button onClick={() => setQuickViewId('aerorun-pro')} aria-label="View AeroRun Pro 2">
                <ArrowUpRight size={15} />
              </button>
            </div>
            <div className="stage-scan-line" aria-hidden="true" />
            <div className="stage-bottom">
              <div className="stage-hint"><RefreshCcw size={13} /> Drag to rotate</div>
              <div className="stage-swatches">
                {heroSwatches.map((item, i) => (
                  <button
                    key={item.name}
                    className={`stage-swatch ${swatch === i ? 'is-active' : ''}`}
                    style={{ '--swatch': item.top }}
                    onClick={() => setSwatch(i)}
                    aria-label={`Preview ${item.name} kit`}
                    aria-pressed={swatch === i}
                  />
                ))}
                <span>{heroSwatches[swatch].name}</span>
              </div>
            </div>
          </div>
          <button className="hero-side-note" onClick={() => navigate('/try-on')}>
            <span className="vertical-text">VIRTUAL TRY-ON / 01</span>
            <ArrowUpRight size={16} />
          </button>
        </div>
      </div>
      <div className="container hero-metrics">
        <div><strong>2.4M</strong><span>digital twins created</span></div>
        <div><strong>98.2%</strong><span>fit recommendation accuracy</span></div>
        <div><strong>−31%</strong><span>returns with Smart Fit</span></div>
        <div><strong>4.9/5</strong><span>from verified athletes</span></div>
        <div className="hero-metrics-note"><Sparkles size={16} /><span>Built on 12 years of<br />Decathlon fit data</span></div>
      </div>
    </section>
  )
}

function HowItWorks() {
  const steps = [
    {
      number: '01',
      title: 'Map your body',
      description: 'Enter a few measurements or use Smart Scan. Your twin captures proportions, posture and fit preferences in under two minutes.',
      icon: <ScanFace size={24} />,
      to: '/twin',
      action: 'Create your twin',
      visual: 'scan',
    },
    {
      number: '02',
      title: 'Try it on you',
      description: 'See how kit drapes, moves and layers on your exact body. Compare colours and sizes before you add to bag.',
      icon: <Shirt size={24} />,
      to: '/try-on',
      action: 'Open the studio',
      visual: 'tryon',
    },
    {
      number: '03',
      title: 'Get matched',
      description: 'Our AI pairs your twin with gear, bikes and setups that suit your sport, goals and the way you actually move.',
      icon: <Sparkles size={24} />,
      to: '/stylist',
      action: 'Meet your stylist',
      visual: 'match',
    },
  ]
  return (
    <section className="section how-section">
      <div className="container">
        <SectionHeading
          eyebrow="HOW SMART TWIN WORKS"
          title={<>Less guessing.<br />More moving.</>}
          description="Three precise steps between you and gear that feels like it was made for you — because it was."
          action={<Link to="/twin" className="text-link with-arrow">Start your fit <ArrowUpRight size={15} /></Link>}
        />
        <div className="steps-grid" data-reveal>
          {steps.map((step) => (
            <Link to={step.to} className="step-card" key={step.number}>
              <div className="step-card-top">
                <span className="step-number">{step.number}</span>
                <span className="step-icon">{step.icon}</span>
              </div>
              <div className={`step-visual step-visual-${step.visual}`} aria-hidden="true">
                {step.visual === 'scan' && (
                  <div className="scan-illustration">
                    <span className="scan-ring ring-a" />
                    <span className="scan-ring ring-b" />
                    <span className="scan-line" />
                    <ScanFace size={38} />
                    <span className="scan-data data-a">178 cm</span>
                    <span className="scan-data data-b">96 cm</span>
                  </div>
                )}
                {step.visual === 'tryon' && (
                  <div className="tryon-illustration">
                    <span className="garment-shirt"><Shirt size={42} /></span>
                    <span className="garment-tag tag-a">M</span>
                    <span className="garment-tag tag-b">#3643BA</span>
                    <span className="garment-pulse" />
                  </div>
                )}
                {step.visual === 'match' && (
                  <div className="match-illustration">
                    <div className="match-score-big">98<span>%</span></div>
                    <span className="match-label">perfect match</span>
                    <span className="match-bar"><span /></span>
                    <Sparkles size={25} className="match-sparkle" />
                  </div>
                )}
              </div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
              <span className="step-link">{step.action} <ArrowRight size={15} /></span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function CategorySection() {
  return (
    <section className="section category-section">
      <div className="container">
        <SectionHeading
          eyebrow="SHOP BY SPORT"
          title={<>Find your field.</>}
          description="Purpose-built collections for every way you move. Personalised the moment you step inside."
          action={<Link to="/products" className="text-link with-arrow">All sports <ArrowUpRight size={15} /></Link>}
        />
        <div className="category-grid" data-reveal>
          {categories.map((category) => (
            <Link key={category.id} to={`/products?category=${category.id}`} className={`category-card ${category.className}`}>
              <img src={category.image} alt="" loading="lazy" />
              <div className="category-overlay" />
              <div className="category-content">
                <div>
                  <span className="category-index">0{categories.findIndex((c) => c.id === category.id) + 1}</span>
                  <h3>{category.name}</h3>
                  <p>{category.tagline}</p>
                </div>
                <div className="category-bottom">
                  <span>{category.count} products</span>
                  <span className="category-arrow"><ArrowUpRight size={18} /></span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function TryOnShowcase() {
  const { twin } = useStore()
  const [bodyType, setBodyType] = useState('male')
  const [topStyle, setTopStyle] = useState('tee')
  const [topColor, setTopColor] = useState('#101828')
  const [bottomColor, setBottomColor] = useState('#3643BA')
  const isFemale = bodyType === 'female'
  const palette = ['#101828', '#3643BA', '#E8EDF3', '#477A63', '#B0475A']
  const garmentNames = {
    tee: 'CoreTech Training Tee',
    jacket: 'AeroShell Cycling Jacket',
    dress: 'FlowMove Halter Dress',
  }
  const garmentName = garmentNames[topStyle] || garmentNames.tee
  const chooseBody = (next) => {
    setBodyType(next)
    if (next === 'female') {
      setTopStyle('dress')
      setTopColor('#101828')
    } else if (topStyle === 'dress') {
      setTopStyle('tee')
    }
  }

  const appearance = { ...twin, bodyType, topStyle, topColor, bottomColor, bottomStyle: 'shorts' }

  return (
    <section className="tryon-showcase-section">
      <div className="container">
        <div className="tryon-panel" data-reveal>
          <div className="tryon-copy">
            <Eyebrow>VIRTUAL TRY-ON STUDIO</Eyebrow>
            <h2>See it on <em>you.</em><br />Not on a model.</h2>
            <p>
              Your twin is a realistic 3D body built at your proportions. Switch layers and colours and
              see how each piece sits on you — all in real time.
            </p>
            <div className="tryon-features">
              <div><span><Ruler size={16} /></span><p><strong>True-to-body fit</strong> based on your measurements</p></div>
              <div><span><Zap size={16} /></span><p><strong>Instant visual feedback</strong> as you switch size or cut</p></div>
              <div><span><Leaf size={16} /></span><p><strong>Fewer returns</strong> and less guesswork</p></div>
            </div>
            <div className="tryon-controls-inline">
              <div className="inline-control-group">
                <span>Layer</span>
                <div className="segmented small">
                  <button className={topStyle === 'tee' ? 'is-active' : ''} onClick={() => setTopStyle('tee')}>Tee</button>
                  <button className={topStyle === 'jacket' ? 'is-active' : ''} onClick={() => setTopStyle('jacket')}>Jacket</button>
                  {isFemale && (
                    <button className={topStyle === 'dress' ? 'is-active' : ''} onClick={() => setTopStyle('dress')}>Dress</button>
                  )}
                </div>
              </div>
              <div className="inline-control-group">
                <span>Colour</span>
                <div className="swatch-row">
                  {palette.map((color) => (
                    <button
                      key={color}
                      className={`swatch ${topColor === color ? 'is-active' : ''}`}
                      style={{ '--swatch': color }}
                      aria-label={`Try colour ${color}`}
                      onClick={() => setTopColor(color)}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="tryon-actions">
              <Button to="/try-on" icon={<ArrowUpRight size={17} />}>Open Virtual Try-On</Button>
              <span className="tryon-note"><Heart size={14} /> Your look saves automatically</span>
            </div>
          </div>
          <div className="tryon-stage">
            <div className="tryon-stage-top">
              <span className="stage-status dark"><span className="live-indicator"><span /></span> FIT PREVIEW</span>
              <div className="segmented small stage-view-toggle" role="radiogroup" aria-label="Twin body">
                <button role="radio" aria-checked={!isFemale} className={!isFemale ? 'is-active' : ''} onClick={() => chooseBody('male')}>Man</button>
                <button role="radio" aria-checked={isFemale} className={isFemale ? 'is-active' : ''} onClick={() => chooseBody('female')}>Woman</button>
              </div>
            </div>
            <AvatarCanvas
              appearance={appearance}
              view="stage"
              realistic
              label={`Realistic 3D ${isFemale ? 'female' : 'male'} digital twin wearing the ${garmentName}`}
            />
            <div className="tryon-stage-caption">
              <div>
                <span className="mini-label">ON YOUR TWIN</span>
                <strong>{garmentName}</strong>
              </div>
              <div className="tryon-stage-right">
                <span className="match-score"><span className="match-dot" /> 96% match</span>
                <span>Size M</span>
              </div>
            </div>
            {topStyle !== 'dress' && (
              <div className="tryon-color-dock">
                <span>Bottom</span>
                {['#3643BA', '#101828', '#C8D0DA'].map((color) => (
                  <button
                    key={color}
                    className={`stage-swatch ${bottomColor === color ? 'is-active' : ''}`}
                    style={{ '--swatch': color }}
                    onClick={() => setBottomColor(color)}
                    aria-label={`Preview bottom colour ${color}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function BikeFitSection() {
  const { bikeFit, setBikeFit, navigate } = useStore()
  const fit = getBikeFit(bikeFit)

  return (
    <section className="bike-section">
      <div className="container">
        <div className="bike-panel" data-reveal>
          <div className="bike-copy">
            <Eyebrow light>SMART BIKE FIT</Eyebrow>
            <h2>Your body.<br />Dialled into<br /><em>every ride.</em></h2>
            <p>
              Frame size, saddle height, reach. We translate your measurements into a bike setup
              that feels natural from the first pedal stroke.
            </p>
            <div className="bike-fit-control">
              <div className="bike-fit-label">
                <span>Rider height</span>
                <strong>{bikeFit.height} cm</strong>
              </div>
              <input
                type="range"
                min="155"
                max="200"
                value={bikeFit.height}
                onChange={(e) => setBikeFit({ ...bikeFit, height: Number(e.target.value), inseam: Math.round(Number(e.target.value) * 0.46) })}
                aria-label="Rider height in centimetres"
                style={{ '--range-progress': `${((bikeFit.height - 155) / 45) * 100}%` }}
              />
              <div className="range-ends"><span>155 cm</span><span>200 cm</span></div>
            </div>
            <div className="bike-fit-results">
              <div><span>Recommended frame</span><strong>{fit.size}</strong></div>
              <div><span>Saddle height</span><strong>{fit.saddle} cm</strong></div>
              <div><span>Fit confidence</span><strong>{fit.score}%</strong></div>
            </div>
            <div className="bike-actions">
              <Button to="/bike-fit" variant="white" icon={<ArrowRight size={16} />}>Open Smart Bike Fit</Button>
              <button className="bike-link" onClick={() => navigate('/products?category=cycling')}>
                Shop bikes <ArrowUpRight size={15} />
              </button>
            </div>
          </div>
          <div className="bike-stage">
            <div className="bike-stage-label">
              <span className="stage-status dark"><span className="live-indicator"><span /></span> LIVE FIT MODEL</span>
              <span className="bike-discipline">ENDURANCE / {fit.size}</span>
            </div>
            <BikeCanvas label="3D road bike used for smart bike fit" />
            <div className="bike-callout callout-saddle">
              <span>Saddle height</span><strong>{fit.saddle} cm</strong>
            </div>
            <div className="bike-callout callout-reach">
              <span>Reach</span><strong>{fit.reach} mm</strong>
            </div>
            <div className="bike-callout callout-frame">
              <span>Frame</span><strong>{fit.size}</strong>
            </div>
            <div className="bike-drag-hint"><RefreshCcw size={13} /> Drag to inspect</div>
            <div className="bike-stage-footer">
              <span><Bike size={16} /> AeroRoad 900 CF</span>
              <span className="match-score light"><span className="match-dot" /> {fit.score}% fit match</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function StylistShowcase() {
  const { navigate, setStylistSeed } = useStore()
  return (
    <section className="section stylist-section">
      <div className="container">
        <div className="stylist-panel" data-reveal>
          <div className="stylist-copy">
            <Eyebrow>AI STYLIST / ALWAYS ON</Eyebrow>
            <h2>A personal shopper<br />who knows your <em>body.</em></h2>
            <p>
              Tell it where you're training tomorrow. Your stylist combines your twin, your goals
              and real product performance to build the kit — in seconds.
            </p>
            <div className="prompt-chips">
              {stylistPrompts.slice(0, 3).map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => {
                    setStylistSeed(prompt)
                    navigate(`/stylist?q=${encodeURIComponent(prompt)}`)
                  }}
                >
                  {prompt} <ArrowUpRight size={13} />
                </button>
              ))}
            </div>
            <Button
              to="/stylist"
              variant="dark"
              icon={<Sparkles size={16} />}
            >
              Chat with your AI Stylist
            </Button>
          </div>
          <div className="stylist-chat-preview">
            <div className="chat-preview-header">
              <div className="stylist-avatar"><TwinOrb /></div>
              <div>
                <strong>Smart Stylist</strong>
                <span><span className="online-dot" /> Online · knows your twin</span>
              </div>
              <span className="chat-ai-label">AI</span>
            </div>
            <div className="chat-preview-body">
              <div className="chat-bubble user">
                I'm running a wet 10K on Saturday. What should I wear?
              </div>
              <div className="chat-bubble assistant">
                <span className="chat-brand"><DecathlonLogo markOnly className="brand-orbit" title="Decathlon" />SMART STYLIST</span>
                I'd keep it light and weather-ready. Here's a three-piece kit that matches your
                neutral stride and size M twin.
              </div>
              <div className="chat-outfit-preview">
                <div>
                  <img src="/images/jacket1.jpg" alt="" />
                  <span>Shell</span>
                </div>
                <div>
                  <img src="/images/tshirt1.jpg" alt="" />
                  <span>Base layer</span>
                </div>
                <div>
                  <img src="/images/shoe2.jpg" alt="" />
                  <span>Race shoe</span>
                </div>
                <div className="chat-outfit-total">
                  <span>Complete kit</span>
                  <strong>$304.97</strong>
                  <button onClick={() => navigate('/stylist')}>View <ArrowRight size={12} /></button>
                </div>
              </div>
              <div className="chat-typing"><span /><span /><span /> Stylist is checking the forecast</div>
            </div>
            <div className="chat-preview-input">
              <span>Ask about fit, weather, or your next goal…</span>
              <span className="chat-send"><ArrowUpRight size={15} /></span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Recommendations() {
  const { twin } = useStore()
  const railRef = useRef(null)
  const [tab, setTab] = useState('for-you')

  const recProducts = useMemo(() => {
    const pool = products.filter((p) => !p.secondLife)
    if (tab === 'run') return pool.filter((p) => p.category === 'running' || p.type === 'Apparel')
    if (tab === 'essentials') return pool.filter((p) => p.type === 'Apparel' || p.type === 'Accessories' || p.type === 'Equipment')
    return [...pool].sort((a, b) => b.match - a.match).slice(0, 8)
  }, [tab])

  const scrollRail = (direction) => {
    railRef.current?.scrollBy({ left: direction * 380, behavior: 'smooth' })
  }

  return (
    <section className="section recommendations-section">
      <div className="container">
        <SectionHeading
          eyebrow="PERSONALISED FOR YOU"
          title={<>Picked for your <em>{twin.sport.toLowerCase()}</em>.</>}
          description={`Based on your ${twin.height} cm twin, ${twin.fit.toLowerCase()} fit preference and your goal: ${twin.goal.toLowerCase()}.`}
          action={
            <div className="rail-actions">
              <button className="rail-arrow" onClick={() => scrollRail(-1)} aria-label="Previous products"><ChevronLeft size={18} /></button>
              <button className="rail-arrow" onClick={() => scrollRail(1)} aria-label="Next products"><ChevronRight size={18} /></button>
            </div>
          }
        />
        <div className="rec-tabs" role="tablist" aria-label="Recommendation filters">
          <button role="tab" aria-selected={tab === 'for-you'} className={tab === 'for-you' ? 'is-active' : ''} onClick={() => setTab('for-you')}>For you</button>
          <button role="tab" aria-selected={tab === 'run'} className={tab === 'run' ? 'is-active' : ''} onClick={() => setTab('run')}>Run ready</button>
          <button role="tab" aria-selected={tab === 'essentials'} className={tab === 'essentials' ? 'is-active' : ''} onClick={() => setTab('essentials')}>Everyday kit</button>
          <span className="rec-tabs-note"><Sparkles size={13} /> Twin match applied</span>
        </div>
        <div className="product-rail" ref={railRef}>
          {recProducts.map((product, index) => (
            <div className="rail-item" key={product.id}>
              <ProductCard product={product} index={index} />
            </div>
          ))}
        </div>
        <div className="rail-progress"><span /></div>
      </div>
    </section>
  )
}

function TradeInModal({ open, onClose }) {
  const { notify } = useStore()
  const [category, setCategory] = useState('Footwear')
  const [condition, setCondition] = useState('Great')
  const [submitted, setSubmitted] = useState(false)
  const values = { Footwear: 28, Apparel: 14, 'Bike & equipment': 86 }
  const multiplier = { Good: 0.72, Great: 1, 'Like new': 1.28 }
  const estimate = Math.round(values[category] * multiplier[condition])

  useEffect(() => {
    if (!open) setSubmitted(false)
  }, [open])

  return (
    <Modal open={open} onClose={onClose} className="tradein-modal" labelledBy="tradein-title">
      {!submitted ? (
        <>
          <Eyebrow>SECOND LIFE / TRADE-IN</Eyebrow>
          <h2 id="tradein-title">Give your gear a second life.</h2>
          <p>Tell us what you've got and we'll estimate its trade-in value. Free pickup, responsible renewal, more sport.</p>
          <div className="tradein-fields">
            <div>
              <span className="option-label">Category</span>
              <div className="segmented">
                {Object.keys(values).map((item) => (
                  <button key={item} className={category === item ? 'is-active' : ''} onClick={() => setCategory(item)}>{item}</button>
                ))}
              </div>
            </div>
            <div>
              <span className="option-label">Condition</span>
              <div className="segmented">
                {Object.keys(multiplier).map((item) => (
                  <button key={item} className={condition === item ? 'is-active' : ''} onClick={() => setCondition(item)}>{item}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="tradein-estimate">
            <span>Estimated value</span>
            <strong>Up to ${estimate}</strong>
            <small>in Smart Twin credit</small>
          </div>
          <Button
            onClick={() => {
              setSubmitted(true)
              notify('Trade-in request started. Check your profile for next steps.')
            }}
            icon={<ArrowRight size={16} />}
          >
            Book a free pickup
          </Button>
          <p className="modal-fineprint">Final value confirmed after inspection. This is a demo estimate.</p>
        </>
      ) : (
        <div className="tradein-success">
          <div className="success-icon"><Check size={28} /></div>
          <h2>Pickup request started.</h2>
          <p>We've saved your {category.toLowerCase()} trade-in. Our team will confirm your free pickup within 24 hours.</p>
          <div className="tradein-success-value"><span>Estimated credit</span><strong>${estimate}</strong></div>
          <Button onClick={onClose} variant="dark">Done</Button>
        </div>
      )}
    </Modal>
  )
}

function Sustainability() {
  const [tradeInOpen, setTradeInOpen] = useState(false)
  return (
    <section className="sustain-section">
      <div className="container">
        <div className="sustain-panel" data-reveal>
          <div className="sustain-image">
            <img src="/images/sustain.jpg" alt="Sportswear being sorted for a second life" loading="lazy" />
            <div className="sustain-image-badge"><Leaf size={17} /><span>SECOND LIFE<br /><strong>Certified renewal</strong></span></div>
          </div>
          <div className="sustain-copy">
            <Eyebrow>MORE PLAY, LESS WASTE</Eyebrow>
            <h2>Good gear<br />deserves a<br /><em>second lap.</em></h2>
            <p>
              Trade in what you've outgrown, repair what you love, and shop certified renewed kit.
              Better for your kit bag. Better for the planet.
            </p>
            <div className="sustain-stats">
              <div><strong>1.2M</strong><span>items given a second life</span></div>
              <div><strong>42%</strong><span>lower carbon vs. new</span></div>
              <div><strong>2 yrs</strong><span>guarantee on renewed gear</span></div>
            </div>
            <div className="sustain-actions">
              <Button onClick={() => setTradeInOpen(true)} icon={<RefreshCcw size={16} />}>Estimate my trade-in</Button>
              <Link to="/products?secondLife=1" className="text-link with-arrow">Shop Second Life <ArrowUpRight size={15} /></Link>
            </div>
          </div>
        </div>
      </div>
      <TradeInModal open={tradeInOpen} onClose={() => setTradeInOpen(false)} />
    </section>
  )
}

function FinalCTA() {
  return (
    <section className="final-cta-section">
      <div className="container">
        <div className="final-cta" data-reveal>
          <div className="final-cta-bg" aria-hidden="true">FIT</div>
          <TwinOrb className="final-orb" />
          <Eyebrow>YOUR NEXT MOVE</Eyebrow>
          <h2>Your perfect fit<br />is one scan away.</h2>
          <p>Join 2.4 million athletes who stopped guessing and started moving.</p>
          <div className="final-cta-actions">
            <Button to="/twin" size="lg" variant="white" icon={<ArrowUpRight size={18} />}>Create My Digital Twin</Button>
            <Button to="/products" size="lg" variant="outline-light">Explore Products</Button>
          </div>
          <div className="final-cta-trust">
            <span><Check size={14} /> Free to create</span>
            <span><Check size={14} /> Private by design</span>
            <span><Check size={14} /> Takes under 2 minutes</span>
          </div>
          <div className="final-cta-locations"><MapPin size={14} /> Available in 70 countries</div>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  useEffect(() => {
    const items = document.querySelectorAll('[data-reveal]')
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12 },
    )
    items.forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <Hero />
      <HowItWorks />
      <CategorySection />
      <TryOnShowcase />
      <BikeFitSection />
      <StylistShowcase />
      <Recommendations />
      <Sustainability />
      <FinalCTA />
    </>
  )
}
