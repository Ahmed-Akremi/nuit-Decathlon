import React, { useEffect, useMemo, useRef, useState } from 'react'
import DecathlonLogo from './DecathlonLogo'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bike,
  Check,
  ChevronDown,
  CreditCard,
  Heart,
  Leaf,
  Lock,
  Menu,
  Minus,
  Package,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react'
import { useStore } from '../store'
import { products, categories } from '../data'
import { Button, IconButton, Link, Modal } from './UI'

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'My Digital Twin', to: '/twin' },
  { label: 'Virtual Try-On', to: '/try-on' },
  { label: 'Smart Bike Fit', to: '/bike-fit' },
  { label: 'Product Explorer', to: '/products' },
  { label: 'AI Stylist', to: '/stylist' },
  { label: 'My Profile', to: '/profile' },
]

function Logo({ onClick }) {
  return (
    <Link to="/" className="brand" onClick={onClick} aria-label="Decathlon Smart Twin home">
      <DecathlonLogo className="brand-logo" title="Decathlon" />
      <span className="brand-divider" aria-hidden="true" />
      <span className="brand-smart">SMART<span>TWIN</span></span>
    </Link>
  )
}

export function Header() {
  const { route, navigate, cartCount, setCartOpen, setSearchOpen, mobileNavOpen, setMobileNavOpen } = useStore()
  const activePath = route.path
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMobileNavOpen(false)
  }, [route.path, setMobileNavOpen])

  useEffect(() => {
    document.body.style.overflow = mobileNavOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileNavOpen])

  return (
    <>
      <div className="announcement-bar">
        <div className="container announcement-inner">
          <span><Sparkles size={13} /> Smart Twin 2.0 is here. Meet your perfect fit.</span>
          <button onClick={() => navigate('/twin')}>Create your twin <ArrowRight size={13} /></button>
        </div>
      </div>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="container header-inner">
          <Logo />
          <nav className="desktop-nav" aria-label="Main navigation">
            {navLinks.slice(1, 6).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`nav-link ${activePath === item.to ? 'is-active' : ''}`}
                aria-current={activePath === item.to ? 'page' : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            <IconButton label="Search products" className="header-icon" onClick={() => setSearchOpen(true)}>
              <Search size={19} />
            </IconButton>
            <Link to="/profile" className={`header-icon header-profile-link ${activePath === '/profile' ? 'is-active' : ''}`} aria-label="My profile">
              <User size={19} />
            </Link>
            <button className="header-icon cart-trigger" onClick={() => setCartOpen(true)} aria-label={`Open shopping bag, ${cartCount} items`}>
              <ShoppingBag size={19} />
              {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
            </button>
            <button className="mobile-menu-trigger" onClick={() => setMobileNavOpen(true)} aria-label="Open menu">
              <Menu size={23} />
            </button>
          </div>
        </div>
      </header>

      <div className={`mobile-nav ${mobileNavOpen ? 'is-open' : ''}`} aria-hidden={!mobileNavOpen}>
        <div className="mobile-nav-top">
          <Logo onClick={() => setMobileNavOpen(false)} />
          <IconButton label="Close menu" onClick={() => setMobileNavOpen(false)}>
            <X size={24} />
          </IconButton>
        </div>
        <div className="mobile-nav-links">
          {navLinks.map((item, i) => (
            <Link
              key={item.to}
              to={item.to}
              className={activePath === item.to ? 'is-active' : ''}
              onClick={() => setMobileNavOpen(false)}
              style={{ '--delay': `${i * 45}ms` }}
            >
              <span>{String(i + 1).padStart(2, '0')}</span>
              {item.label}
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </div>
        <div className="mobile-nav-footer">
          <Button to="/twin" onClick={() => setMobileNavOpen(false)} icon={<ArrowRight size={17} />}>
            Create my digital twin
          </Button>
          <p>Personalised sport. Measured precisely.</p>
        </div>
      </div>
    </>
  )
}

export function Footer() {
  const { notify, navigate } = useStore()
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const [policy, setPolicy] = useState(null)

  const subscribe = (event) => {
    event.preventDefault()
    if (!email.includes('@')) {
      notify('Please enter a valid email address', 'error')
      return
    }
    setSubscribed(true)
    notify('You are on the list. Welcome to Smart Twin.')
  }

  const openPolicy = (title, content) => {
    setPolicy({ title, content })
  }

  return (
    <footer className="site-footer">
      <div className="container footer-newsletter">
        <div>
          <span className="footer-kicker">THE SMART TWIN EDIT</span>
          <h2>Better fit. Better sport.<br />In your inbox.</h2>
        </div>
        <div className="footer-newsletter-form-wrap">
          <p>Training notes, gear drops and early access — selected for your twin, not everyone else.</p>
          {subscribed ? (
            <div className="newsletter-success"><Check size={18} /> You're subscribed. See you in the starting blocks.</div>
          ) : (
            <form className="newsletter-form" onSubmit={subscribe} noValidate>
              <label className="sr-only" htmlFor="newsletter-email">Email address</label>
              <input
                id="newsletter-email"
                type="email"
                placeholder="Your email address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <button type="submit">Subscribe <ArrowRight size={16} /></button>
            </form>
          )}
          <span className="newsletter-fineprint">By subscribing you agree to our privacy policy. Unsubscribe anytime.</span>
        </div>
      </div>

      <div className="container footer-main">
        <div className="footer-brand-column">
          <Logo />
          <p>Sport made personal. Powered by your digital twin, built for the way you move.</p>
          <div className="footer-socials">
            <a href="https://www.instagram.com/decathlon" target="_blank" rel="noreferrer" aria-label="Instagram">IG</a>
            <a href="https://www.youtube.com/decathlon" target="_blank" rel="noreferrer" aria-label="YouTube">YT</a>
            <a href="https://www.strava.com" target="_blank" rel="noreferrer" aria-label="Strava">ST</a>
          </div>
        </div>
        <div className="footer-links-grid">
          <div>
            <h4>Shop</h4>
            <Link to="/products?category=running">Running</Link>
            <Link to="/products?category=cycling">Cycling</Link>
            <Link to="/products?category=training">Training</Link>
            <Link to="/products?category=outdoor">Outdoor</Link>
            <Link to="/products?secondLife=1">Second Life</Link>
          </div>
          <div>
            <h4>Smart Twin</h4>
            <Link to="/twin">Digital Twin</Link>
            <Link to="/try-on">Virtual Try-On</Link>
            <Link to="/bike-fit">Smart Bike Fit</Link>
            <Link to="/stylist">AI Stylist</Link>
          </div>
          <div>
            <h4>Support</h4>
            <button onClick={() => notify('Our fit experts are available 24/7 at fit@smarttwin.com', 'neutral')}>Fit help</button>
            <Link to="/profile">Orders & returns</Link>
            <button onClick={() => notify('Size guide opened from any product quick view', 'neutral')}>Size guide</button>
            <a href="mailto:hello@smarttwin.com">Contact us</a>
          </div>
          <div>
            <h4>Company</h4>
            <button onClick={() => openPolicy('Our mission', 'We believe the best gear is the gear that fits. DECATHLON SMART TWIN pairs human-centred design with responsible technology to make sport more accessible, more personal and more sustainable.')}>Our mission</button>
            <button onClick={() => openPolicy('Sustainability', 'From Second Life renewal to recycled materials and repairable design, we are working to keep sports gear in play for longer. Every twin saved also means fewer returns and less waste.')}>Sustainability</button>
            <button onClick={() => openPolicy('Careers', 'We are a multidisciplinary team of designers, engineers and athletes building the next generation of sports retail. Open roles are listed on the Decathlon careers site.')}>Careers</button>
          </div>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© 2026 Decathlon Smart Twin. Concept experience.</span>
        <div>
          <button onClick={() => openPolicy('Privacy', 'Your body data belongs to you. Smart Twin measurements are stored securely on your device for this prototype and are used only to personalise fit and product recommendations. We never sell personal data.')}>Privacy</button>
          <button onClick={() => openPolicy('Terms', 'This concept storefront is a demonstration of the Decathlon Smart Twin experience. Prices, availability and delivery estimates are illustrative. Returns are accepted within 30 days in unused condition.')}>Terms</button>
          <button onClick={() => openPolicy('Accessibility', 'Smart Twin is designed to WCAG 2.2 AA principles: keyboard navigation, visible focus states, reduced-motion support and semantic structure. If you need assistance, contact accessibility@smarttwin.com.')}>Accessibility</button>
        </div>
        <span className="footer-region">United States / USD</span>
      </div>

      <Modal open={Boolean(policy)} onClose={() => setPolicy(null)} className="policy-modal" labelledBy="policy-title">
        {policy && (
          <>
            <span className="policy-brand"><DecathlonLogo className="policy-logo" title="Decathlon" /><span>SMART TWIN</span></span>
            <h2 id="policy-title">{policy.title}</h2>
            <p>{policy.content}</p>
            <Button onClick={() => setPolicy(null)} variant="dark">Close</Button>
          </>
        )}
      </Modal>
    </footer>
  )
}

export function SearchOverlay() {
  const { searchOpen, setSearchOpen, setQuickViewId, navigate } = useStore()
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (!searchOpen) {
      setQuery('')
      return
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60)
    const onKey = (event) => {
      if (event.key === 'Escape') setSearchOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [searchOpen, setSearchOpen])

  const results = useMemo(() => {
    if (!query.trim()) return products.slice(0, 4)
    const q = query.toLowerCase()
    return products.filter((p) =>
      `${p.name} ${p.category} ${p.type} ${p.subtitle}`.toLowerCase().includes(q),
    ).slice(0, 6)
  }, [query])

  if (!searchOpen) return null

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label="Search the store">
      <div className="search-overlay-top">
        <div className="container search-input-wrap">
          <Search size={26} />
          <input
            ref={inputRef}
            type="search"
            placeholder="Search gear, sports, collections…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && query.trim()) {
                setSearchOpen(false)
                navigate(`/products?q=${encodeURIComponent(query.trim())}`)
              }
            }}
            aria-label="Search products"
          />
          <button onClick={() => setSearchOpen(false)} aria-label="Close search"><X size={23} /></button>
        </div>
      </div>
      <div className="container search-results">
        <div className="search-results-head">
          <span>{query.trim() ? `${results.length} results` : 'Popular right now'}</span>
          {query.trim() && (
            <button
              onClick={() => {
                setSearchOpen(false)
                navigate(`/products?q=${encodeURIComponent(query.trim())}`)
              }}
            >
              View all results <ArrowRight size={14} />
            </button>
          )}
        </div>
        <div className="search-result-grid">
          {results.map((product) => (
            <button
              key={product.id}
              className="search-result-card"
              onClick={() => {
                setSearchOpen(false)
                setQuickViewId(product.id)
              }}
            >
              <img src={product.image} alt="" />
              <div>
                <span>{product.type}</span>
                <strong>{product.name}</strong>
                <em>${product.price.toLocaleString()}</em>
              </div>
              <ArrowUpRight size={17} />
            </button>
          ))}
          {!results.length && (
            <div className="search-empty">
              <p>No products match “{query}”.</p>
              <span>Try “running”, “cycling” or “training”.</span>
            </div>
          )}
        </div>
        <div className="search-suggestions">
          <span>Trending searches</span>
          {['AeroRun Pro', 'Bike fit', 'Training tights', 'Second Life'].map((term) => (
            <button key={term} onClick={() => setQuery(term)}>{term}</button>
          ))}
        </div>
      </div>
    </div>
  )
}

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateQty,
    removeFromCart,
    placeOrder,
    notify,
    navigate,
  } = useStore()
  const [view, setView] = useState('bag')
  const [order, setOrder] = useState(null)
  const [form, setForm] = useState({ name: 'Alex Morgan', email: 'alex@example.com', address: '18 Market Street', city: 'San Francisco', zip: '94103' })
  const [promo, setPromo] = useState('')
  const [promoApplied, setPromoApplied] = useState(false)

  const items = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId)
      // Pack offers carry their own price per cart line.
      return { ...item, product: product && item.unitPrice ? { ...product, price: item.unitPrice } : product }
    })
    .filter((item) => item.product)
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.qty, 0)
  const shipping = subtotal >= 75 || subtotal === 0 ? 0 : 5.99
  const discount = promoApplied ? subtotal * 0.1 : 0
  const total = subtotal + shipping - discount
  const freeShipRemaining = Math.max(0, 75 - subtotal)

  useEffect(() => {
    if (!cartOpen) return
    const onKey = (event) => {
      if (event.key === 'Escape') setCartOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [cartOpen, setCartOpen])

  useEffect(() => {
    if (!cartOpen && view !== 'bag') {
      setView('bag')
      setOrder(null)
    }
  }, [cartOpen, view])

  const close = () => setCartOpen(false)

  const submitCheckout = (event) => {
    event.preventDefault()
    if (!form.name.trim() || !form.email.includes('@') || !form.address.trim()) {
      notify('Please complete your delivery details', 'error')
      return
    }
    const placed = placeOrder(form, total)
    if (placed) {
      setOrder(placed)
      setView('success')
      setPromo('')
      setPromoApplied(false)
    }
  }

  return (
    <>
      <div className={`drawer-backdrop ${cartOpen ? 'is-open' : ''}`} onClick={close} aria-hidden="true" />
      <aside className={`cart-drawer ${cartOpen ? 'is-open' : ''}`} aria-hidden={!cartOpen} aria-label="Shopping bag">
        <div className="cart-header">
          <div>
            {view === 'checkout' && (
              <button className="drawer-back" onClick={() => setView('bag')} aria-label="Back to bag">
                <ArrowLeft size={18} />
              </button>
            )}
            <span className="eyebrow">{view === 'checkout' ? 'SECURE CHECKOUT' : view === 'success' ? 'ORDER CONFIRMED' : 'YOUR BAG'}</span>
            <h2>{view === 'bag' ? `Your bag ${items.length ? `(${items.length})` : ''}` : view === 'checkout' ? 'Delivery details' : 'You’re all set.'}</h2>
          </div>
          <IconButton label="Close bag" onClick={close}><X size={22} /></IconButton>
        </div>

        {view === 'success' ? (
          <div className="checkout-success">
            <div className="success-icon"><Check size={32} /></div>
            <span className="eyebrow">THANK YOU, {form.name.split(' ')[0].toUpperCase()}</span>
            <h3>Your gear is on its way.</h3>
            <p>Order <strong>{order?.id}</strong> is confirmed. A receipt has been sent to {form.email}.</p>
            <div className="success-details">
              <div><Truck size={17} /><span>Free express delivery<br /><strong>Arrives in 2–3 days</strong></span></div>
              <div><Leaf size={17} /><span>Lower-impact shipping<br /><strong>Consolidated packaging</strong></span></div>
            </div>
            <Button
              onClick={() => {
                close()
                navigate('/profile')
              }}
              icon={<ArrowRight size={16} />}
            >
              Track your order
            </Button>
            <button className="text-link centered" onClick={close}>Continue shopping</button>
          </div>
        ) : items.length === 0 ? (
          <div className="cart-empty">
            <div className="cart-empty-icon"><ShoppingBag size={30} /></div>
            <h3>Your bag is empty</h3>
            <p>Your next favourite piece of kit is waiting. Let your twin help you find it.</p>
            <Button
              onClick={() => {
                close()
                navigate('/products')
              }}
              icon={<ArrowRight size={16} />}
            >
              Explore products
            </Button>
            <button
              className="text-link centered"
              onClick={() => {
                close()
                navigate('/stylist')
              }}
            >
              Ask the AI Stylist instead
            </button>
          </div>
        ) : view === 'checkout' ? (
          <form className="checkout-form" onSubmit={submitCheckout} noValidate>
            <div className="checkout-progress">
              <span className="is-done"><Check size={12} /> Bag</span>
              <span className="is-active">2 Delivery</span>
              <span>3 Payment</span>
            </div>
            <div className="checkout-section">
              <label>Full name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <label>Email address<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
              <label>Street address<input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
              <div className="form-row">
                <label>City<input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label>
                <label>ZIP<input value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} /></label>
              </div>
            </div>
            <div className="checkout-section">
              <div className="checkout-section-title"><Truck size={16} /> Delivery</div>
              <label className="radio-card is-selected">
                <input type="radio" checked readOnly />
                <span><strong>Standard express</strong><small>2–3 business days</small></span>
                <em>{shipping ? `$${shipping.toFixed(2)}` : 'Free'}</em>
              </label>
              <label className="radio-card">
                <input type="radio" readOnly />
                <span><strong>Smart locker pickup</strong><small>Collect at your convenience</small></span>
                <em>Free</em>
              </label>
            </div>
            <div className="checkout-section">
              <div className="checkout-section-title"><CreditCard size={16} /> Payment</div>
              <div className="demo-payment">
                <Lock size={18} />
                <div>
                  <strong>Secure demo checkout</strong>
                  <span>No payment will be taken in this experience.</span>
                </div>
              </div>
            </div>
            <div className="checkout-summary">
              <div><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
              <div><span>Delivery</span><span>{shipping ? `$${shipping.toFixed(2)}` : 'Free'}</span></div>
              {discount > 0 && <div className="discount"><span>SMART10</span><span>−${discount.toFixed(2)}</span></div>}
              <div className="checkout-total"><span>Total</span><span>${total.toFixed(2)}</span></div>
            </div>
            <Button type="submit" icon={<Lock size={15} />}>Place order — ${total.toFixed(2)}</Button>
            <p className="checkout-fineprint"><ShieldCheck size={14} /> 30-day returns. Secure, encrypted checkout.</p>
          </form>
        ) : (
          <>
            <div className="free-shipping-meter">
              <div>
                {freeShipRemaining > 0 ? (
                  <span>You’re <strong>${freeShipRemaining.toFixed(2)}</strong> away from free delivery</span>
                ) : (
                  <span><Check size={14} /> You’ve unlocked free delivery</span>
                )}
                <span>{Math.min(100, Math.round((subtotal / 75) * 100))}%</span>
              </div>
              <div className="meter-track"><span style={{ width: `${Math.min(100, (subtotal / 75) * 100)}%` }} /></div>
            </div>
            <div className="cart-items">
              {items.map((item) => (
                <article className="cart-item" key={item.key}>
                  <button className="cart-item-image" onClick={() => { close(); navigate('/products') }}>
                    <img src={item.product.image} alt="" />
                  </button>
                  <div className="cart-item-info">
                    <div className="cart-item-top">
                      <div>
                        <strong>{item.product.name}</strong>
                        <span>{item.color} · Size {item.size}</span>
                      </div>
                      <button onClick={() => removeFromCart(item.key)} aria-label={`Remove ${item.product.name}`}><Trash2 size={15} /></button>
                    </div>
                    <div className="cart-item-bottom">
                      <div className="qty-stepper small">
                        <button onClick={() => updateQty(item.key, item.qty - 1)} aria-label="Decrease quantity"><Minus size={12} /></button>
                        <span>{item.qty}</span>
                        <button onClick={() => updateQty(item.key, item.qty + 1)} aria-label="Increase quantity"><Plus size={12} /></button>
                      </div>
                      <strong>${(item.product.price * item.qty).toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <div className="cart-promo">
              <input placeholder="Promo code (try SMART10)" value={promo} onChange={(e) => setPromo(e.target.value)} />
              <button
                onClick={() => {
                  if (promo.trim().toUpperCase() === 'SMART10') {
                    setPromoApplied(true)
                    notify('Promo SMART10 applied — 10% off')
                  } else {
                    notify('That code is not valid. Try SMART10.', 'error')
                  }
                }}
              >
                Apply
              </button>
            </div>
            <div className="cart-summary">
              <div><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
              <div><span>Delivery</span><span>{shipping ? `$${shipping.toFixed(2)}` : 'Free'}</span></div>
              {promoApplied && <div className="discount"><span>SMART10</span><span>−${discount.toFixed(2)}</span></div>}
              <div className="cart-total"><span>Total</span><span>${total.toFixed(2)}</span></div>
            </div>
            <Button className="checkout-btn" onClick={() => setView('checkout')} icon={<ArrowRight size={17} />}>
              Checkout
            </Button>
            <div className="cart-trust">
              <span><Truck size={15} /> Free returns</span>
              <span><ShieldCheck size={15} /> Secure payment</span>
              <span><Leaf size={15} /> Lower-impact delivery</span>
            </div>
          </>
        )}
      </aside>
    </>
  )
}

export function Toast() {
  const { toast } = useStore()
  if (!toast) return null
  return (
    <div className={`toast toast-${toast.tone}`} role="status" aria-live="polite">
      <span className="toast-icon">
        {toast.tone === 'error' ? <X size={15} /> : toast.tone === 'neutral' ? <Sparkles size={15} /> : <Check size={15} />}
      </span>
      <span>{toast.message}</span>
    </div>
  )
}

const policyContent = {
  '/privacy': {
    eyebrow: 'YOUR DATA, YOUR TWIN',
    title: 'Privacy, by design.',
    body: 'Your body measurements belong to you. In this prototype, twin data is stored locally on your device and is never transmitted. In production, Smart Twin uses encrypted storage, granular consent and one-tap deletion. We do not sell personal data.',
    points: ['Body data is used only to personalise fit and recommendations', 'You can delete your twin at any time', 'No third-party advertising profiles are built from your measurements'],
  },
  '/terms': {
    eyebrow: 'THE FINE PRINT',
    title: 'Terms of use.',
    body: 'DECATHLON SMART TWIN is a concept shopping experience. Product availability, recommended sizes and delivery estimates are illustrative. Virtual try-on is a visual guide, not a substitute for physical fit. Returns are accepted within 30 days in unused condition.',
    points: ['Prices shown in USD', 'Fit recommendations are guidance, not a guarantee', '30-day returns on eligible products'],
  },
  '/accessibility': {
    eyebrow: 'SPORT IS FOR EVERYONE',
    title: 'Built to include.',
    body: 'Smart Twin is designed around WCAG 2.2 AA principles, with keyboard navigation, visible focus states, reduced-motion support and semantic structure. If something gets in your way, tell us.',
    points: ['Keyboard and screen-reader friendly', 'Reduced-motion preferences respected', 'Support at accessibility@smarttwin.com'],
  },
  '/careers': {
    eyebrow: 'BUILD THE FUTURE OF FIT',
    title: 'Do your best work here.',
    body: 'We are designers, engineers, data scientists and athletes building a more personal and sustainable sports retail experience. This concept page would connect to live roles at Decathlon.',
    points: ['Flexible, sport-friendly working', 'Global, multidisciplinary teams', 'A mission measured in human movement'],
  },
}

export function InfoPage() {
  const { route, navigate } = useStore()
  const content = policyContent[route.path] || policyContent['/privacy']
  return (
    <main className="info-page">
      <div className="container info-page-inner">
        <span className="eyebrow">{content.eyebrow}</span>
        <h1>{content.title}</h1>
        <p className="info-lede">{content.body}</p>
        <div className="info-points">
          {content.points.map((point, i) => (
            <div key={point}><span>{String(i + 1).padStart(2, '0')}</span><p>{point}</p></div>
          ))}
        </div>
        <div className="info-actions">
          <Button to="/" variant="dark" icon={<ArrowLeft size={16} />}>Back to Smart Twin</Button>
          <Button to="/twin" variant="outline">Create your twin</Button>
        </div>
      </div>
    </main>
  )
}
