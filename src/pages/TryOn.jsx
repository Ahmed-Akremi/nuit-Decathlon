import React, { useMemo, useState } from 'react'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bike,
  Check,
  Eye,
  Footprints,
  Heart,
  Info,
  Layers,
  Move3d,
  Pause,
  Play,
  RefreshCcw,
  Ruler,
  Share2,
  Shirt,
  ShoppingBag,
  Sparkles,
  Wind,
} from 'lucide-react'
import { useStore } from '../store'
import { products } from '../data'
import {
  analyzeGarment,
  fitOptions,
  garmentCategories,
  garments,
  sizeOrder,
} from '../garments'
import { AvatarCanvas } from '../components/ThreeScenes'
import { Button, Eyebrow, Modal } from '../components/UI'

const categoryIcons = { Shirt, Wind, Activity, Footprints, Bike, Layers }

const viewOptions = [
  { id: 'front', label: 'Front', rotation: 0 },
  { id: 'three-quarter', label: '3/4', rotation: 0.7 },
  { id: 'side', label: 'Side', rotation: Math.PI / 2 },
  { id: 'back', label: 'Back', rotation: Math.PI },
]

function defaultGarmentFor(look) {
  const byId = garments.find((garment) => garment.id === look.garmentId)
  if (byId) return byId
  const byTop = garments.find(
    (garment) => garment.kind === 'top' && garment.avatar.top === look.topStyle,
  )
  return byTop || garments[0]
}

function garmentCategoryLabel(categoryId) {
  return garmentCategories.find((category) => category.id === categoryId)?.label || 'Clothing'
}

function signed(value) {
  return value > 0 ? `+${value}` : `${value}`
}

function statusText(analysis, recommendedSize) {
  if (analysis.size === recommendedSize) return 'Recommended'
  return analysis.statusLabel
}

