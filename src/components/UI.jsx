import React, { useEffect, useRef } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react'
import { useStore } from '../store'
import { products } from '../data'

export function Link({ to, children, className = '', onClick, ...props }) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(event) => {
        onClick?.(event)
      }}
      {...props}
    >
      {children}
    </a>
  )
}

export function Button({
  children,
  to,
  onClick,
  variant = 'primary',
  size = 'md',
  icon,
  className = '',
  type = 'button',
  disabled = false,
  ...props
}) {
  const classes = `btn btn-${variant} btn-${size} ${className}`.trim()
  const content = (
    <>
      <span>{children}</span>
      {icon && <span className="btn-icon">{icon}</span>}
    </>
  )
  if (to) {
    return (
      <Link to={to} className={classes} onClick={onClick} {...props}>
        {content}
      </Link>
    )
  }
  return (
    <button type={type} className={classes} onClick={onClick} disabled={disabled} {...props}>
      {content}
    </button>
  )
}

export function IconButton({ label, children, className = '', ...props }) {
  return (
    <button className={`icon-btn ${className}`} aria-label={label} {...props}>
      {children}
    </button>
  )
}

export function Eyebrow({ children, light = false, className = '' }) {
  return <div className={`eyebrow ${light ? 'eyebrow-light' : ''} ${className}`}>{children}</div>
}

export function SectionHeading({ eyebrow, title, description, action, light = false, className = '' }) {
  return (
    <div className={`section-heading ${light ? 'section-heading-light' : ''} ${className}`}>
      <div className="section-heading-copy">
        {eyebrow && <Eyebrow light={light}>{eyebrow}</Eyebrow>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="section-heading-action">{action}</div>}
    </div>
  )
}

export function StarRating({ value, count, className = '' }) {
  return (
    <span className={`star-rating ${className}`} aria-label={`${value} out of 5 stars${count ? `, ${count} reviews` : ''}`}>
      <Star size={13} fill="currentColor" strokeWidth={1.5} />
      <strong>{value}</strong>
      {count !== undefined && <span className="review-count">({count.toLocaleString()})</span>}
    </span>
  )
}

export function ProductCard({ product, compact = false, index = 0 }) {
  const { addToCart, toggleWishlist, wishlist, setQuickViewId, twin } = useStore()
  const saved = wishlist.includes(product.id)
  return (
    <article className={`product-card ${compact ? 'product-card-compact' : ''}`} style={{ '--delay': `${index * 55}ms` }}>
      <div className="product-card-media">
        <button
          className="product-image-button"
          onClick={() => setQuickViewId(product.id)}
          aria-label={`Quick view ${product.name}`}
        >
          <img src={product.image} alt={product.name} loading="lazy" />
        </button>
        {product.badge && <span className={`product-badge ${product.secondLife ? 'badge-green' : ''}`}>{product.badge}</span>}
        <button
          className={`wishlist-btn ${saved ? 'is-saved' : ''}`}
          onClick={() => toggleWishlist(product)}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        >
          <Heart size={17} fill={saved ? 'currentColor' : 'none'} />
        </button>
        {product.match && <span className="match-chip"><span className="match-dot" />{product.match}% twin match</span>}
        <button className="quick-add" onClick={() => setQuickViewId(product.id)}>
          Quick view <ArrowUpRight size={15} />
        </button>
      </div>
      <div className="product-card-body">
        <div className="product-meta">
          <span>{product.type}</span>
          <StarRating value={product.rating} count={product.reviews} />
        </div>
        <Link to={`/product?id=${product.id}`} className="product-title-button">
          <h3>{product.name}</h3>
        </Link>
        <p className="product-subtitle">{product.subtitle}</p>
        {product.secondLife && <span className="condition-note"><Check size={12} /> {product.condition}</span>}
        <div className="product-card-footer">
          <div className="product-price">
            <strong>${product.price.toLocaleString(undefined, { minimumFractionDigits: product.price % 1 ? 2 : 0 })}</strong>
            {product.compareAt && <span>${product.compareAt.toLocaleString()}</span>}
          </div>
          <button
            className="round-add-btn"
            onClick={() => addToCart(product, { size: product.sizes?.[Math.floor(product.sizes.length / 2) - 1] })}
            aria-label={`Add ${product.name} to bag`}
          >
            <Plus size={17} />
          </button>
        </div>
        {!compact && (
          <div className="size-hint">
            <span>Size {product.sizes?.[Math.floor(product.sizes.length / 2) - 1] || 'One size'}</span>
            <span className="size-hint-divider" />
            <span>Fits your {twin.sport.toLowerCase()} twin</span>
          </div>
        )}
      </div>
    </article>
  )
}

