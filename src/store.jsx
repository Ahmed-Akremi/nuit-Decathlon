import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  initialBikeFit,
  initialLook,
  initialTwin,
  products,
} from './data'

const StoreContext = createContext(null)
const STORAGE_KEY = 'decathlon-smart-twin-v1'

function readStorage() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
  } catch {
    return {}
  }
}

function getRoute() {
  const raw = window.location.hash.replace(/^#/, '') || '/'
  const [path, queryString = ''] = raw.split('?')
  return { path: path || '/', query: new URLSearchParams(queryString) }
}

const seedOrders = [
  {
    id: 'DS-28419',
    date: 'Nov 18, 2026',
    status: 'Delivered',
    total: 189.98,
    items: [
      { productId: 'aerorun-pro', size: '10', color: 'Signal Red', qty: 1 },
      { productId: 'coretech-tee', size: 'M', color: 'Optic White', qty: 1 },
    ],
  },
  {
    id: 'DS-27904',
    date: 'Oct 02, 2026',
    status: 'Delivered',
    total: 119.99,
    items: [{ productId: 'aeroshell-jacket', size: 'M', color: 'Midnight', qty: 1 }],
  },
]

export function StoreProvider({ children }) {
  const saved = useMemo(readStorage, [])
  const [route, setRoute] = useState(getRoute)
  const [twin, setTwin] = useState(() => ({ ...initialTwin, ...(saved.twin || {}) }))
  const [look, setLook] = useState(() => ({ ...initialLook, ...(saved.look || {}) }))
  const [bikeFit, setBikeFit] = useState(() => ({ ...initialBikeFit, ...(saved.bikeFit || {}) }))
  const [cart, setCart] = useState(saved.cart || [])
  const [wishlist, setWishlist] = useState(saved.wishlist || ['cloudstride-elite', 'flexform-tights'])
  const [orders, setOrders] = useState(saved.orders || seedOrders)
  const [cartOpen, setCartOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [quickViewId, setQuickViewId] = useState(null)
  const [toast, setToast] = useState(null)
  const [savedLooks, setSavedLooks] = useState(saved.savedLooks || [])
  const [booking, setBooking] = useState(saved.booking || null)
  const [stylistSeed, setStylistSeed] = useState('')
  // Accessibility & personalisation preferences (Level 3 / Level 4).
  const [prefs, setPrefsState] = useState(() => ({
    reading: false,
    contrast: false,
    dyslexia: false,
    motion: false,
    fontScale: 1,
    level: 'beginner',
    ...(saved.prefs || {}),
  }))
  const setPrefs = (patch) => setPrefsState((current) => ({ ...current, ...patch }))

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('a11y-reading', prefs.reading)
    root.classList.toggle('a11y-contrast', prefs.contrast)
    root.classList.toggle('a11y-dyslexia', prefs.dyslexia)
    root.classList.toggle('a11y-still', prefs.motion)
    root.style.fontSize = `${Math.round(prefs.fontScale * 100)}%`
  }, [prefs])

  useEffect(() => {
    const onHash = () => {
      setRoute(getRoute())
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ twin, look, bikeFit, cart, wishlist, orders, savedLooks, booking, prefs }),
    )
  }, [twin, look, bikeFit, cart, wishlist, orders, savedLooks, booking, prefs])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const notify = (message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() })
  }

  const navigate = (to) => {
    setMobileNavOpen(false)
    setSearchOpen(false)
    if (window.location.hash === `#${to}`) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    window.location.hash = to
  }

  const addToCart = (product, options = {}) => {
    if (!product) return
    const size = options.size || product.sizes?.[Math.floor((product.sizes?.length || 1) / 2)] || 'One size'
    const color = options.color || product.colorName || 'Default'
    const qty = options.qty || 1
    const key = `${product.id}-${size}-${color}`
    setCart((current) => {
      const existing = current.find((item) => item.key === key)
      if (existing) {
        return current.map((item) => (item.key === key ? { ...item, qty: item.qty + qty } : item))
      }
      return [...current, { key, productId: product.id, size, color, qty, unitPrice: options.unitPrice }]
    })
    notify(`${product.name} added to your bag`)
    if (options.open !== false) setCartOpen(true)
  }

  const addManyToCart = (items) => {
    setCart((current) => {
      const next = [...current]
      items.forEach(({ product, size, color }) => {
        const chosenSize = size || product.sizes?.[0] || 'One size'
        const chosenColor = color || product.colorName || 'Default'
        const key = `${product.id}-${chosenSize}-${chosenColor}`
        const existing = next.find((item) => item.key === key)
        if (existing) existing.qty += 1
        else next.push({ key, productId: product.id, size: chosenSize, color: chosenColor, qty: 1 })
      })
      return next
    })
    notify(`${items.length} pieces added to your bag`)
  }

  const updateQty = (key, quantity) => {
    if (quantity < 1) {
      setCart((current) => current.filter((item) => item.key !== key))
      return
    }
    setCart((current) => current.map((item) => (item.key === key ? { ...item, qty: quantity } : item)))
  }

  const removeFromCart = (key) => {
    setCart((current) => current.filter((item) => item.key !== key))
    notify('Item removed from your bag', 'neutral')
  }

  const toggleWishlist = (product) => {
    setWishlist((current) => {
      const exists = current.includes(product.id)
      notify(exists ? `${product.name} removed from saved items` : `${product.name} saved to your wishlist`, 'neutral')
      return exists ? current.filter((id) => id !== product.id) : [...current, product.id]
    })
  }

  const placeOrder = ({ name, email, address }, totalOverride) => {
    if (!cart.length) return null
    const subtotal = cart.reduce((sum, item) => {
      const product = products.find((p) => p.id === item.productId)
      return sum + (item.unitPrice ?? product?.price ?? 0) * item.qty
    }, 0)
    const order = {
      id: `DS-${Math.floor(28500 + Math.random() * 1400)}`,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
      status: 'Processing',
      total: typeof totalOverride === 'number'
        ? Math.round(totalOverride * 100) / 100
        : Math.round((subtotal + (subtotal >= 75 ? 0 : 5.99)) * 100) / 100,
      items: cart.map((item) => ({
        productId: item.productId,
        size: item.size,
        color: item.color,
        qty: item.qty,
      })),
      name,
      email,
      address,
    }
    setOrders((current) => [order, ...current])
    setCart([])
    notify(`Order ${order.id} confirmed — thank you, ${name.split(' ')[0]}!`)
    return order
  }

  const saveLook = (override) => {
    const entry = { ...look, ...(override || {}), id: Date.now(), name: `Look ${savedLooks.length + 1}` }
    setSavedLooks((current) => [entry, ...current])
    notify('Your look has been saved')
  }

  const value = {
    route,
    navigate,
    twin,
    setTwin,
    look,
    setLook,
    bikeFit,
    setBikeFit,
    cart,
    addToCart,
    addManyToCart,
    updateQty,
    removeFromCart,
    cartCount: cart.reduce((sum, item) => sum + item.qty, 0),
    cartOpen,
    setCartOpen,
    wishlist,
    toggleWishlist,
    orders,
    placeOrder,
    quickViewId,
    setQuickViewId,
    searchOpen,
    setSearchOpen,
    mobileNavOpen,
    setMobileNavOpen,
    toast,
    notify,
    savedLooks,
    saveLook,
    booking,
    setBooking,
    stylistSeed,
    setStylistSeed,
    prefs,
    setPrefs,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore must be used inside StoreProvider')
  return context
}
