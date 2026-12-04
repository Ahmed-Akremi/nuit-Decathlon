import React, { useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Download,
  Heart,
  Leaf,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Ruler,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  UserRound,
  X,
} from 'lucide-react'
import { useStore } from '../store'
import {
  getBikeFit,
  getRecommendedSize,
  initialTwin,
  products,
} from '../data'
import { AvatarCanvas } from '../components/ThreeScenes'
import { Button, Eyebrow, Modal, ProductCard } from '../components/UI'

const tabs = ['Overview', 'My Twin', 'Wishlist', 'Orders', 'Saved Looks', 'Settings']

const timelineSteps = ['Order confirmed', 'Quality check', 'On the way', 'Delivered']

export default function Profile() {
  const {
    twin,
    setTwin,
    look,
    setLook,
    wishlist,
    toggleWishlist,
    orders,
    savedLooks,
    booking,
    cart,
    addManyToCart,
    setCartOpen,
    notify,
    navigate,
    setQuickViewId,
  } = useStore()
  const [tab, setTab] = useState('Overview')
  const [editOpen, setEditOpen] = useState(false)
  const [trackOrder, setTrackOrder] = useState(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [profile, setProfile] = useState({ name: 'Alex Morgan', email: 'alex.morgan@example.com', location: 'San Francisco, CA' })
  const [draftProfile, setDraftProfile] = useState(profile)
  const [settings, setSettings] = useState({ orderUpdates: true, fitTips: true, productDrops: false, shareTwin: false, analytics: false })

  const topSize = getRecommendedSize(twin, 'top')
  const bottomSize = getRecommendedSize(twin, 'bottom')
  const bikeFit = useMemo(() => getBikeFit(twin), [twin])
  const initials = profile.name.split(' ').map((n) => n[0]).join('').slice(0, 2)
  const wishlistProducts = products.filter((p) => wishlist.includes(p.id))
  const totalSpent = orders.reduce((sum, order) => sum + order.total, 0)
  const recentOrder = orders[0]

  const reorder = (order) => {
    const items = order.items
      .map((item) => {
        const product = products.find((p) => p.id === item.productId)
        return product ? { product, size: item.size, color: item.color } : null
      })
      .filter(Boolean)
    if (!items.length) return
    addManyToCart(items)
    setCartOpen(true)
  }

  const downloadData = () => {
    const payload = JSON.stringify({ profile, twin, bikeFit, wishlist, orders, savedLooks }, null, 2)
    const blob = new Blob([payload], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'smart-twin-profile.json'
    a.click()
    URL.revokeObjectURL(url)
    notify('Your Smart Twin data has been downloaded')
  }

  const confirmDeleteTwin = () => {
    setTwin({ ...initialTwin })
    setDeleteOpen(false)
    notify('Your twin has been reset', 'neutral')
    navigate('/twin')
  }

  return (
    <main className="profile-page">
      <div className="container profile-shell">
        <section className="profile-hero-card">
          <div className="profile-hero-pattern" aria-hidden="true">ST</div>
          <div className="profile-hero-top">
            <div className="profile-identity">
              <div className="profile-avatar-large">
                <span>{initials}</span>
                <span className="profile-verified"><Check size={11} /></span>
              </div>
              <div>
                <div className="profile-name-row">
                  <h1>{profile.name}</h1>
                  <span className="member-pill">SMART MEMBER</span>
                </div>
                <p><MapPin size={14} /> {profile.location} <span>·</span> Member since 2024</p>
              </div>
            </div>
            <div className="profile-hero-actions">
              <button onClick={() => { setDraftProfile(profile); setEditOpen(true) }}><Pencil size={15} /> Edit profile</button>
              <button onClick={() => setTab('Settings')} aria-label="Open settings"><Settings size={17} /></button>
            </div>
          </div>
          <div className="profile-hero-stats">
            <div><span>Twin confidence</span><strong>98.4%</strong><small>+2.1% this month</small></div>
            <div><span>Saved looks</span><strong>{savedLooks.length || 3}</strong><small>Ready to wear</small></div>
            <div><span>Orders</span><strong>{orders.length}</strong><small>All time</small></div>
            <div><span>Lower-impact miles</span><strong>−31%</strong><small>vs. average shopper</small></div>
          </div>
        </section>

        <div className="profile-tabs" role="tablist" aria-label="Profile sections">
          {tabs.map((item) => (
            <button
              key={item}
              role="tab"
              aria-selected={tab === item}
              className={tab === item ? 'is-active' : ''}
              onClick={() => setTab(item)}
            >
              {item}
              {item === 'Wishlist' && wishlistProducts.length > 0 && <span>{wishlistProducts.length}</span>}
              {item === 'Orders' && orders.length > 0 && <span>{orders.length}</span>}
            </button>
          ))}
        </div>

        {tab === 'Overview' && (
          <div className="profile-tab-content">
            <div className="profile-overview-grid">
              <div className="profile-twin-card">
                <div className="profile-card-head">
                  <div><Eyebrow>MY DIGITAL TWIN</Eyebrow><h2>Alex's Twin</h2></div>
                  <span className="profile-live"><span className="online-dot" /> Live</span>
                </div>
                <div className="profile-twin-visual">
                  <AvatarCanvas appearance={twin} realistic label="Profile view of your digital twin" />
                  <span className="profile-twin-id">DS-4821</span>
                  <div className="profile-twin-score"><strong>98</strong><span>% fit<br />accuracy</span></div>
                </div>
                <div className="profile-twin-measures">
                  <div><span>Height</span><strong>{twin.height} cm</strong></div>
                  <div><span>Chest</span><strong>{twin.chest} cm</strong></div>
                  <div><span>Waist</span><strong>{twin.waist} cm</strong></div>
                  <div><span>Inseam</span><strong>{twin.inseam} cm</strong></div>
                </div>
                <div className="profile-twin-sizes">
                  <span>Top <strong>{topSize}</strong></span>
                  <span>Bottom <strong>{bottomSize}</strong></span>
                  <span>Bike <strong>{bikeFit.size}</strong></span>
                  <span>{twin.fit} fit</span>
                </div>
                <div className="profile-twin-actions">
                  <Button to="/twin" icon={<Pencil size={15} />}>Edit twin</Button>
                  <Button to="/try-on" variant="outline">Try on gear</Button>
                </div>
              </div>

              <div className="profile-overview-right">
                <div className="profile-next-card">
                  <div className="profile-card-head">
                    <div><Eyebrow>NEXT SESSION</Eyebrow><h3>{booking ? 'Bike fit booked' : 'Ready for a real fit?'}</h3></div>
                    <span className="next-icon"><Calendar size={18} /></span>
                  </div>
                  {booking ? (
                    <>
                      <div className="next-session-date"><strong>{booking.slot}</strong><span>{booking.location}</span></div>
                      <p>{booking.type} · {booking.fit}</p>
                      <div className="next-actions">
                        <button onClick={() => notify('Calendar invitation sent to ' + profile.email)}><Calendar size={14} /> Add to calendar</button>
                        <button onClick={() => { setTab('Overview'); navigate('/bike-fit') }}>Reschedule</button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p>Get your saddle height, reach and frame size dialled in by a certified fit specialist. Free for Smart Twin members.</p>
                      <Button to="/bike-fit" variant="dark" icon={<ArrowRight size={15} />}>Book a free fit</Button>
                    </>
                  )}
                </div>

                <div className="profile-impact-card">
                  <div className="impact-card-top">
                    <Eyebrow>YOUR IMPACT</Eyebrow>
                    <Leaf size={18} />
                  </div>
                  <div className="impact-number"><strong>31</strong><span>kg CO₂ saved</span></div>
                  <div className="impact-bar"><span style={{ width: '68%' }} /></div>
                  <p>Through smarter returns, renewed gear and consolidated delivery.</p>
                  <button onClick={() => navigate('/products?secondLife=1')}>Shop Second Life <ArrowUpRight size={14} /></button>
                </div>

                <div className="profile-wishlist-mini">
                  <div className="profile-card-head">
                    <div><Eyebrow>SAVED FOR LATER</Eyebrow><h3>{wishlistProducts.length} pieces</h3></div>
                    <button onClick={() => setTab('Wishlist')}>View all <ChevronRight size={15} /></button>
                  </div>
                  <div className="wishlist-mini-items">
                    {wishlistProducts.slice(0, 3).map((product) => (
                      <button key={product.id} className="wishlist-mini-item" onClick={() => setQuickViewId(product.id)}>
                        <img src={product.image} alt="" />
                        <div><strong>{product.name}</strong><span>${product.price}</span></div>
                        <ArrowUpRight size={14} />
                      </button>
                    ))}
                    {!wishlistProducts.length && <p className="wishlist-empty-note">Nothing saved yet. Your stylist can help you find the one.</p>}
                  </div>
                </div>
              </div>
            </div>

            <div className="profile-orders-section">
              <div className="profile-card-head">
                <div><Eyebrow>RECENT ORDERS</Eyebrow><h2>Where your gear is.</h2></div>
                <button className="text-link with-arrow" onClick={() => setTab('Orders')}>All orders <ArrowUpRight size={14} /></button>
              </div>
              {recentOrder && (
                <div className="profile-order-row">
                  <div className="order-id-block"><span>ORDER {recentOrder.id}</span><strong>{recentOrder.date}</strong><small>{recentOrder.status}</small></div>
                  <div className="order-thumbnails">
                    {recentOrder.items.slice(0, 3).map((item) => {
                      const product = products.find((p) => p.id === item.productId)
                      return product ? <img key={item.productId} src={product.image} alt={product.name} /> : null
                    })}
                  </div>
                  <div className="order-items-names">
                    {recentOrder.items.map((item) => {
                      const product = products.find((p) => p.id === item.productId)
                      return product ? <span key={item.productId}>{product.name}</span> : null
                    })}
                  </div>
                  <strong className="order-total">${recentOrder.total.toFixed(2)}</strong>
                  <div className="order-actions">
                    <button onClick={() => setTrackOrder(recentOrder)}>Track order</button>
                    <button onClick={() => reorder(recentOrder)}>Buy again</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'My Twin' && (
          <div className="profile-tab-content twin-tab">
            <div className="twintab-hero">
              <div className="twintab-copy">
                <Eyebrow>BODY MAP / DS-4821</Eyebrow>
                <h2>Your body, in detail.</h2>
                <p>These measurements power every recommendation, try-on and bike fit across Smart Twin. Keep them current for the sharpest results.</p>
                <div className="twintab-actions">
                  <Button to="/twin" icon={<Pencil size={15} />}>Edit measurements</Button>
                  <Button to="/try-on" variant="outline">Open try-on studio</Button>
                </div>
                <div className="twintab-confidence"><ShieldCheck size={16} /><span><strong>98.4% profile confidence</strong><small>Last updated today · all measurements verified</small></span></div>
              </div>
              <div className="twintab-stage">
                <span className="stage-status dark"><span className="live-indicator"><span /></span> LIVE TWIN</span>
                <AvatarCanvas appearance={twin} realistic label="Your digital twin on your profile" />
                <div className="twintab-stage-foot"><span>{twin.height} cm</span><span>{twin.fit} fit</span><span>{twin.sport}</span></div>
              </div>
            </div>
            <div className="measurement-section">
              <div className="profile-card-head">
                <div><Eyebrow>MEASUREMENTS</Eyebrow><h3>Body map</h3></div>
                <span className="measurement-units">Metric / cm</span>
              </div>
              <div className="measurement-grid">
                {[
                  ['Height', twin.height, 'cm'],
                  ['Weight', twin.weight, 'kg'],
                  ['Chest', twin.chest, 'cm'],
                  ['Waist', twin.waist, 'cm'],
                  ['Hips', twin.hips, 'cm'],
                  ['Inseam', twin.inseam, 'cm'],
                  ['Shoulder', twin.shoulder, 'cm'],
                  ['Flexibility', twin.flexibility, ''],
                ].map(([label, value, unit]) => (
                  <div key={label}><span>{label}</span><strong>{value}<small>{unit}</small></strong></div>
                ))}
              </div>
            </div>
            <div className="preference-grid">
              <div className="preference-card">
                <span className="preference-icon"><Ruler size={18} /></span>
                <div><span className="eyebrow">FIT PREFERENCE</span><h3>{twin.fit}</h3><p>{twin.fit === 'Slim' ? 'Close to the body with a performance feel.' : twin.fit === 'Relaxed' ? 'More room through the body and sleeves.' : 'An easy balance of movement and shape.'}</p></div>
              </div>
              <div className="preference-card">
                <span className="preference-icon"><Heart size={18} /></span>
                <div><span className="eyebrow">PRIMARY SPORT</span><h3>{twin.sport}</h3><p>Your recommendations are weighted toward {twin.sport.toLowerCase()} performance and recovery.</p></div>
              </div>
              <div className="preference-card">
                <span className="preference-icon"><Sparkles size={18} /></span>
                <div><span className="eyebrow">CURRENT GOAL</span><h3>{twin.goal}</h3><p>Your stylist and training edits are tuned for this goal.</p></div>
              </div>
            </div>
            <div className="twin-sizes-detail">
              <div><span>Recommended top</span><strong>{topSize}</strong><small>Chest-based fit</small></div>
              <div><span>Recommended bottom</span><strong>{bottomSize}</strong><small>Waist-based fit</small></div>
              <div><span>Bike frame</span><strong>{bikeFit.size} · {bikeFit.frame} cm</strong><small>Saddle {bikeFit.saddle} cm</small></div>
              <div><span>Shoe size</span><strong>US 10</strong><small>Neutral gait</small></div>
            </div>
          </div>
        )}

        {tab === 'Wishlist' && (
          <div className="profile-tab-content">
            <div className="profile-section-head">
              <div><Eyebrow>WISHLIST</Eyebrow><h2>Saved for your next move.</h2><p>Pieces you love, checked against your twin for fit and availability.</p></div>
              <span className="wishlist-count-pill">{wishlistProducts.length} saved</span>
            </div>
            {wishlistProducts.length ? (
              <div className="products-grid profile-wishlist-grid">
                {wishlistProducts.map((product, index) => <ProductCard key={product.id} product={product} index={index} />)}
              </div>
            ) : (
              <div className="products-empty">
                <div className="products-empty-icon"><Heart size={28} /></div>
                <h2>No saved pieces yet.</h2>
                <p>Tap the heart on any product to keep it here, or ask your stylist for a shortlist.</p>
                <div><Button to="/products" variant="dark">Explore products</Button><Button to="/stylist" variant="outline">Ask the stylist</Button></div>
              </div>
            )}
          </div>
        )}

        {tab === 'Orders' && (
          <div className="profile-tab-content">
            <div className="profile-section-head">
              <div><Eyebrow>ORDERS</Eyebrow><h2>Your kit, accounted for.</h2><p>Track deliveries, download invoices and buy your favourites again.</p></div>
              <div className="orders-spend"><span>Lifetime spend</span><strong>${totalSpent.toFixed(2)}</strong></div>
            </div>
            <div className="order-list">
              {orders.map((order) => (
                <article className="order-card" key={order.id}>
                  <div className="order-card-head">
                    <div><span>ORDER</span><strong>{order.id}</strong><small>{order.date}</small></div>
                    <span className={`order-status ${order.status.toLowerCase()}`}><span className="online-dot" /> {order.status}</span>
                    <strong className="order-card-total">${order.total.toFixed(2)}</strong>
                  </div>
                  <div className="order-card-body">
                    <div className="order-card-items">
                      {order.items.map((item) => {
                        const product = products.find((p) => p.id === item.productId)
                        return product ? (
                          <button key={item.productId} onClick={() => setQuickViewId(product.id)}>
                            <img src={product.image} alt="" />
                            <span><strong>{product.name}</strong><small>{item.color} · Size {item.size} · Qty {item.qty}</small></span>
                          </button>
                        ) : null
                      })}
                    </div>
                    <div className="order-card-actions">
                      <button onClick={() => setTrackOrder(order)}><Truck size={14} /> Track</button>
                      <button onClick={() => reorder(order)}><ShoppingBag size={14} /> Buy again</button>
                      <button onClick={() => notify(`Invoice ${order.id} downloaded`)}><Download size={14} /> Invoice</button>
                    </div>
                  </div>
                  {order.status === 'Delivered' ? (
                    <div className="order-delivered-note"><Check size={13} /> Delivered · Free returns within 30 days</div>
                  ) : (
                    <div className="order-delivered-note processing"><Clock size={13} /> Processing · You'll get tracking details shortly</div>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}

        {tab === 'Saved Looks' && (
          <div className="profile-tab-content">
            <div className="profile-section-head">
              <div><Eyebrow>SAVED LOOKS</Eyebrow><h2>Your fitting room archive.</h2><p>Every look you save is stored with the exact colours, sizes and fit notes.</p></div>
              <Button to="/try-on" icon={<ArrowRight size={15} />}>Create a look</Button>
            </div>
            {savedLooks.length ? (
              <div className="looks-grid">
                {savedLooks.map((saved) => (
                  <article className="look-card" key={saved.id}>
                    <div className="look-visual" style={{ '--look-top': saved.topColor, '--look-bottom': saved.bottomColor }}>
                      <span className="look-head" /><span className="look-body" /><span className="look-legs" />
                      <span className="look-label">{saved.name}</span>
                    </div>
                    <div className="look-info">
                      <strong>{saved.topStyle === 'jacket' ? 'AeroShell Jacket' : 'CoreTech Tee'} + {saved.bottomStyle === 'leggings' ? 'FlexForm Tights' : 'AeroSplit Shorts'}</strong>
                      <span>Size {saved.size || 'M'} · {saved.topStyle} / {saved.bottomStyle}</span>
                      <div>
                        <button
                          onClick={() => {
                            setLook(saved)
                            navigate('/try-on')
                          }}
                        >
                          Wear this look <ArrowRight size={13} />
                        </button>
                        <span className="look-swatches"><i style={{ background: saved.topColor }} /><i style={{ background: saved.bottomColor }} /><i style={{ background: saved.shoeColor }} /></span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="products-empty">
                <div className="products-empty-icon"><Sparkles size={28} /></div>
                <h2>Your archive is waiting.</h2>
                <p>Try on a look and tap save. It will appear here with all of its fit details.</p>
                <Button to="/try-on" variant="dark">Open try-on studio</Button>
              </div>
            )}
          </div>
        )}

        {tab === 'Settings' && (
          <div className="profile-tab-content settings-tab">
            <div className="profile-section-head">
              <div><Eyebrow>SETTINGS</Eyebrow><h2>Your account, your rules.</h2><p>Manage how Smart Twin talks to you and what it stores.</p></div>
            </div>
            <div className="settings-grid">
              <div className="settings-card">
                <div className="settings-card-head"><Bell size={18} /><div><h3>Notifications</h3><p>Choose what lands in your inbox.</p></div></div>
                {[
                  ['orderUpdates', 'Order updates', 'Delivery, returns and tracking'],
                  ['fitTips', 'Fit tips', 'Suggestions based on your twin'],
                  ['productDrops', 'Product drops', 'New gear matched to your sport'],
                ].map(([key, label, description]) => (
                  <label className="toggle-row settings-toggle" key={key}>
                    <span><strong>{label}</strong><small>{description}</small></span>
                    <input type="checkbox" checked={settings[key]} onChange={(e) => setSettings({ ...settings, [key]: e.target.checked })} />
                    <span className="toggle" />
                  </label>
                ))}
              </div>
              <div className="settings-card">
                <div className="settings-card-head"><ShieldCheck size={18} /><div><h3>Privacy</h3><p>Your body data, protected.</p></div></div>
                <label className="toggle-row settings-toggle">
                  <span><strong>Share twin with fit experts</strong><small>For in-store and video fittings</small></span>
                  <input type="checkbox" checked={settings.shareTwin} onChange={(e) => setSettings({ ...settings, shareTwin: e.target.checked })} />
                  <span className="toggle" />
                </label>
                <label className="toggle-row settings-toggle">
                  <span><strong>Usage analytics</strong><small>Help improve fit recommendations</small></span>
                  <input type="checkbox" checked={settings.analytics} onChange={(e) => setSettings({ ...settings, analytics: e.target.checked })} />
                  <span className="toggle" />
                </label>
                <div className="settings-data-actions">
                  <button onClick={downloadData}><Download size={14} /> Download my data</button>
                  <button onClick={() => notify('Privacy policy opened', 'neutral')}>Privacy policy</button>
                </div>
              </div>
              <div className="settings-card account-card">
                <div className="settings-card-head"><UserRound size={18} /><div><h3>Account</h3><p>Personal details and access.</p></div></div>
                <div className="account-details">
                  <div><span>Name</span><strong>{profile.name}</strong></div>
                  <div><span>Email</span><strong>{profile.email}</strong></div>
                  <div><span>Location</span><strong>{profile.location}</strong></div>
                </div>
                <button className="text-link" onClick={() => { setDraftProfile(profile); setEditOpen(true) }}><Pencil size={13} /> Edit details</button>
                <button className="signout-btn" onClick={() => notify('You are still signed in — this is a demo experience', 'neutral')}><LogOut size={14} /> Sign out</button>
              </div>
              <div className="settings-card danger-card">
                <div className="settings-card-head"><Trash2 size={18} /><div><h3>Delete twin</h3><p>Reset all body measurements and fit history.</p></div></div>
                <p>Your orders and saved products stay intact. This cannot be undone.</p>
                <button onClick={() => setDeleteOpen(true)}>Delete my twin</button>
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} className="edit-profile-modal" labelledBy="edit-profile-title">
        <Eyebrow>YOUR DETAILS</Eyebrow>
        <h2 id="edit-profile-title">Edit profile.</h2>
        <p>Keep your contact and location details current for deliveries and local fit sessions.</p>
        <div className="edit-profile-form">
          <label>Full name<input value={draftProfile.name} onChange={(e) => setDraftProfile({ ...draftProfile, name: e.target.value })} /></label>
          <label>Email<input type="email" value={draftProfile.email} onChange={(e) => setDraftProfile({ ...draftProfile, email: e.target.value })} /></label>
          <label>Location<input value={draftProfile.location} onChange={(e) => setDraftProfile({ ...draftProfile, location: e.target.value })} /></label>
        </div>
        <Button
          onClick={() => {
            if (!draftProfile.name.trim() || !draftProfile.email.includes('@')) {
              notify('Please complete your name and email', 'error')
              return
            }
            setProfile(draftProfile)
            setEditOpen(false)
            notify('Profile updated')
          }}
        >
          Save changes
        </Button>
      </Modal>

      <Modal open={Boolean(trackOrder)} onClose={() => setTrackOrder(null)} className="tracking-modal" labelledBy="tracking-title">
        {trackOrder && (
          <>
            <Eyebrow>ORDER TRACKING</Eyebrow>
            <h2 id="tracking-title">Order {trackOrder.id}</h2>
            <p className="tracking-subtitle">{trackOrder.status === 'Delivered' ? 'Delivered on ' + trackOrder.date : 'Arriving in 2–3 business days'} · ${trackOrder.total.toFixed(2)}</p>
            <div className="tracking-timeline">
              {timelineSteps.map((step, i) => {
                const active = trackOrder.status === 'Delivered' ? true : i < 2
                const current = trackOrder.status !== 'Delivered' && i === 1
                return (
                  <div className={`tracking-step ${active ? 'is-active' : ''} ${current ? 'is-current' : ''}`} key={step}>
                    <span className="tracking-dot">{active ? <Check size={11} /> : ''}</span>
                    <div><strong>{step}</strong><small>{i === 0 ? 'Payment received' : i === 1 ? 'Your gear is being prepared' : i === 2 ? 'Out for delivery' : 'Left with reception'}</small></div>
                    <span>{i <= 1 ? 'Done' : i === 2 ? 'Today' : '—'}</span>
                  </div>
                )
              })}
            </div>
            <div className="tracking-address"><MapPin size={15} /><span>18 Market Street, San Francisco, CA 94103</span></div>
            <Button variant="dark" onClick={() => setTrackOrder(null)}>Close</Button>
          </>
        )}
      </Modal>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} className="delete-modal" labelledBy="delete-title">
        <div className="danger-icon"><Trash2 size={22} /></div>
        <Eyebrow>RESET YOUR TWIN</Eyebrow>
        <h2 id="delete-title">Delete your body map?</h2>
        <p>This removes your measurements, fit confidence and personalised recommendations. Saved looks, wishlist and orders will stay.</p>
        <div className="delete-actions">
          <Button variant="outline" onClick={() => setDeleteOpen(false)}>Keep my twin</Button>
          <Button variant="danger" onClick={confirmDeleteTwin}>Delete twin</Button>
        </div>
      </Modal>
    </main>
  )
}
