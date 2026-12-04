import React, { useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Bike,
  Calendar,
  Check,
  ChevronDown,
  Compass,
  MapPin,
  RefreshCcw,
  Ruler,
  ShieldCheck,
  Sparkles,
  Wind,
  Wrench,
} from 'lucide-react'
import { useStore } from '../store'
import { getBikeFit, products } from '../data'
import { BikeCanvas } from '../components/ThreeScenes'
import { Button, Eyebrow, Modal } from '../components/UI'

const distances = [
  { label: 'Endurance', icon: <Compass size={15} />, note: 'All-day comfort' },
  { label: 'Race', icon: <Wind size={15} />, note: 'Lower, faster' },
  { label: 'Gravel', icon: <MapPin size={15} />, note: 'Stable and upright' },
]

function SliderRow({ label, value, min, max, unit, onChange, hint }) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="fit-slider-row">
      <div className="fit-slider-label">
        <span>{label}</span>
        <strong>{value}<small>{unit}</small></strong>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--range-progress': `${pct}%` }}
        aria-label={`${label} in ${unit}`}
      />
      <div className="range-ends"><span>{min} {unit}</span><span>{max} {unit}</span></div>
      {hint && <p className="field-help">{hint}</p>}
    </div>
  )
}

export default function BikeFit() {
  const { bikeFit, setBikeFit, notify, setQuickViewId, navigate, setBooking } = useStore()
  const [bookingOpen, setBookingOpen] = useState(false)
  const [booked, setBooked] = useState(false)
  const [slot, setSlot] = useState('Sat 10:00')
  const [openFaq, setOpenFaq] = useState(0)
  const fit = useMemo(() => getBikeFit(bikeFit), [bikeFit])

  const recommendedBikes = products.filter((p) => p.type === 'Bikes').slice(0, 2)

  const saveFit = () => {
    notify(`Bike fit saved — ${fit.size} frame, ${fit.saddle} cm saddle height`)
  }

  return (
    <main className="bikefit-page">
      <section className="page-hero bikefit-page-hero">
        <div className="container page-hero-inner">
          <div>
            <Eyebrow>SMART BIKE FIT / RIDE LAB</Eyebrow>
            <h1>The perfect bike fit,<br /><em>calculated.</em></h1>
          </div>
          <div className="page-hero-side">
            <p>Your measurements become a precise starting point for frame size, saddle height and reach — no guesswork, no uncomfortable first rides.</p>
            <span className="hero-inline-badge"><span className="online-dot" /> Fit engine v3.2 · {fit.score}% confidence</span>
          </div>
        </div>
      </section>

      <div className="container bikefit-studio-wrap">
        <div className="bikefit-studio">
          <div className="bikefit-panel-top">
            <div>
              <Eyebrow light>LIVE FIT STUDIO</Eyebrow>
              <span className="studio-subtitle">Adjust your inputs. See your setup change.</span>
            </div>
            <div className="fit-live-badge"><span className="online-dot" /> Calculating live</div>
          </div>

          <div className="bikefit-studio-grid">
            <aside className="bikefit-inputs">
              <div className="bikefit-input-head">
                <span>01</span>
                <div><strong>Your body</strong><small>All measurements in cm</small></div>
              </div>
              <SliderRow
                label="Height"
                value={bikeFit.height}
                min={150}
                max={205}
                unit="cm"
                onChange={(height) => setBikeFit({ ...bikeFit, height, inseam: Math.round(height * 0.46) })}
              />
              <SliderRow
                label="Inseam"
                value={bikeFit.inseam}
                min={65}
                max={100}
                unit="cm"
                onChange={(inseam) => setBikeFit({ ...bikeFit, inseam })}
                hint="Measure from the floor to your crotch, without shoes."
              />
              <div className="fit-input-block">
                <span className="option-label">Flexibility</span>
                <div className="segmented dark-segmented">
                  {['Low', 'Medium', 'High'].map((level) => (
                    <button key={level} className={bikeFit.flexibility === level ? 'is-active' : ''} onClick={() => setBikeFit({ ...bikeFit, flexibility: level })}>{level}</button>
                  ))}
                </div>
              </div>
              <div className="fit-input-block">
                <span className="option-label">Riding style</span>
                <div className="discipline-list">
                  {distances.map((item) => (
                    <button key={item.label} className={bikeFit.discipline === item.label ? 'is-active' : ''} onClick={() => setBikeFit({ ...bikeFit, discipline: item.label })}>
                      <span>{item.icon}</span>
                      <strong>{item.label}</strong>
                      <small>{item.note}</small>
                      {bikeFit.discipline === item.label && <Check size={13} />}
                    </button>
                  ))}
                </div>
              </div>
              <div className="bikefit-input-note"><ShieldCheck size={14} /> Your fit data is saved to your twin.</div>
            </aside>

            <div className="bikefit-visual">
              <div className="bikefit-visual-top">
                <span className="stage-status dark"><span className="live-indicator"><span /></span> 3D FIT MODEL</span>
                <span className="bike-model-label">AEROROAD 900 CF / {fit.size}</span>
              </div>
              <BikeCanvas accent="#2596f2" saddleHeight={fit.saddle} label="3D road bike with a fit changing live" />
              <div className="fit-callout fc-saddle"><span>Saddle height</span><strong>{fit.saddle} cm</strong><small>Heel-to-pedal alignment</small></div>
              <div className="fit-callout fc-reach"><span>Reach</span><strong>{fit.reach} mm</strong><small>Comfortable arm extension</small></div>
              <div className="fit-callout fc-frame"><span>Frame</span><strong>{fit.size}</strong><small>{fit.frame} cm seat tube</small></div>
              <div className="fit-callout fc-standover"><span>Standover</span><strong>{fit.standover} cm</strong><small>Safe clearance</small></div>
              <div className="bikefit-drag"><RefreshCcw size={13} /> Drag to inspect your setup</div>
              <div className="bikefit-visual-bottom">
                <div className="fit-color-dots"><span style={{ background: '#2596f2' }} /><span /><span /></div>
                <span>3 colourways available</span>
              </div>
            </div>

            <aside className="bikefit-results">
              <div className="bikefit-result-head">
                <span className="eyebrow">YOUR FIT RESULT</span>
                <span className="fit-confidence"><span className="match-dot" /> {fit.score}% match</span>
              </div>
              <div className="bikeframe-hero">
                <span>Recommended frame</span>
                <strong>{fit.size}</strong>
                <small>{fit.frame} cm seat tube · {bikeFit.discipline.toLowerCase()} geometry</small>
              </div>
              <div className="bike-metrics">
                <div>
                  <span>Saddle height</span><strong>{fit.saddle} cm</strong>
                  <div className="fit-bar dark"><span style={{ width: '84%' }} /></div>
                </div>
                <div>
                  <span>Reach</span><strong>{fit.reach} mm</strong>
                  <div className="fit-bar dark"><span style={{ width: '76%' }} /></div>
                </div>
                <div>
                  <span>Standover</span><strong>{fit.standover} cm</strong>
                  <div className="fit-bar dark"><span style={{ width: '68%' }} /></div>
                </div>
              </div>
              <div className="bike-result-insight">
                <Sparkles size={16} />
                <p>Your {bikeFit.discipline.toLowerCase()} position is dialled for <strong>{bikeFit.flexibility.toLowerCase()} flexibility</strong>. We'd start with a {fit.size} frame and fine-tune from there.</p>
              </div>
              <Button variant="white" className="full-width" onClick={() => setBookingOpen(true)} icon={<Calendar size={16} />}>Book a free fit session</Button>
              <div className="bike-result-actions">
                <button onClick={saveFit}><Check size={14} /> Save fit</button>
                <button onClick={() => navigate('/products?category=cycling')}>Shop my fit <ArrowUpRight size={14} /></button>
              </div>
              <div className="bikefit-result-foot"><Wrench size={13} /> Every new bike includes a free 30-minute fit.</div>
            </aside>
          </div>
        </div>
      </div>

      <section className="section bikefit-bikes">
        <div className="container">
          <div className="section-heading">
            <div>
              <Eyebrow>MATCHED TO YOUR FIT</Eyebrow>
              <h2>Bikes that fit your {fit.size} frame.</h2>
              <p>Recommended from the current collection, ordered by compatibility with your body and riding style.</p>
            </div>
            <button className="text-link with-arrow" onClick={() => navigate('/products?category=cycling')}>All bikes <ArrowUpRight size={15} /></button>
          </div>
          <div className="bikefit-bike-grid">
            {recommendedBikes.map((product) => (
              <article className="bikefit-bike-card" key={product.id}>
                <div className="bikefit-bike-image">
                  <img src={product.image} alt={product.name} />
                  <span className="product-badge">{product.badge || 'Recommended'}</span>
                  <span className="bikefit-match"><span className="match-dot" /> {product.match}% match</span>
                </div>
                <div className="bikefit-bike-body">
                  <div>
                    <span className="eyebrow">{product.category} / {product.type}</span>
                    <h3>{product.name}</h3>
                    <p>{product.subtitle}</p>
                  </div>
                  <div className="bikefit-bike-foot">
                    <strong>${product.price.toLocaleString()}</strong>
                    <button onClick={() => setQuickViewId(product.id)}>View bike <ArrowUpRight size={14} /></button>
                  </div>
                  <div className="bikefit-size-row">
                    <span>Your size</span>
                    <strong>{product.sizes.includes(fit.size) ? fit.size : 'Custom'}</strong>
                    <span className="in-stock"><span className="online-dot" /> Available</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section bikefit-process">
        <div className="container">
          <SectionHeadingLocal />
          <div className="bikefit-process-grid">
            <div><span>01</span><Ruler size={22} /><h3>Measure once</h3><p>Height, inseam and flexibility create your baseline. No tape measure? Use our guided video fit.</p></div>
            <div><span>02</span><Bike size={22} /><h3>Match precisely</h3><p>We compare your geometry to every frame, calculating reach, stack and standover before you buy.</p></div>
            <div><span>03</span><Wrench size={22} /><h3>Ride comfortably</h3><p>Your fit transfers to any bike. Save it, share it with a mechanic, and start every ride in the right position.</p></div>
          </div>
          <div className="bikefit-faq">
            <div className="bikefit-faq-copy">
              <Eyebrow>GOOD TO KNOW</Eyebrow>
              <h2>Fit questions,<br />answered.</h2>
              <p>Still unsure? Our fit specialists are riders too. Book a free 15-minute video consultation.</p>
              <Button onClick={() => setBookingOpen(true)} variant="outline" icon={<ArrowUpRight size={15} />}>Talk to a fit specialist</Button>
            </div>
            <div className="faq-list">
              {[
                ['How accurate is Smart Bike Fit?', 'Our model is built on measured rider data and validated geometry. It gives you a precise starting point; a professional in-store fit can then fine-tune cleat position and personal preference.'],
                ['Can I use my fit on another bike?', 'Yes. Save your fit once and we translate it across road, gravel and endurance frames. Saddle height and reach stay consistent, while frame-specific adjustments are calculated for you.'],
                ['What if my measurements change?', 'Update your twin anytime. Your saved fit, recommended frame size and product matches update automatically.'],
                ['Do I need special equipment?', 'No. A tape measure and a clear wall are enough. For the most precise inseam reading, use a book between your legs and measure to the floor.'],
              ].map(([q, a], i) => (
                <div className={`faq-item ${openFaq === i ? 'is-open' : ''}`} key={q}>
                  <button onClick={() => setOpenFaq(openFaq === i ? -1 : i)} aria-expanded={openFaq === i}>
                    <span>{q}</span><ChevronDown size={18} />
                  </button>
                  <div className="faq-answer"><p>{a}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Modal open={bookingOpen} onClose={() => { setBookingOpen(false); setBooked(false) }} className="booking-modal" labelledBy="booking-title">
        {!booked ? (
          <>
            <Eyebrow>RIDE LAB / FREE SESSION</Eyebrow>
            <h2 id="booking-title">Book your free bike fit.</h2>
            <p>A 30-minute session with a certified fit specialist, in store or by video. Bring your bike or use one of ours.</p>
            <div className="booking-summary">
              <div><span>Your fit</span><strong>{fit.size} frame · {fit.saddle} cm saddle</strong></div>
              <div><span>Riding style</span><strong>{bikeFit.discipline}</strong></div>
            </div>
            <span className="option-label">Choose a time</span>
            <div className="booking-slots">
              {['Fri 16:00', 'Sat 10:00', 'Sat 14:30', 'Sun 11:00', 'Mon 18:00'].map((time) => (
                <button key={time} className={slot === time ? 'is-active' : ''} onClick={() => setSlot(time)}>{time}</button>
              ))}
            </div>
            <div className="booking-location"><MapPin size={16} /><span>Decathlon Mission Valley<br /><small>1288 Camino del Rio N, San Diego</small></span><button onClick={() => notify('Location picker opened')}>Change</button></div>
            <Button onClick={() => { setBooked(true); setBooking({ slot, location: 'Decathlon Mission Valley · Fit Lab 2', type: '30-minute bike fit', fit: `${fit.size} frame · ${fit.saddle} cm saddle` }); notify(`Bike fit booked for ${slot}`) }} icon={<Calendar size={16} />}>Confirm {slot}</Button>
            <p className="modal-fineprint">Free for Smart Twin members. Cancel or reschedule anytime.</p>
          </>
        ) : (
          <div className="booking-success">
            <div className="success-icon"><Check size={28} /></div>
            <h2>You're booked in.</h2>
            <p>Your free bike fit is confirmed for <strong>{slot}</strong>. We've added it to your profile.</p>
            <div className="booking-confirm-card"><Calendar size={18} /><div><strong>{slot} · 30 min</strong><span>Decathlon Mission Valley · Fit Lab 2</span></div></div>
            <Button variant="dark" onClick={() => { setBookingOpen(false); setBooked(false); navigate('/profile') }}>View in my profile</Button>
          </div>
        )}
      </Modal>
    </main>
  )
}

function SectionHeadingLocal() {
  return (
    <div className="section-heading">
      <div>
        <Eyebrow>FROM MEASUREMENT TO MOVEMENT</Eyebrow>
        <h2>Fit is a system.<br />Not a size chart.</h2>
        <p>Smart Bike Fit connects your body, your bike and the way you ride.</p>
      </div>
      <div className="bikefit-process-tag"><span>98.2%</span><small>fit recommendation accuracy</small></div>
    </div>
  )
}
