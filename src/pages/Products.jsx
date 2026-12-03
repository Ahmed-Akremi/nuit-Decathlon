import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Filter,
  Leaf,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import { useStore } from '../store'
import { categories, products } from '../data'
import { Button, Eyebrow, ProductCard } from '../components/UI'

const types = ['Footwear', 'Apparel', 'Bikes', 'Accessories', 'Equipment']
const sortOptions = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'price-low', label: 'Price: low to high' },
  { id: 'price-high', label: 'Price: high to low' },
  { id: 'rating', label: 'Top rated' },
]

function FilterPanel({ filters, setFilters, activeCount, reset, compact = false }) {
  return (
    <div className={`filter-panel ${compact ? 'compact' : ''}`}>
      <div className="filter-panel-head">
        <div><SlidersHorizontal size={17} /><strong>Filters</strong>{activeCount > 0 && <span className="filter-count">{activeCount}</span>}</div>
        {activeCount > 0 && <button onClick={reset}>Clear all</button>}
      </div>
      <div className="filter-group">
        <span className="filter-label">Sport</span>
        <div className="filter-category-list">
          <button className={filters.category === 'all' ? 'is-active' : ''} onClick={() => setFilters({ ...filters, category: 'all' })}>
            All sports <span>{products.length}</span>
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              className={filters.category === category.id ? 'is-active' : ''}
              onClick={() => setFilters({ ...filters, category: category.id })}
            >
              {category.name} <span>{products.filter((p) => p.category === category.id).length}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="filter-group">
        <span className="filter-label">Category</span>
        <div className="filter-check-list">
          {types.map((type) => (
            <label key={type}>
              <input
                type="checkbox"
                checked={filters.types.includes(type)}
                onChange={(event) => {
                  setFilters({
                    ...filters,
                    types: event.target.checked
                      ? [...filters.types, type]
                      : filters.types.filter((t) => t !== type),
                  })
                }}
              />
              <span>{type}</span>
              <em>{products.filter((p) => p.type === type).length}</em>
            </label>
          ))}
        </div>
      </div>
      <div className="filter-group">
        <div className="filter-label-row"><span className="filter-label">Max price</span><strong>${filters.maxPrice.toLocaleString()}</strong></div>
        <input
          type="range"
          min="20"
          max="2000"
          step="10"
          value={filters.maxPrice}
          onChange={(event) => setFilters({ ...filters, maxPrice: Number(event.target.value) })}
          style={{ '--range-progress': `${((filters.maxPrice - 20) / 1980) * 100}%` }}
          aria-label="Maximum price"
        />
        <div className="range-ends"><span>$20</span><span>$2,000</span></div>
      </div>
      <div className="filter-group">
        <span className="filter-label">Availability</span>
        <label className="toggle-row">
          <span>In stock only</span>
          <input type="checkbox" checked={filters.inStock} onChange={(event) => setFilters({ ...filters, inStock: event.target.checked })} />
          <span className="toggle" />
        </label>
        <label className="toggle-row">
          <span>Twin match 95%+</span>
          <input type="checkbox" checked={filters.twinMatch} onChange={(event) => setFilters({ ...filters, twinMatch: event.target.checked })} />
          <span className="toggle" />
        </label>
        <label className="toggle-row">
          <span className="toggle-row-icon"><Leaf size={14} /> Second Life only</span>
          <input type="checkbox" checked={filters.secondLife} onChange={(event) => setFilters({ ...filters, secondLife: event.target.checked })} />
          <span className="toggle" />
        </label>
      </div>
      <div className="filter-sustain-note">
        <Leaf size={16} />
        <p><strong>Lower-impact choices.</strong> Items with recycled or Second Life certification are marked in green.</p>
      </div>
    </div>
  )
}

