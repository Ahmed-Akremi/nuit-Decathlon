import React, { useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Heart,
  RefreshCcw,
  Ruler,
  Share2,
  ShoppingBag,
  Sparkles,
  Wind,
} from 'lucide-react'
import { useStore } from '../store'
import { getRecommendedSize, products } from '../data'
import { AvatarCanvas } from '../components/ThreeScenes'
import { Button, Eyebrow, Modal } from '../components/UI'

const topOptions = [
  {
    id: 'tee',
    productId: 'coretech-tee',
    name: 'CoreTech Tee',
    label: 'Breathable tee',
    price: 34.99,
    colors: [
      { name: 'Midnight', hex: '#101828' },
      { name: 'Racing Blue', hex: '#3643BA' },
      { name: 'Optic White', hex: '#E8EDF3' },
    ],
  },
  {
    id: 'jacket',
    productId: 'aeroshell-jacket',
    name: 'AeroShell Jacket',
    label: 'Packable shell',
    price: 119.99,
    colors: [
      { name: 'Midnight', hex: '#101828' },
      { name: 'Racing Blue', hex: '#3643BA' },
      { name: 'Signal', hex: '#E05B45' },
    ],
  },
]

const bottomOptions = [
  {
    id: 'shorts',
    productId: 'aerosplit-shorts',
    name: 'AeroSplit Shorts',
    label: '5" running short',
    price: 44.99,
    colors: [
      { name: 'Midnight', hex: '#101828' },
      { name: 'Racing Blue', hex: '#3643BA' },
      { name: 'Arctic', hex: '#C8D0DA' },
    ],
  },
  {
    id: 'leggings',
    productId: 'flexform-tights',
    name: 'FlexForm Tights',
    label: '7/8 training tight',
    price: 59.99,
    colors: [
      { name: 'Midnight', hex: '#101828' },
      { name: 'Racing Blue', hex: '#3643BA' },
      { name: 'Mulberry', hex: '#5D3041' },
    ],
  },
]

const shoeOptions = [
  {
    id: 'aerorun-pro',
    name: 'AeroRun Pro 2',
    label: 'Road running',
    price: 129.99,
    colors: [
      { name: 'Cloud', hex: '#F0F3F7' },
      { name: 'Signal', hex: '#D84A3A' },
      { name: 'Midnight', hex: '#101828' },
    ],
  },
  {
    id: 'cloudstride-elite',
    name: 'CloudStride Elite',
    label: 'Max cushion',
    price: 149.99,
    colors: [
      { name: 'Cloud', hex: '#F0F3F7' },
      { name: 'Racing Blue', hex: '#3643BA' },
      { name: 'Ice', hex: '#B8D7EF' },
    ],
  },
  {
    id: 'velocity-knit',
    name: 'Velocity Knit',
    label: 'Everyday trainer',
    price: 89.99,
    colors: [
      { name: 'Arctic', hex: '#F0F3F7' },
      { name: 'Midnight', hex: '#101828' },
      { name: 'Racing Blue', hex: '#3643BA' },
    ],
  },
]

function OptionCard({ option, selected, onClick }) {
  return (
    <button className={`wear-option ${selected ? 'is-active' : ''}`} onClick={onClick}>
      <span className="wear-option-visual">
        {option.id === 'jacket' ? <span className="wear-icon jacket-icon" /> : option.id === 'leggings' ? <span className="wear-icon tights-icon" /> : option.id === 'shorts' ? <span className="wear-icon shorts-icon" /> : <span className="wear-icon tee-icon" />}
      </span>
      <span className="wear-option-copy">
        <strong>{option.name}</strong>
        <small>{option.label}</small>
      </span>
      <span className="wear-option-price">${option.price}</span>
      {selected && <span className="wear-option-check"><Check size={10} /></span>}
    </button>
  )
}

