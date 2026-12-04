import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bike,
  Check,
  Dumbbell,
  Footprints,
  Lock,
  Mountain,
  Ruler,
  ScanFace,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { useStore } from '../store'
import {
  fitPreferences,
  getBikeFit,
  getRecommendedSize,
  goals,
  sports,
  twinMetrics,
} from '../data'
import { AvatarCanvas } from '../components/ThreeScenes'
import { Button, Eyebrow, Modal } from '../components/UI'

const sportIcons = {
  running: <Footprints size={22} />,
  cycling: <Bike size={22} />,
  training: <Dumbbell size={22} />,
  outdoor: <Mountain size={22} />,
}

const steps = ['Body map', 'Your sport', 'Fit style']

function MetricSlider({ metric, value, onChange }) {
  const percentage = ((value - metric.min) / (metric.max - metric.min)) * 100
  return (
    <div className="metric-slider">
      <div className="metric-slider-label">
        <span>{metric.label}</span>
        <strong>{value}<small>{metric.unit}</small></strong>
      </div>
      <input
        type="range"
        min={metric.min}
        max={metric.max}
        step={metric.step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={`${metric.label} in ${metric.unit}`}
        style={{ '--range-progress': `${percentage}%` }}
      />
      <div className="range-ends"><span>{metric.min} {metric.unit}</span><span>{metric.max} {metric.unit}</span></div>
    </div>
  )
}

export default function Twin() {
  const { twin, setTwin, setLook, notify, navigate } = useStore()
  const [step, setStep] = useState(0)
  const [scanning, setScanning] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [privacyOpen, setPrivacyOpen] = useState(false)

  const topSize = getRecommendedSize(twin, 'top')
  const bottomSize = getRecommendedSize(twin, 'bottom')
  const bikeFit = useMemo(() => getBikeFit(twin), [twin])
  const fitScore = Math.min(99, 90 + (twin.scanned ? 5 : 2) + (twin.goal ? 2 : 0))

  const runScan = () => {
    if (scanning) return
    setScanning(true)
    window.setTimeout(() => {
      const base = twin
      setTwin({
        ...base,
        height: 176,
        weight: 71,
        chest: 97,
        waist: 80,
        hips: 95,
        inseam: 81,
        scanned: true,
      })
      setScanning(false)
      notify('Smart Scan complete — 98.4% body map confidence')
    }, 2400)
  }

  useEffect(() => {
    if (!scanning) return
    const timer = window.setTimeout(() => setScanning(false), 3000)
    return () => window.clearTimeout(timer)
  }, [scanning])

  const goNext = () => {
    if (step < 2) setStep(step + 1)
    else {
      setTwin({ ...twin, scanned: true })
      setLook((previous) => ({ ...previous, preferredFit: twin.fit || 'Regular' }))
      setCompleted(true)
      notify('Your digital twin is ready')
    }
  }

  const progressPercent = ((step + (completed ? 1 : 0)) / 3) * 100

  return (
    <main className="twin-page">
      <section className="page-hero twin-page-hero">
        <div className="container page-hero-inner">
          <div>
            <Eyebrow>MY DIGITAL TWIN / PRECISION FIT</Eyebrow>
            <h1>Build the twin<br />that <em>moves</em> like you.</h1>
          </div>
          <div className="page-hero-side">
            <p>A precise 3D body map for smarter sizing, virtual try-on and gear recommendations built around your sport.</p>
            <button className="text-link" onClick={() => setPrivacyOpen(true)}><Lock size={14} /> How we protect your data</button>
          </div>
        </div>
      </section>

      <div className="container twin-layout">
        <div className="twin-stage-column">
          <div className={`twin-stage-card ${scanning ? 'is-scanning' : ''}`}>
            <div className="twin-stage-top">
              <span className="stage-status dark"><span className="live-indicator"><span /></span> DIGITAL TWIN / LIVE</span>
              <span className="stage-id">TWIN / DS-4821</span>
            </div>
            <div className="twin-canvas-wrap">
              <AvatarCanvas appearance={twin} realistic label="Your live 3D digital twin" />
              {scanning && (
                <div className="scan-overlay">
                  <div className="scan-overlay-line" />
                  <div className="scan-overlay-label"><ScanFace size={16} /> Mapping body landmarks…</div>
                  <span className="scan-corner corner-tl" />
                  <span className="scan-corner corner-tr" />
                  <span className="scan-corner corner-bl" />
                  <span className="scan-corner corner-br" />
                </div>
              )}
            </div>
            <div className="twin-stage-metric metric-height"><span>Height</span><strong>{twin.height}<small>cm</small></strong></div>
            <div className="twin-stage-metric metric-chest"><span>Chest</span><strong>{twin.chest}<small>cm</small></strong></div>
            <div className="twin-stage-metric metric-inseam"><span>Inseam</span><strong>{twin.inseam}<small>cm</small></strong></div>
            <div className="twin-stage-bottom">
              <span className="stage-hint"><UserRound size={13} /> Drag to rotate your twin</span>
              <span className="twin-confidence"><ShieldCheck size={13} /> {fitScore}% profile confidence</span>
            </div>
          </div>

          <div className="twin-side-summary">
            <div className="twin-summary-head">
              <span className="eyebrow">LIVE FIT SUMMARY</span>
              <span className="autosave-badge"><span className="online-dot" /> Auto-saving</span>
            </div>
            <div className="twin-size-grid">
              <div><span>Top size</span><strong>{topSize}</strong><small>Regular fit</small></div>
              <div><span>Bottom size</span><strong>{bottomSize}</strong><small>{twin.fit} fit</small></div>
              <div><span>Bike frame</span><strong>{bikeFit.size}</strong><small>{bikeFit.frame} cm seat tube</small></div>
              <div><span>Fit confidence</span><strong>{fitScore}<small>%</small></strong><small>Above average</small></div>
            </div>
            <div className="twin-summary-foot"><Sparkles size={14} /> Recommendations update in real time as you adjust.</div>
          </div>
        </div>

        <div className="twin-wizard">
          {!completed ? (
            <>
              <div className="wizard-progress">
                <div className="wizard-progress-top">
                  <span className="eyebrow">TWIN SETUP</span>
                  <span>Step {step + 1} of 3</span>
                </div>
                <div className="wizard-progress-track"><span style={{ width: `${((step + 1) / 3) * 100}%` }} /></div>
                <div className="wizard-steps">
                  {steps.map((label, i) => (
                    <button
                      key={label}
                      className={`${i === step ? 'is-active' : ''} ${i < step ? 'is-done' : ''}`}
                      onClick={() => i <= step && setStep(i)}
                      disabled={i > step}
                    >
                      <span>{i < step ? <Check size={11} /> : String(i + 1).padStart(2, '0')}</span>
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {step === 0 && (
                <div className="wizard-step-body">
                  <div className="wizard-step-heading">
                    <Eyebrow>01 / BODY MAP</Eyebrow>
                    <h2>Let's start with the basics.</h2>
                    <p>Use Smart Scan for the fastest result, or fine-tune each measurement manually. You can update this anytime.</p>
                  </div>
                  <button className={`smart-scan-card ${scanning ? 'is-scanning' : ''}`} onClick={runScan}>
                    <span className="smart-scan-icon"><ScanFace size={24} /></span>
                    <span>
                      <strong>{scanning ? 'Scanning your body map…' : 'Smart Scan'}</strong>
                      <small>{scanning ? 'Identifying 18 body landmarks' : 'Estimate measurements with your camera'}</small>
                    </span>
                    {scanning ? <span className="scan-spinner" /> : <span className="scan-cta">Start <ArrowUpRight size={14} /></span>}
                  </button>
                  <div className="metric-grid">
                    {twinMetrics.map((metric) => (
                      <MetricSlider
                        key={metric.key}
                        metric={metric}
                        value={twin[metric.key]}
                        onChange={(value) => setTwin((prev) => ({ ...prev, [metric.key]: value }))}
                      />
                    ))}
                  </div>
                  <div className="wizard-tip"><Sparkles size={15} /><p><strong>Tip:</strong> measure your inseam from the floor to your crotch, without shoes. This powers your bike fit.</p></div>
                </div>
              )}

              {step === 1 && (
                <div className="wizard-step-body">
                  <div className="wizard-step-heading">
                    <Eyebrow>02 / YOUR SPORT</Eyebrow>
                    <h2>What are you training for?</h2>
                    <p>Your primary sport shapes fit, cushioning and the kind of gear we put in front of you.</p>
                  </div>
                  <div className="sport-choice-grid">
                    {sports.slice(0, 4).map((sport) => (
                      <button
                        key={sport.id}
                        className={`sport-choice ${twin.sport === sport.label ? 'is-active' : ''}`}
                        onClick={() => setTwin((prev) => ({ ...prev, sport: sport.label }))}
                      >
                        <span>{sportIcons[sport.id]}</span>
                        <strong>{sport.label}</strong>
                        {twin.sport === sport.label && <span className="choice-check"><Check size={11} /></span>}
                      </button>
                    ))}
                  </div>
                  <div className="goal-section">
                    <span className="option-label">Your next goal</span>
                    <div className="goal-chips">
                      {goals.map((goal) => (
                        <button
                          key={goal}
                          className={twin.goal === goal ? 'is-active' : ''}
                          onClick={() => setTwin((prev) => ({ ...prev, goal }))}
                        >
                          {goal}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="wizard-insight">
                    <div className="insight-icon"><Sparkles size={18} /></div>
                    <div>
                      <strong>Smart insight</strong>
                      <p>To {twin.goal.toLowerCase()}, we'll prioritise breathable layers, reliable cushioning and a fit with room to move.</p>
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="wizard-step-body">
                  <div className="wizard-step-heading">
                    <Eyebrow>03 / FIT STYLE</Eyebrow>
                    <h2>How should gear feel?</h2>
                    <p>Two quick preferences help us fine-tune sizing and the silhouettes you'll see.</p>
                  </div>
                  <div className="fit-style-block">
                    <span className="option-label">Preferred fit</span>
                    <div className="fit-choice-row">
                      {fitPreferences.map((fit) => (
                        <button
                          key={fit}
                          className={`fit-choice ${twin.fit === fit ? 'is-active' : ''}`}
                          onClick={() => setTwin((prev) => ({ ...prev, fit }))}
                        >
                          <span className={`fit-silhouette fit-${fit.toLowerCase()}`} aria-hidden="true" />
                          <strong>{fit}</strong>
                          <small>{fit === 'Slim' ? 'Close to body' : fit === 'Regular' ? 'Easy movement' : 'Relaxed room'}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="fit-style-block">
                    <span className="option-label">Flexibility</span>
                    <div className="segmented wide">
                      {['Low', 'Medium', 'High'].map((level) => (
                        <button key={level} className={twin.flexibility === level ? 'is-active' : ''} onClick={() => setTwin((prev) => ({ ...prev, flexibility: level }))}>{level}</button>
                      ))}
                    </div>
                    <p className="field-help">Flexibility helps us refine bike reach, apparel stretch and mobility needs.</p>
                  </div>
                  <div className="style-preview">
                    <div className="style-preview-visual">
                      <span className="style-figure"><span /></span>
                    </div>
                    <div>
                      <strong>{twin.fit} fit, built for {twin.sport.toLowerCase()}</strong>
                      <p>Your top size is <b>{topSize}</b> and bottom size is <b>{bottomSize}</b>. We'll surface {twin.fit.toLowerCase()} cuts first.</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="wizard-footer">
                {step > 0 ? (
                  <button className="wizard-back" onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Back</button>
                ) : (
                  <span className="wizard-save-note"><ShieldCheck size={14} /> Private by design</span>
                )}
                <Button onClick={goNext} icon={step === 2 ? <Check size={16} /> : <ArrowRight size={16} />}>
                  {step === 2 ? 'Create my twin' : 'Continue'}
                </Button>
              </div>
            </>
          ) : (
            <div className="twin-complete">
              <div className="complete-mark"><Check size={26} /></div>
              <Eyebrow>TWIN CREATED / DS-4821</Eyebrow>
              <h2>Meet your digital twin.</h2>
              <p>Your body map is ready. From here, every size, fit and recommendation gets a little more personal.</p>
              <div className="complete-score">
                <div className="complete-ring"><strong>{fitScore}</strong><span>%</span></div>
                <div><strong>Profile confidence</strong><span>Built from {twinMetrics.length} measurements + 3 preferences</span></div>
              </div>
              <div className="complete-summary">
                <div><span>Primary sport</span><strong>{twin.sport}</strong></div>
                <div><span>Goal</span><strong>{twin.goal}</strong></div>
                <div><span>Top / bottom</span><strong>{topSize} / {bottomSize}</strong></div>
                <div><span>Bike frame</span><strong>{bikeFit.size} · {bikeFit.frame} cm</strong></div>
              </div>
              <div className="complete-actions">
                <Button to="/try-on" icon={<ArrowRight size={16} />}>Try on your first look</Button>
                <Button to="/profile" variant="outline">View my profile</Button>
              </div>
              <button className="text-link centered" onClick={() => { setCompleted(false); setStep(0) }}>Edit my measurements</button>
              <div className="complete-perks">
                <span><ShieldCheck size={14} /> Data stays on your device</span>
                <span><Sparkles size={14} /> Recommendations are live</span>
              </div>
            </div>
          )}

          {!completed && (
            <div className="twin-wizard-footnote">
              <ShieldCheck size={15} />
              <span>Your measurements are stored locally and used only for your fit.</span>
              <button onClick={() => setPrivacyOpen(true)}>Privacy</button>
            </div>
          )}
        </div>
      </div>

      <Modal open={privacyOpen} onClose={() => setPrivacyOpen(false)} className="policy-modal" labelledBy="privacy-title">
        <Eyebrow>PRIVATE BY DESIGN</Eyebrow>
        <h2 id="privacy-title">Your body data stays yours.</h2>
        <p>Smart Twin measurements are stored locally in this prototype. They're used only to power your fit, try-on and product recommendations — never sold, never used for ads.</p>
        <div className="privacy-list">
          <span><Check size={15} /> Encrypted on your device</span>
          <span><Check size={15} /> Delete your twin anytime</span>
          <span><Check size={15} /> No third-party sharing</span>
        </div>
        <Button variant="dark" onClick={() => setPrivacyOpen(false)}>Got it</Button>
      </Modal>
    </main>
  )
}