export default function Products() {
  const { route, twin, navigate, setQuickViewId } = useStore()
  const categoryParam = route.query.get('category')
  const searchParam = route.query.get('q') || ''
  const secondLifeParam = route.query.get('secondLife') === '1'

  const initialFilters = {
    category: categoryParam && categories.some((c) => c.id === categoryParam) ? categoryParam : 'all',
    types: [],
    maxPrice: 2000,
    inStock: false,
    twinMatch: false,
    secondLife: secondLifeParam,
    search: searchParam,
    sort: 'recommended',
  }
  const [filters, setFilters] = useState(initialFilters)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  useEffect(() => {
    setFilters((current) => ({
      ...current,
      category: categoryParam && categories.some((c) => c.id === categoryParam) ? categoryParam : 'all',
      search: searchParam,
      secondLife: secondLifeParam,
    }))
  }, [categoryParam, searchParam, secondLifeParam])

  useEffect(() => {
    if (!mobileFiltersOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [mobileFiltersOpen])

  const filtered = useMemo(() => {
    let result = products.filter((product) => {
      if (filters.category !== 'all' && product.category !== filters.category) return false
      if (filters.types.length && !filters.types.includes(product.type)) return false
      if (product.price > filters.maxPrice) return false
      if (filters.secondLife && !product.secondLife) return false
      if (filters.twinMatch && product.match < 95) return false
      if (filters.search) {
        const q = filters.search.toLowerCase()
        if (!`${product.name} ${product.subtitle} ${product.category} ${product.type}`.toLowerCase().includes(q)) return false
      }
      return true
    })
    if (filters.sort === 'price-low') result = [...result].sort((a, b) => a.price - b.price)
    if (filters.sort === 'price-high') result = [...result].sort((a, b) => b.price - a.price)
    if (filters.sort === 'rating') result = [...result].sort((a, b) => b.rating - a.rating)
    if (filters.sort === 'recommended') result = [...result].sort((a, b) => b.match - a.match)
    return result
  }, [filters])

  const activeCount =
    (filters.category !== 'all' ? 1 : 0) +
    filters.types.length +
    (filters.maxPrice < 2000 ? 1 : 0) +
    (filters.inStock ? 1 : 0) +
    (filters.twinMatch ? 1 : 0) +
    (filters.secondLife ? 1 : 0) +
    (filters.search ? 1 : 0)

  const reset = () => setFilters({ category: 'all', types: [], maxPrice: 2000, inStock: false, twinMatch: false, secondLife: false, search: '', sort: 'recommended' })

  const activeCategoryLabel = categories.find((c) => c.id === filters.category)?.name

  return (
    <main className="products-page">
      <section className="products-hero">
        <div className="products-hero-word" aria-hidden="true">EXPLORE</div>
        <div className="container products-hero-inner">
          <div>
            <Eyebrow>PRODUCT EXPLORER / 2026 COLLECTION</Eyebrow>
            <h1>Gear that fits<br />the way you <em>move.</em></h1>
          </div>
          <div className="products-hero-side">
            <p>Every product is scored against your digital twin. See what fits before it arrives.</p>
            <div className="products-search">
              <Search size={18} />
              <input
                placeholder="Search the collection"
                value={filters.search}
                onChange={(event) => setFilters({ ...filters, search: event.target.value })}
                aria-label="Search products"
              />
              {filters.search && <button onClick={() => setFilters({ ...filters, search: '' })} aria-label="Clear search"><X size={16} /></button>}
            </div>
          </div>
        </div>
      </section>

      <div className="container products-shell">
        <aside className="products-sidebar">
          <FilterPanel filters={filters} setFilters={setFilters} activeCount={activeCount} reset={reset} />
        </aside>

        <div className="products-main">
          <div className="products-toolbar">
            <div>
              <button className="mobile-filter-btn" onClick={() => setMobileFiltersOpen(true)}>
                <Filter size={16} /> Filters {activeCount > 0 && <span>{activeCount}</span>}
              </button>
              <span className="result-count"><strong>{filtered.length}</strong> products {activeCategoryLabel ? `in ${activeCategoryLabel}` : ''}</span>
            </div>
            <div className="products-toolbar-right">
              <span className="twin-scored"><Sparkles size={14} /> Scored for your twin</span>
              <label className="sort-select">
                <span>Sort by</span>
                <select value={filters.sort} onChange={(event) => setFilters({ ...filters, sort: event.target.value })}>
                  {sortOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
                <ChevronDown size={14} />
              </label>
            </div>
          </div>

          {activeCount > 0 && (
            <div className="active-filters">
              {filters.search && <button onClick={() => setFilters({ ...filters, search: '' })}>“{filters.search}” <X size={12} /></button>}
              {filters.category !== 'all' && <button onClick={() => setFilters({ ...filters, category: 'all' })}>{activeCategoryLabel} <X size={12} /></button>}
              {filters.types.map((type) => <button key={type} onClick={() => setFilters({ ...filters, types: filters.types.filter((t) => t !== type) })}>{type} <X size={12} /></button>)}
              {filters.maxPrice < 2000 && <button onClick={() => setFilters({ ...filters, maxPrice: 2000 })}>Under ${filters.maxPrice} <X size={12} /></button>}
              {filters.twinMatch && <button onClick={() => setFilters({ ...filters, twinMatch: false })}>Twin match 95%+ <X size={12} /></button>}
              {filters.secondLife && <button onClick={() => setFilters({ ...filters, secondLife: false })}>Second Life <X size={12} /></button>}
              <button className="clear-filters-link" onClick={reset}>Clear all</button>
            </div>
          )}

          <div className="products-twin-tip">
            <div className="twin-tip-icon"><Sparkles size={18} /></div>
            <div>
              <strong>Your twin's edit</strong>
              <p>We've prioritised {twin.sport.toLowerCase()} gear in {twin.fit.toLowerCase()} fits, tuned for your {twin.height} cm frame.</p>
            </div>
            <button onClick={() => navigate('/stylist')}>Ask the stylist <ArrowRight size={14} /></button>
          </div>

          {filtered.length > 0 ? (
            <div className="products-grid">
              {filtered.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          ) : (
            <div className="products-empty">
              <div className="products-empty-icon"><Search size={28} /></div>
              <h2>No products found.</h2>
              <p>Try widening your filters or exploring another sport. Your twin can also find something specific for you.</p>
              <div>
                <Button onClick={reset} variant="dark">Reset filters</Button>
                <Button to="/stylist" variant="outline">Ask the AI Stylist</Button>
              </div>
            </div>
          )}

          <div className="products-endnote">
            <div><Check size={15} /><span>Every product independently verified by Decathlon athletes</span></div>
            <div><Leaf size={15} /><span>Lower-impact choices clearly labelled</span></div>
            <div><Sparkles size={15} /><span>Fit guidance personalised to your twin</span></div>
          </div>
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="mobile-filter-overlay" onClick={(event) => event.target === event.currentTarget && setMobileFiltersOpen(false)}>
          <div className="mobile-filter-sheet">
            <div className="mobile-filter-top">
              <strong>Filters</strong>
              <button onClick={() => setMobileFiltersOpen(false)} aria-label="Close filters"><X size={20} /></button>
            </div>
            <FilterPanel filters={filters} setFilters={setFilters} activeCount={activeCount} reset={reset} compact />
            <div className="mobile-filter-actions">
              <button className="text-link" onClick={reset}>Clear all</button>
              <Button onClick={() => setMobileFiltersOpen(false)}>Show {filtered.length} products</Button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