export default function TryOn() {
  const { twin, look, setLook, addManyToCart, addToCart, saveLook, notify, navigate, savedLooks, setQuickViewId } = useStore()
  const [tab, setTab] = useState('top')
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)

  const top = topOptions.find((o) => o.id === look.topStyle) || topOptions[0]
  const bottom = bottomOptions.find((o) => o.id === look.bottomStyle) || bottomOptions[0]
  const shoe = shoeOptions.find((o) => o.id === look.shoeProduct) || shoeOptions[0]
  const topColor = top.colors.find((c) => c.hex === look.topColor) || top.colors[0]
  const bottomColor = bottom.colors.find((c) => c.hex === look.bottomColor) || bottom.colors[0]
  const shoeColor = shoe.colors.find((c) => c.hex === look.shoeColor) || shoe.colors[0]
  const recommendedSize = getRecommendedSize(twin, 'top')
  const recommendedBottom = getRecommendedSize(twin, 'bottom')
  const total = top.price + bottom.price + shoe.price

  const appearance = useMemo(
    () => ({
      ...twin,
      topStyle: top.id,
      topColor: topColor.hex,
      bottomStyle: bottom.id,
      bottomColor: bottomColor.hex,
      shoeColor: shoeColor.hex,
    }),
    [twin, top, bottom, topColor, bottomColor, shoeColor],
  )

  const setTop = (option) => {
    setLook({ ...look, topStyle: option.id, topColor: option.colors[0].hex })
  }
  const setBottom = (option) => {
    setLook({ ...look, bottomStyle: option.id, bottomColor: option.colors[0].hex })
  }
  const setShoe = (option) => {
    setLook({ ...look, shoeProduct: option.id, shoeColor: option.colors[0].hex })
  }

  const addJustSelected = () => {
    if (tab === 'shoes') {
      const shoeProduct = products.find((p) => p.id === shoe.id)
      addToCart(shoeProduct, { size: '10', color: shoeColor.name })
      return
    }
    if (tab === 'bottom') {
      const bottomProduct = products.find((p) => p.id === bottom.productId)
      addToCart(bottomProduct, { size: recommendedBottom, color: bottomColor.name })
      return
    }
    const topProduct = products.find((p) => p.id === top.productId)
    addToCart(topProduct, { size: look.size, color: topColor.name })
  }

  const addLook = () => {
    const topProduct = products.find((p) => p.id === top.productId)
    const bottomProduct = products.find((p) => p.id === bottom.productId)
    const shoeProduct = products.find((p) => p.id === shoe.id)
    addManyToCart([
      { product: topProduct, size: recommendedSize, color: topColor.name },
      { product: bottomProduct, size: recommendedBottom, color: bottomColor.name },
      { product: shoeProduct, size: '10', color: shoeColor.name },
    ])
  }

  const shareLook = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      notify('Look link copied to clipboard')
    } catch {
      notify('Your look is ready to share', 'neutral')
    }
  }

  return (
    <main className="tryon-page">
      <section className="page-hero tryon-page-hero">
        <div className="container page-hero-inner">
          <div>
            <Eyebrow>VIRTUAL TRY-ON / FIT STUDIO</Eyebrow>
            <h1>The fitting room,<br /><em>reimagined.</em></h1>
          </div>
          <div className="page-hero-side">
            <p>Try on the latest kit on your exact body. Change the cut, colour and size — then add the full look to your bag.</p>
            <span className="hero-inline-badge"><span className="online-dot" /> Live on your twin · {twin.height} cm</span>
          </div>
        </div>
      </section>

      <div className="container tryon-layout">
        <aside className="tryon-controls">
          <div className="studio-panel-head">
            <div>
              <span className="eyebrow">BUILD YOUR LOOK</span>
              <h2>Look 01</h2>
            </div>
            <span className="look-count">1 / 3</span>
          </div>
          <div className="wear-tabs">
            {[
              ['top', 'Tops'],
              ['bottom', 'Bottoms'],
              ['shoes', 'Shoes'],
            ].map(([id, label]) => (
              <button key={id} className={tab === id ? 'is-active' : ''} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>
          <div className="wear-options">
            {tab === 'top' && topOptions.map((option) => (
              <OptionCard key={option.id} option={option} selected={top.id === option.id} onClick={() => setTop(option)} />
            ))}
            {tab === 'bottom' && bottomOptions.map((option) => (
              <OptionCard key={option.id} option={option} selected={bottom.id === option.id} onClick={() => setBottom(option)} />
            ))}
            {tab === 'shoes' && shoeOptions.map((option) => (
              <OptionCard key={option.id} option={option} selected={shoe.id === option.id} onClick={() => setShoe(option)} />
            ))}
          </div>

          {tab === 'top' && (
            <div className="control-block">
              <div className="option-label"><span>Colour</span><strong>{topColor.name}</strong></div>
              <div className="swatch-row large">
                {top.colors.map((color) => (
                  <button
                    key={color.hex}
                    className={`swatch ${topColor.hex === color.hex ? 'is-active' : ''}`}
                    style={{ '--swatch': color.hex }}
                    onClick={() => setLook({ ...look, topColor: color.hex })}
                    aria-label={`Top colour ${color.name}`}
                  />
                ))}
              </div>
            </div>
          )}
          {tab === 'bottom' && (
            <div className="control-block">
              <div className="option-label"><span>Colour</span><strong>{bottomColor.name}</strong></div>
              <div className="swatch-row large">
                {bottom.colors.map((color) => (
                  <button
                    key={color.hex}
                    className={`swatch ${bottomColor.hex === color.hex ? 'is-active' : ''}`}
                    style={{ '--swatch': color.hex }}
                    onClick={() => setLook({ ...look, bottomColor: color.hex })}
                    aria-label={`Bottom colour ${color.name}`}
                  />
                ))}
              </div>
            </div>
          )}
          {tab === 'shoes' && (
            <div className="control-block">
              <div className="option-label"><span>Colour</span><strong>{shoeColor.name}</strong></div>
              <div className="swatch-row large">
                {shoe.colors.map((color) => (
                  <button
                    key={color.hex}
                    className={`swatch ${shoeColor.hex === color.hex ? 'is-active' : ''}`}
                    style={{ '--swatch': color.hex }}
                    onClick={() => setLook({ ...look, shoeColor: color.hex })}
                    aria-label={`Shoe colour ${color.name}`}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="control-block">
            <div className="option-label">
              <span>Size</span>
              <button className="text-link" onClick={() => setSizeGuideOpen(true)}>Size guide <ArrowUpRight size={13} /></button>
            </div>
            <div className="size-row">
              {['XS', 'S', 'M', 'L', 'XL'].map((size) => (
                <button
                  key={size}
                  className={`size-chip ${look.size === size ? 'is-active' : ''}`}
                  onClick={() => setLook({ ...look, size })}
                >
                  {size}
                  {size === recommendedSize && <span className="rec-dot" title="Recommended for your twin" />}
                </button>
              ))}
            </div>
            <p className="size-recommendation"><Sparkles size={13} /> Your twin recommends <strong>{recommendedSize}</strong> for this top.</p>
          </div>

          <div className="tryon-control-actions">
            <Button onClick={() => { saveLook(); setSavedFlash(true); window.setTimeout(() => setSavedFlash(false), 2000) }} variant={savedFlash ? 'outline' : 'dark'} icon={savedFlash ? <Check size={16} /> : <Heart size={16} />}>
              {savedFlash ? 'Look saved' : 'Save look'}
            </Button>
            <button className="icon-btn bordered" onClick={shareLook} aria-label="Share this look"><Share2 size={17} /></button>
          </div>
          {savedLooks.length > 0 && <p className="saved-look-note">{savedLooks.length} saved {savedLooks.length === 1 ? 'look' : 'looks'} in your profile</p>}
        </aside>

        <div className="tryon-main-stage">
          <div className="studio-stage">
            <div className="studio-stage-top">
              <span className="stage-status dark"><span className="live-indicator"><span /></span> LIVE TRY-ON</span>
              <div className="stage-view-toggle">
                <span className="is-active">360°</span>
                <span>Fit view</span>
              </div>
            </div>
            <div className="studio-canvas-wrap">
              <AvatarCanvas appearance={appearance} realistic label="3D virtual try-on of your selected outfit" />
            </div>
            <div className="studio-stage-side-label">DRAG TO ROTATE · PINCH TO ZOOM</div>
            <div className="studio-floating-tag tag-shoulder"><span>Shoulder</span><strong>44 cm</strong></div>
            <div className="studio-floating-tag tag-waist"><span>Waist</span><strong>{twin.waist} cm</strong></div>
            <div className="studio-match-badge">
              <span className="match-dot" />
              <div><strong>96% fit match</strong><span>on your twin</span></div>
            </div>
            <div className="studio-stage-bottom">
              <div className="studio-piece-list">
                <span style={{ '--dot': topColor.hex }}>{top.name}</span>
                <span style={{ '--dot': bottomColor.hex }}>{bottom.name}</span>
                <span style={{ '--dot': shoeColor.hex }}>{shoe.name}</span>
              </div>
              <span className="studio-size">SIZE {look.size} / {recommendedSize === look.size ? 'IDEAL' : `TWIN SAYS ${recommendedSize}`}</span>
            </div>
          </div>
          <div className="tryon-stage-note">
            <RefreshCcw size={14} /> Drag the model to see every angle
            <span>·</span>
            <span>Model updates instantly</span>
          </div>
        </div>

        <aside className="fit-intelligence">
          <div className="fit-intel-head">
            <Eyebrow>FIT INTELLIGENCE</Eyebrow>
            <span className="live-pill"><span className="online-dot" /> Real time</span>
          </div>
          <div className="fit-score-block">
            <div className="score-ring-large"><strong>97</strong><span>/100</span></div>
            <div><strong>Excellent match</strong><p>Tuned to your chest, shoulder and movement profile.</p></div>
          </div>
          <div className="fit-bars">
            <div>
              <div><span>Shoulder fit</span><strong>98%</strong></div>
              <div className="fit-bar"><span style={{ width: '98%' }} /></div>
            </div>
            <div>
              <div><span>Chest room</span><strong>96%</strong></div>
              <div className="fit-bar"><span style={{ width: '96%' }} /></div>
            </div>
            <div>
              <div><span>Length</span><strong>94%</strong></div>
              <div className="fit-bar"><span style={{ width: '94%' }} /></div>
            </div>
            <div>
              <div><span>Freedom of movement</span><strong>99%</strong></div>
              <div className="fit-bar"><span style={{ width: '99%' }} /></div>
            </div>
          </div>
          <div className="intel-callout">
            <Sparkles size={17} />
            <p><strong>Why this works:</strong> the {top.name.toLowerCase()} gives your shoulders room to rotate while the {bottom.id === 'leggings' ? 'compressive tights support' : 'split shorts allow a full stride'}. The {shoe.name} matches your neutral gait.</p>
          </div>
          <div className="intel-materials">
            <div><Wind size={16} /><span>Breathability<strong>High</strong></span></div>
            <div><Ruler size={16} /><span>Stretch<strong>4-way</strong></span></div>
            <div><RefreshCcw size={16} /><span>Made to last<strong>Recycled</strong></span></div>
          </div>
          <div className="intel-total">
            <div><span>Complete look</span><strong>${total.toFixed(2)}</strong></div>
            <small>3 pieces · recommended sizes</small>
          </div>
          <Button onClick={addLook} className="full-width" icon={<ShoppingBag size={17} />}>Add look to bag</Button>
          <Button
            onClick={addJustSelected}
            variant="outline"
            className="full-width"
          >
            Add just the {tab === 'shoes' ? 'shoes' : tab === 'bottom' ? 'bottoms' : 'top'}
          </Button>
          <div className="intel-privacy"><Check size={13} /> Private fit analysis · your data stays yours</div>
          <button className="fit-intel-link" onClick={() => navigate('/stylist')}>
            Not quite right? Ask the AI Stylist <ArrowRight size={14} />
          </button>
        </aside>
      </div>

      <section className="container tryon-related">
        <div className="section-heading">
          <div>
            <Eyebrow>COMPLETE THE KIT</Eyebrow>
            <h2>Goes well with your look.</h2>
          </div>
          <button className="text-link with-arrow" onClick={() => navigate('/products?category=running')}>Shop running <ArrowUpRight size={15} /></button>
        </div>
        <div className="tryon-related-grid">
          {['aerorun-pro', 'flexform-tights', 'aeroshell-jacket'].map((id) => {
            const product = products.find((p) => p.id === id)
            return (
              <div className="related-piece" key={id}>
                <div className="related-piece-image"><img src={product.image} alt={product.name} /></div>
                <div>
                  <span>{product.type}</span>
                  <strong>{product.name}</strong>
                  <em>${product.price}</em>
                </div>
                <button onClick={() => setQuickViewId(id)} aria-label={`View ${product.name}`}><ArrowUpRight size={16} /></button>
              </div>
            )
          })}
        </div>
      </section>

      <Modal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} className="size-guide-modal" labelledBy="size-guide-title">
        <Eyebrow>YOUR FIT / SIZE GUIDE</Eyebrow>
        <h2 id="size-guide-title">Sizes, mapped to your twin.</h2>
        <p>Your recommended sizes are based on your measurements, preferred fit and stretch of the garment.</p>
        <div className="size-guide-table">
          <div className="size-guide-row head"><span>Size</span><span>Chest</span><span>Waist</span><span>Hips</span></div>
          {[
            ['XS', '82–87', '64–71', '86–92'],
            ['S', '88–95', '72–79', '93–99'],
            ['M', '96–103', '80–87', '100–106'],
            ['L', '104–111', '88–95', '107–113'],
            ['XL', '112–121', '96–105', '114–122'],
          ].map((row) => (
            <div className={`size-guide-row ${row[0] === recommendedSize ? 'is-active' : ''}`} key={row[0]}>
              <span>{row[0]} {row[0] === recommendedSize && <em>Your fit</em>}</span><span>{row[1]} cm</span><span>{row[2]} cm</span><span>{row[3]} cm</span>
            </div>
          ))}
        </div>
        <div className="size-guide-note"><Sparkles size={16} /><span>Your measurements: {twin.chest} cm chest, {twin.waist} cm waist, {twin.hips} cm hips.</span></div>
        <Button variant="dark" onClick={() => setSizeGuideOpen(false)}>Back to the studio</Button>
      </Modal>
    </main>
  )
}