export function Modal({ open, onClose, children, className = '', labelledBy }) {
  const panelRef = useRef(null)
  useEffect(() => {
    if (!open) return
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.()
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        if (!focusable.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => {
      const focusable = panelRef.current?.querySelector('button, input, a')
      focusable?.focus()
    }, 40)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose?.()}>
      <div ref={panelRef} className={`modal-panel ${className}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        <button className="modal-close" onClick={onClose} aria-label="Close dialog">
          <X size={20} />
        </button>
        {children}
      </div>
    </div>
  )
}

export function QuickViewModal() {
  const { quickViewId, setQuickViewId, addToCart, toggleWishlist, wishlist, twin, notify, navigate } = useStore()
  const product = products.find((item) => item.id === quickViewId)
  const [size, setSize] = React.useState('')
  const [color, setColor] = React.useState('')
  const [qty, setQty] = React.useState(1)
  const saved = product ? wishlist.includes(product.id) : false

  useEffect(() => {
    if (!product) return
    setSize(product.sizes?.[Math.floor(product.sizes.length / 2) - 1] || 'One size')
    setColor(product.colorName || 'Default')
    setQty(1)
  }, [product])

  if (!product) return null

  return (
    <Modal open={Boolean(product)} onClose={() => setQuickViewId(null)} className="quickview-modal" labelledBy="quickview-title">
      <div className="quickview-grid">
        <div className="quickview-media">
          <img src={product.image} alt={product.name} />
          <div className="quickview-match">
            <span className="match-dot" />
            <div>
              <strong>{product.match}% match</strong>
              <span>with your digital twin</span>
            </div>
          </div>
        </div>
        <div className="quickview-details">
          <Eyebrow>{product.badge || product.category}</Eyebrow>
          <h2 id="quickview-title">{product.name}</h2>
          <p className="quickview-subtitle">{product.subtitle}</p>
          <div className="quickview-rating">
            <StarRating value={product.rating} count={product.reviews} />
            <span className="verified-label"><Check size={13} /> Verified reviews</span>
          </div>
          <div className="quickview-price">
            <strong>${product.price.toLocaleString(undefined, { minimumFractionDigits: product.price % 1 ? 2 : 0 })}</strong>
            {product.compareAt && <span>${product.compareAt.toLocaleString()}</span>}
          </div>
          <p className="quickview-description">{product.description}</p>

          <div className="option-group">
            <div className="option-label">
              <span>Colour</span>
              <strong>{color}</strong>
            </div>
            <div className="swatch-row">
              {product.colors.map((hex, i) => (
                <button
                  key={hex}
                  className={`swatch ${color === (i === 0 ? product.colorName : product.colors[i]) ? 'is-active' : ''}`}
                  style={{ '--swatch': hex }}
                  aria-label={`Colour option ${i + 1}`}
                  onClick={() => setColor(i === 0 ? product.colorName : `Colour ${i + 1}`)}
                />
              ))}
            </div>
          </div>

          <div className="option-group">
            <div className="option-label">
              <span>Select size</span>
              <button className="text-link" onClick={() => notify('Size guide: your twin recommends ' + (product.sizes?.[Math.floor(product.sizes.length / 2) - 1] || 'One size'), 'neutral')}>
                Size guide <ArrowUpRight size={13} />
              </button>
            </div>
            <div className="size-row">
              {product.sizes?.map((item) => (
                <button key={item} className={`size-chip ${size === item ? 'is-active' : ''}`} onClick={() => setSize(item)}>
                  {item}
                </button>
              ))}
            </div>
            <div className="fit-callout">
              <span className="fit-callout-icon"><Check size={14} /></span>
              <p>
                <strong>{product.fit}.</strong> Recommended for a {twin.height} cm twin with a {twin.chest} cm chest.
              </p>
            </div>
          </div>

          <div className="quickview-actions">
            <div className="qty-stepper">
              <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity"><Minus size={14} /></button>
              <span>{qty}</span>
              <button onClick={() => setQty(qty + 1)} aria-label="Increase quantity"><Plus size={14} /></button>
            </div>
            <Button
              onClick={() => {
                addToCart(product, { size, color, qty })
                setQuickViewId(null)
              }}
              icon={<ShoppingBag size={17} />}
              className="grow"
            >
              Add to bag
            </Button>
            <button
              className={`quickview-wishlist ${saved ? 'is-saved' : ''}`}
              onClick={() => toggleWishlist(product)}
              aria-label="Save to wishlist"
            >
              <Heart size={19} fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>
          <div className="quickview-perks">
            <span>Free delivery over $75</span>
            <span>30-day easy returns</span>
            <span>{product.sustainability}</span>
          </div>
        </div>
      </div>
      <button
        className="quickview-next"
        onClick={() => {
          setQuickViewId(null)
          navigate(`/product?id=${product.id}`)
        }}
      >
        Full product details <ChevronRight size={15} />
      </button>
    </Modal>
  )
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  )
}
