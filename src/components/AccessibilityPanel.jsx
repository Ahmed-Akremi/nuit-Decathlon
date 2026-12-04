import React, { useEffect, useRef, useState } from 'react'
import { Accessibility, BookOpen, Contrast, GraduationCap, Pause, Type, Volume2, X, Zap } from 'lucide-react'
import { useStore } from '../store'

// The site uses hash routing, so a classic href="#main" skip link would change
// the page. This button moves focus to the main content instead.
export function SkipToContent() {
  const skip = () => {
    const target = document.querySelector('main') || document.querySelector('.route-view')
    if (!target) return
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
    target.focus()
    target.scrollIntoView({ block: 'start' })
  }
  return (
    <button className="skip-link" onClick={skip}>
      Skip to main content
    </button>
  )
}

function Toggle({ icon, label, hint, checked, onChange }) {
  return (
    <label className="a11y-toggle">
      <span className="a11y-toggle-icon" aria-hidden="true">{icon}</span>
      <span className="a11y-toggle-text">
        <strong>{label}</strong>
        <small>{hint}</small>
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="a11y-switch" aria-hidden="true" />
    </label>
  )
}

export default function AccessibilityPanel() {
  const { prefs, setPrefs } = useStore()
  const [open, setOpen] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const panelRef = useRef(null)
  const triggerRef = useRef(null)

  useEffect(() => {
    if (!open) return
    panelRef.current?.querySelector('input, button')?.focus()
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const readPage = () => {
    if (!('speechSynthesis' in window)) return
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const main = document.querySelector('main') || document.querySelector('.route-view')
    const text = (main?.innerText || '').replace(/\s+/g, ' ').slice(0, 4000)
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-GB'
    utterance.onend = () => setSpeaking(false)
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
    setSpeaking(true)
  }

  const active = prefs.reading || prefs.contrast || prefs.dyslexia || prefs.motion || prefs.fontScale !== 1

  return (
    <>
      <button
        ref={triggerRef}
        className={`a11y-fab ${active ? 'is-active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="a11y-panel"
        aria-label="Accessibility and reading options"
      >
        <Accessibility size={22} />
      </button>
      {open && (
        <div id="a11y-panel" ref={panelRef} className="a11y-panel" role="dialog" aria-modal="false" aria-labelledby="a11y-title">
          <div className="a11y-head">
            <h2 id="a11y-title">Reading & accessibility</h2>
            <button className="a11y-close" onClick={() => setOpen(false)} aria-label="Close accessibility options"><X size={18} /></button>
          </div>

          <Toggle icon={<BookOpen size={18} />} label="Calm reading mode" hint="Hides decorations and animations, one column, essentials only" checked={prefs.reading} onChange={(v) => setPrefs({ reading: v })} />
          <Toggle icon={<Contrast size={18} />} label="High contrast" hint="Stronger colours and outlines" checked={prefs.contrast} onChange={(v) => setPrefs({ contrast: v })} />
          <Toggle icon={<Type size={18} />} label="Easy-read text" hint="Wider letter and line spacing" checked={prefs.dyslexia} onChange={(v) => setPrefs({ dyslexia: v })} />
          <Toggle icon={<Zap size={18} />} label="Stop motion" hint="No animations or auto-rotation" checked={prefs.motion} onChange={(v) => setPrefs({ motion: v })} />

          <div className="a11y-range">
            <label htmlFor="a11y-font">Text size <strong>{Math.round(prefs.fontScale * 100)}%</strong></label>
            <input id="a11y-font" type="range" min="0.9" max="1.4" step="0.05" value={prefs.fontScale} onChange={(e) => setPrefs({ fontScale: Number(e.target.value) })} />
          </div>

          <div className="a11y-level" role="radiogroup" aria-label="Product explanations">
            <span><GraduationCap size={16} aria-hidden="true" /> Product explanations</span>
            <div className="segmented small">
              {[
                ['beginner', 'Simple'],
                ['expert', 'Expert'],
              ].map(([id, label]) => (
                <button key={id} role="radio" aria-checked={prefs.level === id} className={prefs.level === id ? 'is-active' : ''} onClick={() => setPrefs({ level: id })}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="a11y-actions">
            <button className="btn btn-outline btn-sm" onClick={readPage}>
              <span>{speaking ? <Pause size={15} /> : <Volume2 size={15} />} {speaking ? 'Stop' : 'Read this page aloud'}</span>
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setPrefs({ reading: false, contrast: false, dyslexia: false, motion: false, fontScale: 1 })}
            >
              <span>Reset</span>
            </button>
          </div>
        </div>
      )}
    </>
  )
}