export default function TryOn() {
  const {
    twin,
    look,
    setLook,
    addToCart,
    saveLook,
    notify,
    navigate,
    savedLooks,
  } = useStore()

  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)
  const [view, setView] = useState('front')
  const [viewRotation, setViewRotation] = useState(0)
  const [viewKey, setViewKey] = useState(0)
  const [autoRotate, setAutoRotate] = useState(false)

  const activeGarment = useMemo(() => defaultGarmentFor(look), [look])
  const selectedCategory = garmentCategories.find(
    (category) => category.id === activeGarment.category,
  )
  const categoryGarments = garments.filter(
    (garment) => garment.category === activeGarment.category,
  )
  const preferredFit = look.preferredFit || 'Regular'
  const size = sizeOrder.includes(look.size) ? look.size : 'M'

  const colorSource =
    activeGarment.avatar.bottom && !activeGarment.avatar.top
      ? look.bottomColor
      : look.topColor
  const selectedColor =
    activeGarment.colors.find((color) => color.hex === colorSource) ||
    activeGarment.colors[0]

  const analysis = useMemo(
    () => analyzeGarment(activeGarment, twin, size, preferredFit),
    [activeGarment, twin, size, preferredFit],
  )

  const sizeIndex = sizeOrder.indexOf(size)
  const recommendedIndex = sizeOrder.indexOf(analysis.recommendedSize)
  const sizeScale = Math.min(
    1.1,
    Math.max(0.94, 1 + (sizeIndex - recommendedIndex) * 0.022),
  )

  const appearance = useMemo(
    () => ({
      ...twin,
      topStyle: activeGarment.avatar.top || look.topStyle || 'tee',
      bottomStyle: activeGarment.avatar.bottom || look.bottomStyle || 'shorts',
      topColor: activeGarment.avatar.top ? selectedColor.hex : look.topColor,
      bottomColor: activeGarment.avatar.bottom ? selectedColor.hex : look.bottomColor,
      shoeColor: look.shoeColor,
      topGarmentScale: activeGarment.avatar.top ? sizeScale : 1,
      bottomGarmentScale: activeGarment.avatar.bottom ? sizeScale : 1,
    }),
    [twin, activeGarment, selectedColor, look, sizeScale],
  )

  const selectGarment = (garment) => {
    setLook((previous) => ({
      ...previous,
      garmentId: garment.id,
      garmentName: garment.name,
      garmentCategory: garment.category,
      garmentType: garment.typeLabel,
      topStyle: garment.avatar.top || previous.topStyle,
      bottomStyle: garment.avatar.bottom || previous.bottomStyle,
      topColor: garment.avatar.top ? garment.colors[0].hex : previous.topColor,
      bottomColor: garment.avatar.bottom
        ? garment.colors[0].hex
        : previous.bottomColor,
    }))
  }

  const selectSize = (nextSize) => {
    setLook((previous) => ({ ...previous, size: nextSize }))
  }

  const selectFit = (nextFit) => {
    setLook((previous) => ({ ...previous, preferredFit: nextFit }))
  }

  const chooseColor = (hex) => {
    setLook((previous) => ({
      ...previous,
      topColor: activeGarment.avatar.top ? hex : previous.topColor,
      bottomColor: activeGarment.avatar.bottom ? hex : previous.bottomColor,
    }))
  }

  const addToBag = () => {
    const product = products.find((item) => item.id === activeGarment.id)
    if (!product) return
    addToCart(product, { size, color: selectedColor.name })
  }

  const saveCurrentLook = () => {
    saveLook({
      ...look,
      garmentId: activeGarment.id,
      garmentName: activeGarment.name,
      garmentCategory: activeGarment.category,
      garmentType: activeGarment.typeLabel,
      preferredFit,
      size,
    })
    setSavedFlash(true)
    window.setTimeout(() => setSavedFlash(false), 2200)
  }

  const shareLook = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      notify('Look link copied to clipboard')
    } catch {
      notify('Your look is ready to share', 'neutral')
    }
  }

  const setViewTo = (option) => {
    setView(option.id)
    setViewRotation(option.rotation)
    setViewKey((key) => key + 1)
    setAutoRotate(false)
  }

  const resetView = () => {
    setView('front')
    setViewRotation(0)
    setViewKey((key) => key + 1)
    setAutoRotate(false)
  }

  const selected = analysis.selected
  const chart = activeGarment.chart[size]
  const isSet = activeGarment.kind === 'set'

  const dimensionRows = []
  if (chart.top) {
    dimensionRows.push({
      label: isSet ? 'Top chest' : 'Chest',
      value: chart.top.chest,
      body: twin.chest,
      unit: 'cm',
    })
    dimensionRows.push({
      label: isSet ? 'Top waist' : 'Waist',
      value: chart.top.waist,
      body: twin.waist,
      unit: 'cm',
    })
    dimensionRows.push({
      label: isSet ? 'Top length' : 'Length',
      value: chart.top.length,
      unit: 'cm',
    })
    dimensionRows.push({
      label: isSet ? 'Top sleeve' : 'Sleeve',
      value: chart.top.sleeve,
      unit: 'cm',
    })
  }
  if (chart.bottom) {
    dimensionRows.push({
      label: isSet ? 'Bottom waist' : 'Waist',
      value: chart.bottom.waist,
      body: twin.waist,
      unit: 'cm',
    })
    dimensionRows.push({
      label: isSet ? 'Bottom hips' : 'Hips',
      value: chart.bottom.hips,
      body: twin.hips,
      unit: 'cm',
    })
    dimensionRows.push({
      label: isSet ? 'Bottom inseam' : 'Inseam',
      value: chart.bottom.inseam,
      body: twin.inseam,
      unit: 'cm',
    })
    if (!activeGarment.shortInseam) {
      dimensionRows.push({
        label: isSet ? 'Bottom outseam' : 'Outseam',
        value: chart.bottom.outseam,
        unit: 'cm',
      })
    }
  }

  const compareMax = Math.max(
    analysis.compareBody,
    ...analysis.analyses.map((item) => item.compareValue),
  ) * 1.04
  const bodyPosition = (analysis.compareBody / compareMax) * 100

  const tightText = analysis.tightSizes.length
    ? analysis.tightSizes
        .map(
          (item) =>
            `${item.size} (${signed(item.primaryEase)} cm ${item.primaryLabel})`,
        )
        .join(' · ')
    : 'None across XS–XXL at this preference'
  const looseText = analysis.looseSizes.length
    ? analysis.looseSizes
        .map(
          (item) =>
            `${item.size} (${signed(item.primaryEase)} cm ${item.primaryLabel})`,
        )
        .join(' · ')
    : 'None across XS–XXL at this preference'

  const guideHeaders =
    activeGarment.kind === 'top'
      ? ['Size', 'Chest', 'Waist', 'Length', 'Sleeve']
      : activeGarment.kind === 'bottom'
        ? ['Size', 'Waist', 'Hips', 'Inseam', 'Outseam']
        : ['Size', 'Top chest', 'Top length', 'Bottom waist', 'Bottom inseam']

  const guideRows = sizeOrder.map((guideSize) => {
    const dims = activeGarment.chart[guideSize]
    if (activeGarment.kind === 'top') {
      return [guideSize, dims.top.chest, dims.top.waist, dims.top.length, dims.top.sleeve]
    }
    if (activeGarment.kind === 'bottom') {
      return [guideSize, dims.bottom.waist, dims.bottom.hips, dims.bottom.inseam, dims.bottom.outseam]
    }
    return [guideSize, dims.top.chest, dims.top.length, dims.bottom.waist, dims.bottom.inseam]
  })

  return (
    <main className="vto-page">
      <section className="vto-hero">
        <div className="container vto-hero-inner">
          <div className="vto-hero-copy">
            <Eyebrow>VIRTUAL TRY-ON / 3D FITTING ROOM</Eyebrow>
            <h1>Virtual Try-On.</h1>
            <p>
              Try sample garments on your 3D twin, compare real garment
              dimensions and see an estimated fit before you choose a size.
            </p>
          </div>
          <div className="vto-hero-meta">
            <span className="vto-live">
              <span className="online-dot" /> Twin connected
            </span>
            <strong>
              {twin.height} cm · chest {twin.chest} · waist {twin.waist}
            </strong>
            <button onClick={() => navigate('/twin')}>
              Edit measurements <ArrowUpRight size={13} />
            </button>
            <small>
              The 3D avatar is a visual simulation. Fit results are estimates,
              not a validated prediction.
            </small>
          </div>
        </div>
      </section>

      <div className="container vto-shell">
        <aside className="vto-panel vto-selector">
          <div className="vto-panel-head">
            <div>
              <span className="eyebrow">01 / SELECT GARMENT</span>
              <h2>Build the try-on.</h2>
            </div>
            <span className="vto-count">{garments.length} pieces</span>
          </div>

          <div className="vto-category-grid">
            {garmentCategories.map((category) => {
              const Icon = categoryIcons[category.icon] || Shirt
              const isActive = category.id === activeGarment.category
              return (
                <button
                  key={category.id}
                  className={`vto-category ${isActive ? 'is-active' : ''}`}
                  onClick={() => {
                    const first = garments.find((garment) => garment.category === category.id)
                    if (first) selectGarment(first)
                  }}
                  aria-pressed={isActive}
                >
                  <span className="vto-category-icon">
                    <Icon size={16} />
                  </span>
                  <span>{category.label}</span>
                </button>
              )
            })}
          </div>

          <div className="vto-subhead">
            <span>{selectedCategory?.label}</span>
            <small>{selectedCategory?.note}</small>
          </div>

          <div className="vto-product-list">
            {categoryGarments.map((garment) => {
              const isActive = garment.id === activeGarment.id
              return (
                <button
                  key={garment.id}
                  className={`vto-product ${isActive ? 'is-active' : ''}`}
                  onClick={() => selectGarment(garment)}
                  aria-pressed={isActive}
                >
                  <span className="vto-product-thumb">
                    <img src={garment.image} alt="" loading="lazy" />
                  </span>
                  <span className="vto-product-copy">
                    <strong>{garment.name}</strong>
                    <small>{garment.typeLabel}</small>
                  </span>
                  <span className="vto-product-price">${garment.price}</span>
                  {isActive && (
                    <span className="vto-product-check">
                      <Check size={11} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div className="vto-block">
            <div className="vto-block-head">
              <span>Colour</span>
              <strong>{selectedColor.name}</strong>
            </div>
            <div className="vto-swatches">
              {activeGarment.colors.map((color) => (
                <button
                  key={color.hex}
                  className={`vto-swatch ${selectedColor.hex === color.hex ? 'is-active' : ''}`}
                  style={{ '--swatch': color.hex }}
                  onClick={() => chooseColor(color.hex)}
                  aria-label={`${activeGarment.name} colour ${color.name}`}
                  aria-pressed={selectedColor.hex === color.hex}
                >
                  <span />
                </button>
              ))}
            </div>
          </div>

          <div className="vto-block">
            <div className="vto-block-head">
              <span>Size</span>
              <button className="vto-text-link" onClick={() => setSizeGuideOpen(true)}>
                Size guide <ArrowUpRight size={12} />
              </button>
            </div>
            <div className="vto-size-row">
              {sizeOrder.map((option) => (
                <button
                  key={option}
                  className={`vto-size ${size === option ? 'is-active' : ''} ${analysis.recommendedSize === option ? 'is-recommended' : ''}`}
                  onClick={() => selectSize(option)}
                  aria-pressed={size === option}
                >
                  {option}
                  {analysis.recommendedSize === option && (
                    <span className="vto-size-dot" title="Recommended for your twin" />
                  )}
                </button>
              ))}
            </div>
            <p className="vto-size-hint">
              <Sparkles size={12} /> Your twin recommends{' '}
              <strong>{analysis.recommendedSize}</strong> for a {preferredFit.toLowerCase()} fit.
            </p>
          </div>

          <div className="vto-block">
            <div className="vto-block-head">
              <span>Preferred fit</span>
              <strong>{preferredFit} fit</strong>
            </div>
            <div className="vto-fit-toggle">
              {fitOptions.map((option) => (
                <button
                  key={option}
                  className={preferredFit === option ? 'is-active' : ''}
                  onClick={() => selectFit(option)}
                  aria-pressed={preferredFit === option}
                >
                  {option} fit
                </button>
              ))}
            </div>
            <p className="vto-fit-help">{analysis.target.blurb}</p>
          </div>

          <div className="vto-selector-actions">
            <Button
              onClick={saveCurrentLook}
              variant={savedFlash ? 'outline' : 'dark'}
              icon={savedFlash ? <Check size={15} /> : <Heart size={15} />}
            >
              {savedFlash ? 'Look saved' : 'Save look'}
            </Button>
            <button className="vto-icon-btn" onClick={shareLook} aria-label="Share this look">
              <Share2 size={16} />
            </button>
          </div>
          {savedLooks.length > 0 && (
            <p className="vto-saved-note">
              {savedLooks.length} saved {savedLooks.length === 1 ? 'look' : 'looks'} in your profile
            </p>
          )}
        </aside>

        <section className="vto-stage-card">
          <div className="vto-stage-top">
            <span className="vto-stage-badge dark">
              <span className="live-indicator"><span /></span> 3D PREVIEW · SAMPLE GARMENT
            </span>
            <div className="vto-view-switch" role="group" aria-label="Avatar view">
              {viewOptions.map((option) => (
                <button
                  key={option.id}
                  className={view === option.id ? 'is-active' : ''}
                  onClick={() => setViewTo(option)}
                  aria-pressed={view === option.id}
                >
                  {option.label}
                </button>
              ))}
              <button
                className={`vto-spin ${autoRotate ? 'is-active' : ''}`}
                onClick={() => {
                  setAutoRotate((value) => !value)
                  setView('auto')
                }}
                aria-pressed={autoRotate}
              >
                {autoRotate ? <Pause size={12} /> : <Play size={12} />}
                {autoRotate ? 'Pause' : 'Auto'}
              </button>
            </div>
          </div>

          <div className="vto-canvas-wrap">
            <div className="vto-canvas-grid" aria-hidden="true" />
            <AvatarCanvas
              appearance={appearance}
              realistic
              viewRotation={viewRotation}
              viewKey={viewKey}
              autoRotate={autoRotate}
              label={`3D try-on preview of ${activeGarment.name} in ${selectedColor.name}, size ${size}`}
            />
            <div className="vto-float vto-float-chest">
              <span>Chest</span>
              <strong>{twin.chest} cm</strong>
            </div>
            <div className="vto-float vto-float-waist">
              <span>Waist</span>
              <strong>{twin.waist} cm</strong>
            </div>
            <div className="vto-float vto-float-hips">
              <span>Hips</span>
              <strong>{twin.hips} cm</strong>
            </div>
            <div className={`vto-stage-score ${selected.status}`}>
              <div className="vto-score-ring">
                <strong>{selected.score}</strong>
                <span>/100</span>
              </div>
              <div>
                <strong>Estimated fit</strong>
                <span>Size {size} · {statusText(selected, analysis.recommendedSize)}</span>
              </div>
            </div>
            <div className="vto-stage-size">
              <span>Simulated size</span>
              <strong>{size}</strong>
            </div>
          </div>

          <div className="vto-stage-tools">
            <span><Move3d size={14} /> Drag to rotate</span>
            <span>·</span>
            <span><Eye size={14} /> 360° inspection</span>
            <button onClick={resetView}><RefreshCcw size={13} /> Reset view</button>
          </div>

          <div className="vto-stage-footer">
            <div>
              <span>{garmentCategoryLabel(activeGarment.category)} / {activeGarment.typeLabel}</span>
              <strong>{activeGarment.name}</strong>
              <small>{selectedColor.name} · Size {size} · {analysis.selected.comfortScore}/100 estimated comfort</small>
            </div>
            <button onClick={addToBag} className="vto-stage-add">
              <ShoppingBag size={15} /> Add to bag
            </button>
          </div>

          <p className="vto-stage-note">
            <Info size={13} /> The garment drape is a visual 3D sample. Fit scores
            come from sample garment dimensions plus your saved measurements — they
            are estimates, not a validated fit prediction.
          </p>
        </section>

        <aside className="vto-panel vto-details">
          <div className="vto-detail-head">
            <div className="vto-detail-thumb">
              <img src={activeGarment.image} alt={activeGarment.name} />
            </div>
            <div>
              <span className="vto-kicker">
                {garmentCategoryLabel(activeGarment.category)} / {activeGarment.typeLabel}
              </span>
              <h2>{activeGarment.name}</h2>
              <div className="vto-detail-meta">
                <span>★ {activeGarment.rating} ({activeGarment.reviews})</span>
                <strong>${activeGarment.price}</strong>
              </div>
            </div>
          </div>
          <p className="vto-detail-copy">{activeGarment.description}</p>
          <div className="vto-feature-list">
            {activeGarment.features.slice(0, 3).map((feature) => (
              <span key={feature}><Check size={11} /> {feature}</span>
            ))}
          </div>

          <div className="vto-rec-card">
            <div className="vto-rec-size">
              <span>Recommended size</span>
              <strong>{analysis.recommendedSize}</strong>
              <small>{analysis.best.score}/100 estimate</small>
            </div>
            <div className="vto-rec-copy">
              <span className="vto-estimate-pill">Estimate</span>
              <h3>{preferredFit} fit</h3>
              <p>
                Closest match for {analysis.compareLabel.toLowerCase()} ease and
                length across XS–XXL.
              </p>
              <small>
                Uses chest {twin.chest}, waist {twin.waist}, hips {twin.hips},
                inseam {twin.inseam} cm.
              </small>
            </div>
          </div>

          <div className="vto-block vto-block-flush">
            <div className="vto-block-head">
              <span>Smart fit analysis</span>
              <span className="vto-estimate-pill">Selected size {size}</span>
            </div>
            <div className="vto-analysis-list">
              <div className="vto-analysis-row">
                <span>Recommended size</span>
                <strong>{analysis.recommendedSize}</strong>
                <small>{analysis.best.score}/100 fit score</small>
              </div>
              <div className="vto-analysis-row">
                <span>Potentially too tight</span>
                <strong className={analysis.tightSizes.length ? 'is-warn' : ''}>
                  {analysis.tightSizes.length ? `${analysis.tightSizes.length} size${analysis.tightSizes.length > 1 ? 's' : ''}` : 'None'}
                </strong>
                <small>{tightText}</small>
              </div>
              <div className="vto-analysis-row">
                <span>Potentially too loose</span>
                <strong className={analysis.looseSizes.length ? 'is-warn' : ''}>
                  {analysis.looseSizes.length ? `${analysis.looseSizes.length} size${analysis.looseSizes.length > 1 ? 's' : ''}` : 'None'}
                </strong>
                <small>{looseText}</small>
              </div>
              <div className="vto-analysis-row">
                <span>Length compatibility</span>
                <strong>{selected.lengthInfo.shortLabel}</strong>
                <small>{selected.lengthInfo.label}</small>
              </div>
              <div className="vto-analysis-row">
                <span>Estimated comfort</span>
                <strong>{selected.comfortScore}/100</strong>
                <small>{selected.comfortLabel} · includes garment stretch</small>
              </div>
            </div>
          </div>

          <div className={`vto-selected ${selected.status}`}>
            <div>
              <span>Selected size</span>
              <strong>{size}</strong>
            </div>
            <div>
              <span>Estimated fit</span>
              <strong>{statusText(selected, analysis.recommendedSize)}</strong>
            </div>
            <p>
              {analysis.summary}
              {selected.size !== analysis.recommendedSize && (
                <> The closest match for your preference is <b>{analysis.recommendedSize}</b>.</>
              )}
            </p>
          </div>

          <div className="vto-block vto-block-flush">
            <div className="vto-block-head">
              <span>Garment dimensions</span>
              <strong>Size {size}</strong>
            </div>
            <div className="vto-dimension-list">
              {dimensionRows.map((row) => {
                const ease = row.body ? row.value - row.body : null
                return (
                  <div className="vto-dimension-row" key={row.label}>
                    <span>{row.label}</span>
                    <strong>{row.value} {row.unit}</strong>
                    {ease !== null ? (
                      <em className={ease < 0 ? 'is-tight' : ''}>
                        {signed(Math.round(ease * 10) / 10)} cm ease
                      </em>
                    ) : (
                      <em>garment</em>
                    )}
                  </div>
                )
              })}
            </div>
            <p className="vto-dimension-note">
              Sample garment measurements, not body measurements. Your twin:
              chest {twin.chest}, waist {twin.waist}, hips {twin.hips}, inseam {twin.inseam} cm.
            </p>
          </div>

          <div className="vto-block vto-block-flush">
            <div className="vto-block-head">
              <span>Compare sizes</span>
              <small>{analysis.compareLabel} ease</small>
            </div>
            <div className="vto-compare-legend">
              <span className="vto-legend-line" /> Your {analysis.compareLabel.toLowerCase()}
            </div>
            <div className="vto-compare-list">
              {analysis.analyses.map((item) => {
                const width = (item.compareValue / compareMax) * 100
                return (
                  <button
                    key={item.size}
                    className={`vto-compare-row ${size === item.size ? 'is-selected' : ''} ${item.status}`}
                    onClick={() => selectSize(item.size)}
                    aria-pressed={size === item.size}
                    aria-label={`Compare size ${item.size}: ${statusText(item, analysis.recommendedSize)}`}
                  >
                    <span className="vto-compare-size">{item.size}</span>
                    <span className="vto-compare-track">
                      <span className={`vto-compare-fill ${item.status}`} style={{ width: `${width}%` }} />
                      <span className="vto-compare-marker" style={{ left: `${bodyPosition}%` }} />
                    </span>
                    <span className={`vto-compare-result ${item.status}`}>
                      {item.size === analysis.recommendedSize ? 'Best' : item.shortLabel}
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="vto-compare-note">
              Tap a size to preview it. Bar length is the sample garment measurement;
              the line is your saved measurement.
            </p>
          </div>

          <div className="vto-detail-actions">
            <Button onClick={addToBag} className="full-width" icon={<ShoppingBag size={16} />}>
              Add size {size} to bag
            </Button>
            <Button
              onClick={saveCurrentLook}
              variant="outline"
              className="full-width"
              icon={savedFlash ? <Check size={16} /> : <Heart size={16} />}
            >
              {savedFlash ? 'Look saved' : 'Save this look'}
            </Button>
          </div>

          <div className="vto-disclaimer">
            <Info size={15} />
            <div>
              <strong>Visual simulation, not a validated fit prediction.</strong>
              <p>
                This prototype uses sample 3D garments and flat garment dimensions.
                Use the size guide or a store fitting for a physical fit check. Fit
                guidance is based only on measurements and preferred ease — never on
                body-shape judgments or medical criteria.
              </p>
            </div>
          </div>

          <button className="vto-stylist-link" onClick={() => navigate('/stylist')}>
            Not sure between two sizes? Ask the AI Stylist <ArrowRight size={14} />
          </button>
        </aside>
      </div>

      <section className="container vto-how">
        <div>
          <Eyebrow>HOW THE ESTIMATE WORKS</Eyebrow>
          <h2>Garment data, your measurements, a clear estimate.</h2>
        </div>
        <div className="vto-how-grid">
          <div>
            <span>01</span>
            <strong>Sample garment dimensions</strong>
            <p>Chest, waist, hips, length and inseam are stored for every size from XS to XXL.</p>
          </div>
          <div>
            <span>02</span>
            <strong>Your saved measurements</strong>
            <p>Your twin supplies chest, waist, hips, height and inseam to calculate garment ease.</p>
          </div>
          <div>
            <span>03</span>
            <strong>Preferred fit, then a score</strong>
            <p>Slim, regular or loose changes the target ease. The score is an estimate, not a guarantee.</p>
          </div>
        </div>
      </section>

      <Modal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        className="vto-size-modal"
        labelledBy="vto-size-guide-title"
      >
        <Eyebrow>GARMENT DIMENSIONS / SIZE GUIDE</Eyebrow>
        <h2 id="vto-size-guide-title">Sample measurements, side by side.</h2>
        <p>
          Flat garment measurements in centimetres for {activeGarment.name}. Compare
          them with your saved measurements; these are not body measurements and the
          table is not a validated size prediction.
        </p>
        <div className="vto-guide-table">
          <div className="vto-guide-row vto-guide-head">
            {guideHeaders.map((header) => (
              <span key={header}>{header}</span>
            ))}
          </div>
          {guideRows.map((row) => (
            <div
              className={`vto-guide-row ${row[0] === analysis.recommendedSize ? 'is-recommended' : ''} ${row[0] === size ? 'is-selected' : ''}`}
              key={row[0]}
            >
              <span>
                {row[0]}
                {row[0] === analysis.recommendedSize && <em>Best</em>}
              </span>
              {row.slice(1).map((value, index) => (
                <span key={`${row[0]}-${index}`}>{value} cm</span>
              ))}
            </div>
          ))}
        </div>
        <div className="vto-guide-note">
          <Ruler size={16} />
          <span>
            Your twin: chest {twin.chest} cm · waist {twin.waist} cm · hips {twin.hips} cm ·
            inseam {twin.inseam} cm · height {twin.height} cm.
          </span>
        </div>
        <div className="vto-guide-actions">
          <Button variant="dark" onClick={() => setSizeGuideOpen(false)}>
            Back to the studio
          </Button>
          <Button variant="outline" onClick={() => { setSizeGuideOpen(false); navigate('/twin') }}>
            Edit measurements
          </Button>
        </div>
      </Modal>
    </main>
  )
}
