// Garment catalogue and fit engine for the Virtual Try-On studio.
// Measurements are sample garment dimensions in centimetres, not a validated
// size prediction. The 3D preview is an illustrative sample garment.

export const sizeOrder = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
export const fitOptions = ['Slim', 'Regular', 'Loose']

export const garmentCategories = [
  { id: 'tees', label: 'T-shirts', icon: 'Shirt', note: 'Everyday performance tees' },
  { id: 'jackets', label: 'Running jackets', icon: 'Wind', note: 'Shells and weather layers' },
  { id: 'pants', label: 'Sports pants', icon: 'Activity', note: 'Joggers and run pants' },
  { id: 'shorts', label: 'Shorts', icon: 'Footprints', note: 'Run and trail shorts' },
  { id: 'cycling', label: 'Cycling clothing', icon: 'Bike', note: 'Jerseys and ride layers' },
  { id: 'sets', label: 'Sportswear sets', icon: 'Layers', note: 'Matched top and bottom' },
]

const fitTargets = {
  Slim: { label: 'Slim', top: 5, bottom: 1, tolerance: 3.5, blurb: 'Close to the body with minimal extra fabric.' },
  Regular: { label: 'Regular', top: 8, bottom: 5, tolerance: 4, blurb: 'A little room to move without extra bulk.' },
  Loose: { label: 'Loose', top: 15, bottom: 10, tolerance: 5, blurb: 'Relaxed volume through the body and legs.' },
}

const statusLabels = {
  'too-tight': 'Too tight',
  snug: 'Snug',
  recommended: 'Good fit',
  roomy: 'Roomy',
  'too-loose': 'Too loose',
}

const statusShort = {
  'too-tight': 'Tight',
  snug: 'Snug',
  recommended: 'Good',
  roomy: 'Roomy',
  'too-loose': 'Loose',
}

const round1 = (value) => Math.round(value * 10) / 10
const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

function grow(base, steps, index) {
  const result = {}
  Object.entries(base).forEach(([key, value]) => {
    result[key] = round1(value + (steps[key] || 0) * index)
  })
  return result
}

function buildChart({ top, bottom }) {
  return Object.fromEntries(
    sizeOrder.map((size, index) => {
      const entry = {}
      if (top) entry.top = grow(top.base, top.steps, index)
      if (bottom) entry.bottom = grow(bottom.base, bottom.steps, index)
      return [size, entry]
    }),
  )
}

function statusForSpread(spread, tolerance) {
  if (spread < -tolerance * 1.6) return 'too-tight'
  if (spread < -tolerance) return 'snug'
  if (spread <= tolerance) return 'recommended'
  if (spread <= tolerance * 1.8) return 'roomy'
  return 'too-loose'
}

function topLengthInfo(dims, twin) {
  const estimatedTorso = Math.round(twin.height * 0.385)
  const delta = round1(dims.length - estimatedTorso)
  const status = delta < -4 ? 'short' : delta > 4 ? 'long' : 'balanced'
  return {
    status,
    delta,
    estimatedTorso,
    label:
      status === 'balanced'
        ? 'Balanced coverage'
        : `${Math.abs(delta)} cm ${status === 'short' ? 'shorter' : 'longer'} than your torso estimate`,
    shortLabel: status === 'balanced' ? 'balanced' : `${Math.abs(delta)} cm ${status}`,
    score: clamp(100 - Math.abs(delta) * 7, 0, 100),
  }
}

function bottomLengthInfo(dims, twin, isShort) {
  if (isShort) {
    const coverage = Math.round((dims.inseam / twin.inseam) * 100)
    return {
      status: 'designed',
      delta: 0,
      coverage,
      label: `${dims.inseam} cm inseam · about ${coverage}% leg coverage`,
      shortLabel: `${coverage}% coverage`,
      score: 100,
    }
  }
  const delta = round1(dims.inseam - twin.inseam)
  const status = delta < -4 ? 'short' : delta > 4 ? 'long' : 'balanced'
  return {
    status,
    delta,
    coverage: null,
    label:
      status === 'balanced'
        ? 'Matches your inseam within 4 cm'
        : `${Math.abs(delta)} cm ${status === 'short' ? 'shorter' : 'longer'} than your inseam`,
    shortLabel: status === 'balanced' ? 'balanced' : `${Math.abs(delta)} cm ${status}`,
    score: clamp(100 - Math.abs(delta) * 6, 0, 100),
  }
}

function analyzePart(type, dims, twin, target, tolerance) {
  const metric = type === 'top' ? 'chest' : 'waist'
  const body = type === 'top' ? twin.chest : twin.waist
  const garment = dims[metric]
  const ease = round1(garment - body)
  const spread = round1(ease - target)
  return {
    type,
    metric,
    body,
    garment,
    ease,
    spread,
    status: statusForSpread(spread, tolerance),
    easeScore: clamp(100 - (Math.abs(spread) / tolerance) * 30, 0, 100),
    hipEase: type === 'bottom' ? round1(dims.hips - twin.hips) : null,
  }
}

export function analyzeGarment(garment, twin, selectedSize = 'M', preferredFit = 'Regular') {
  const target = fitTargets[preferredFit] || fitTargets.Regular
  const stretch = garment.stretch || 0
  const compareLabel = garment.kind === 'bottom' ? 'Waist' : 'Chest'
  const compareBody = garment.kind === 'bottom' ? twin.waist : twin.chest

  const analyses = sizeOrder.map((size) => {
    const dims = garment.chart[size]
    const top = dims.top ? analyzePart('top', dims.top, twin, target.top, target.tolerance) : null
    const bottom = dims.bottom ? analyzePart('bottom', dims.bottom, twin, target.bottom, target.tolerance) : null

    let primary = top || bottom
    let easeScore = primary.easeScore
    if (top && bottom) {
      easeScore = (top.easeScore + bottom.easeScore) / 2
      primary = top.easeScore <= bottom.easeScore ? top : bottom
    }

    let lengthInfo
    if (garment.kind === 'top') lengthInfo = topLengthInfo(dims.top, twin)
    else if (garment.kind === 'bottom') lengthInfo = bottomLengthInfo(dims.bottom, twin, garment.shortInseam)
    else {
      const topInfo = topLengthInfo(dims.top, twin)
      const bottomInfo = bottomLengthInfo(dims.bottom, twin, garment.shortInseam)
      lengthInfo = {
        status: topInfo.status === 'balanced' && bottomInfo.status !== 'short' && bottomInfo.status !== 'long'
          ? 'balanced'
          : 'check',
        delta: round1((topInfo.delta + (bottomInfo.delta || 0)) / 2),
        label: `Top ${topInfo.shortLabel} · Leg ${bottomInfo.shortLabel}`,
        shortLabel: topInfo.status === 'balanced' && bottomInfo.status !== 'short' && bottomInfo.status !== 'long'
          ? 'balanced'
          : 'check',
        score: (topInfo.score + bottomInfo.score) / 2,
      }
    }

    const score = Math.round(easeScore * 0.78 + lengthInfo.score * 0.22)
    const comfortScore = Math.round(score * 0.8 + clamp(60 + stretch * 4, 60, 100) * 0.2)
    const comfortLabel =
      comfortScore >= 90 ? 'Excellent' : comfortScore >= 80 ? 'High' : comfortScore >= 68 ? 'Moderate' : 'Low'

    return {
      size,
      top,
      bottom,
      primary,
      primaryEase: primary.ease,
      primaryLabel: primary.metric === 'chest' ? 'chest' : 'waist',
      status: primary.status,
      statusLabel: statusLabels[primary.status],
      shortLabel: statusShort[primary.status],
      easeScore,
      lengthInfo,
      score,
      comfortScore,
      comfortLabel,
      compareValue: garment.kind === 'bottom' ? dims.bottom.waist : dims.top.chest,
      compareBody,
      compareLabel,
    }
  })

  const ranked = [...analyses].sort((a, b) => b.score - a.score || sizeOrder.indexOf(a.size) - sizeOrder.indexOf(b.size))
  const recommendedSize = ranked[0].size
  const best = analyses.find((item) => item.size === recommendedSize)
  const selected = analyses.find((item) => item.size === selectedSize) || best
  const tightSizes = analyses.filter((item) => item.status === 'too-tight')
  const looseSizes = analyses.filter((item) => item.status === 'too-loose')

  let summary
  if (selected.status === 'too-tight') summary = `Estimated to be tight around the ${selected.primaryLabel}.`
  else if (selected.status === 'snug') summary = `A close fit around the ${selected.primaryLabel}.`
  else if (selected.status === 'recommended') summary = `Within your preferred ${target.label.toLowerCase()} fit range.`
  else if (selected.status === 'roomy') summary = `A roomier fit than your preferred ${target.label.toLowerCase()} range.`
  else summary = `Estimated to be loose around the ${selected.primaryLabel}.`

  return {
    analyses,
    recommendedSize,
    best,
    selected,
    tightSizes,
    looseSizes,
    target,
    compareLabel,
    compareBody,
    summary,
    estimates: {
      measurements: ['chest', 'waist', 'hips', 'height', 'inseam'],
      note: 'Fit estimates use garment dimensions and the measurements saved in your twin. The 3D garment is an illustrative preview, not a validated fit prediction.',
    },
  }
}

const teeTop = {
  base: { chest: 90, waist: 80, length: 65, sleeve: 19 },
  steps: { chest: 6, waist: 6, length: 1.3, sleeve: 0.9 },
}

export const garments = [
  {
    id: 'coretech-tee',
    category: 'tees',
    kind: 'top',
    typeLabel: 'Training T-shirt',
    name: 'CoreTech Training Tee',
    price: 34.99,
    rating: 4.6,
    reviews: 1102,
    image: '/images/tshirt1.jpg',
    badge: 'Everyday essential',
    productCategory: 'training',
    description: 'Quick-drying, odour-resistant and cut with room to move through every rep.',
    features: ['Quick-dry knit', 'Anti-odour finish', '100% recyclable'],
    fitLabel: 'Regular fit',
    sustainability: '100% recycled polyester',
    match: 92,
    stretch: 12,
    colors: [
      { name: 'Optic White', hex: '#F5F7FA' },
      { name: 'Midnight', hex: '#101828' },
      { name: 'Racing Blue', hex: '#0072CE' },
    ],
    avatar: { top: 'tee' },
    chart: buildChart({ top: teeTop }),
  },
  {
    id: 'velocity-run-tee',
    isNewProduct: true,
    category: 'tees',
    kind: 'top',
    typeLabel: 'Running T-shirt',
    name: 'Velocity Run Tee',
    price: 39.99,
    rating: 4.7,
    reviews: 486,
    image: '/images/tshirt1.jpg',
    badge: 'Twin pick',
    productCategory: 'running',
    description: 'A light, airy run tee with a dropped shoulder and laser-cut ventilation.',
    features: ['Laser-cut vents', 'Dropped shoulder', 'Reflective back tab'],
    fitLabel: 'Athletic fit',
    sustainability: '88% recycled polyester',
    match: 95,
    stretch: 14,
    colors: [
      { name: 'Racing Blue', hex: '#0072CE' },
      { name: 'Optic White', hex: '#F5F7FA' },
      { name: 'Midnight', hex: '#101828' },
    ],
    avatar: { top: 'tee' },
    chart: buildChart({
      top: {
        base: { chest: 88, waist: 78, length: 63, sleeve: 18 },
        steps: { chest: 6, waist: 6, length: 1.3, sleeve: 0.9 },
      },
    }),
  },
  {
    id: 'windshell-lite-jacket',
    isNewProduct: true,
    category: 'jackets',
    kind: 'top',
    typeLabel: 'Running jacket',
    name: 'WindShield Lite Jacket',
    price: 89.99,
    rating: 4.8,
    reviews: 312,
    image: '/images/jacket1.jpg',
    badge: 'Packable',
    productCategory: 'running',
    description: 'A featherweight wind shell that packs into its own pocket and cuts the chill on early starts.',
    features: ['Wind-resistant front', 'Packs into pocket', 'Reflective trim'],
    fitLabel: 'Regular fit',
    sustainability: 'Bluesign approved fabric',
    match: 94,
    stretch: 8,
    colors: [
      { name: 'Midnight', hex: '#101828' },
      { name: 'Racing Blue', hex: '#0072CE' },
      { name: 'Signal', hex: '#E05B45' },
    ],
    avatar: { top: 'jacket' },
    chart: buildChart({
      top: {
        base: { chest: 92, waist: 82, length: 67, sleeve: 57 },
        steps: { chest: 6, waist: 6, length: 1.6, sleeve: 1 },
      },
    }),
  },
  {
    id: 'stormshell-pro-jacket',
    isNewProduct: true,
    category: 'jackets',
    kind: 'top',
    typeLabel: 'Weatherproof jacket',
    name: 'StormShell Pro Jacket',
    price: 129.99,
    rating: 4.8,
    reviews: 208,
    image: '/images/jacket1.jpg',
    badge: 'New',
    productCategory: 'outdoor',
    description: 'A seam-sealed shell for wet commutes and long runs, with a soft brushed collar.',
    features: ['10K waterproof', 'Seam-sealed', 'Brushed collar'],
    fitLabel: 'Regular fit',
    sustainability: 'Recycled ripstop shell',
    match: 93,
    stretch: 6,
    colors: [
      { name: 'Midnight', hex: '#101828' },
      { name: 'Storm Grey', hex: '#667085' },
      { name: 'Signal', hex: '#D84A3A' },
    ],
    avatar: { top: 'jacket' },
    chart: buildChart({
      top: {
        base: { chest: 94, waist: 84, length: 69, sleeve: 58 },
        steps: { chest: 6.2, waist: 6.2, length: 1.6, sleeve: 1 },
      },
    }),
  },
  {
    id: 'aeroshell-jacket',
    category: 'cycling',
    kind: 'top',
    typeLabel: 'Cycling jacket',
    name: 'AeroShell Cycling Jacket',
    price: 119.99,
    rating: 4.8,
    reviews: 328,
    image: '/images/jacket1.jpg',
    badge: 'Staff pick',
    productCategory: 'cycling',
    description: 'A windproof shell cut for the ride, with a dropped tail and reflective details.',
    features: ['Windproof front panel', 'Dropped tail', 'Ventilated back'],
    fitLabel: 'Race fit',
    sustainability: 'Bluesign approved fabric',
    match: 95,
    stretch: 10,
    colors: [
      { name: 'Midnight', hex: '#101828' },
      { name: 'Racing Blue', hex: '#0072CE' },
      { name: 'Signal', hex: '#FA5A3D' },
    ],
    avatar: { top: 'jacket' },
    chart: buildChart({
      top: {
        base: { chest: 90, waist: 80, length: 64, sleeve: 56 },
        steps: { chest: 5.5, waist: 5.5, length: 1.2, sleeve: 0.8 },
      },
    }),
  },
  {
    id: 'aero-race-jersey',
    isNewProduct: true,
    category: 'cycling',
    kind: 'top',
    typeLabel: 'Cycling jersey',
    name: 'Aero Race Jersey',
    price: 79.99,
    rating: 4.7,
    reviews: 264,
    image: '/images/cycling.jpg',
    badge: 'Ride ready',
    productCategory: 'cycling',
    description: 'A close-cut jersey with three rear pockets, a full-length zip and breathable side panels.',
    features: ['3 rear pockets', 'Full-length zip', 'Breathable side panels'],
    fitLabel: 'Race fit',
    sustainability: '76% recycled polyester',
    match: 96,
    stretch: 16,
    colors: [
      { name: 'Racing Blue', hex: '#0072CE' },
      { name: 'Midnight', hex: '#101828' },
      { name: 'Optic White', hex: '#F5F7FA' },
    ],
    avatar: { top: 'jersey' },
    chart: buildChart({
      top: {
        base: { chest: 90, waist: 80, length: 62, sleeve: 21 },
        steps: { chest: 6, waist: 6, length: 1.1, sleeve: 0.6 },
      },
    }),
  },
  {
    id: 'motionflex-jogger',
    isNewProduct: true,
    category: 'pants',
    kind: 'bottom',
    typeLabel: 'Training jogger',
    name: 'MotionFlex Jogger',
    price: 64.99,
    rating: 4.7,
    reviews: 538,
    image: '/images/leggings1.jpg',
    badge: 'Twin pick',
    productCategory: 'training',
    description: 'A tapered jogger with four-way stretch, zip pockets and a soft brushed waistband.',
    features: ['4-way stretch', 'Zip side pockets', 'Tapered leg'],
    fitLabel: 'Regular fit',
    sustainability: '72% recycled polyester',
    match: 94,
    stretch: 18,
    colors: [
      { name: 'Midnight', hex: '#101828' },
      { name: 'Graphite', hex: '#667085' },
      { name: 'Racing Blue', hex: '#0072CE' },
    ],
    avatar: { bottom: 'pants' },
    chart: buildChart({
      bottom: {
        base: { waist: 72, hips: 90, outseam: 98, inseam: 78 },
        steps: { waist: 6, hips: 6, outseam: 1.2, inseam: 1.3 },
      },
    }),
  },
  {
    id: 'endurance-run-pant',
    isNewProduct: true,
    category: 'pants',
    kind: 'bottom',
    typeLabel: 'Running pant',
    name: 'Endurance Run Pant',
    price: 74.99,
    rating: 4.6,
    reviews: 196,
    image: '/images/run.jpg',
    badge: 'Cold weather',
    productCategory: 'running',
    description: 'A lightweight run pant with a drawcord waist, ankle zips and a reflective calf panel.',
    features: ['Ankle zips', 'Drawcord waist', 'Reflective calf panel'],
    fitLabel: 'Regular fit',
    sustainability: '64% recycled nylon',
    match: 92,
    stretch: 14,
    colors: [
      { name: 'Midnight', hex: '#101828' },
      { name: 'Storm Grey', hex: '#667085' },
      { name: 'Racing Blue', hex: '#0072CE' },
    ],
    avatar: { bottom: 'pants' },
    chart: buildChart({
      bottom: {
        base: { waist: 70, hips: 88, outseam: 96, inseam: 76 },
        steps: { waist: 6, hips: 6, outseam: 1.2, inseam: 1.4 },
      },
    }),
  },
  {
    id: 'aerosplit-shorts',
    category: 'shorts',
    kind: 'bottom',
    typeLabel: '5" running shorts',
    name: 'AeroSplit 5" Shorts',
    price: 44.99,
    rating: 4.7,
    reviews: 714,
    image: '/images/leggings1.jpg',
    badge: 'Twin pick',
    productCategory: 'running',
    description: 'A featherlight split short with a supportive inner brief and a secure phone pocket.',
    features: ['4-way stretch shell', 'Zip phone pocket', 'Reflective trim'],
    fitLabel: 'Regular fit',
    sustainability: '86% recycled materials',
    match: 95,
    stretch: 20,
    shortInseam: true,
    colors: [
      { name: 'Midnight', hex: '#101828' },
      { name: 'Racing Blue', hex: '#0072CE' },
      { name: 'Arctic', hex: '#C8D0DA' },
    ],
    avatar: { bottom: 'shorts' },
    chart: buildChart({
      bottom: {
        base: { waist: 72, hips: 90, outseam: 36, inseam: 12.7 },
        steps: { waist: 6, hips: 6, outseam: 1, inseam: 0 },
      },
    }),
  },
  {
    id: 'trail-7-short',
    isNewProduct: true,
    category: 'shorts',
    kind: 'bottom',
    typeLabel: '7" trail shorts',
    name: 'Trail 7" Short',
    price: 49.99,
    rating: 4.8,
    reviews: 288,
    image: '/images/run.jpg',
    badge: 'Trail ready',
    productCategory: 'outdoor',
    description: 'A longer trail short with a stretch waistband, grippy hem and two easy-reach pockets.',
    features: ['7" inseam', 'Grippy hem', '2 easy-reach pockets'],
    fitLabel: 'Regular fit',
    sustainability: '70% recycled ripstop',
    match: 93,
    stretch: 16,
    shortInseam: true,
    colors: [
      { name: 'Graphite', hex: '#475467' },
      { name: 'Midnight', hex: '#101828' },
      { name: 'Moss', hex: '#556B4E' },
    ],
    avatar: { bottom: 'shorts' },
    chart: buildChart({
      bottom: {
        base: { waist: 70, hips: 88, outseam: 40, inseam: 17.8 },
        steps: { waist: 6, hips: 6, outseam: 1, inseam: 0 },
      },
    }),
  },
  {
    id: 'run-club-set',
    isNewProduct: true,
    category: 'sets',
    kind: 'set',
    typeLabel: 'Tee + shorts set',
    name: 'Run Club Set',
    price: 79.99,
    rating: 4.8,
    reviews: 172,
    image: '/images/tryon.jpg',
    badge: 'Set saving',
    productCategory: 'running',
    description: 'A matched run tee and 5" short, cut from the same light, quick-drying knit.',
    features: ['Matched colourway', 'Quick-dry knit', 'Set saving'],
    fitLabel: 'Regular fit',
    sustainability: '84% recycled materials',
    match: 96,
    stretch: 16,
    shortInseam: true,
    colors: [
      { name: 'Racing Blue', hex: '#0072CE' },
      { name: 'Midnight', hex: '#101828' },
      { name: 'Optic White', hex: '#F5F7FA' },
    ],
    avatar: { top: 'tee', bottom: 'shorts' },
    chart: buildChart({
      top: teeTop,
      bottom: {
        base: { waist: 72, hips: 90, outseam: 36, inseam: 12.7 },
        steps: { waist: 6, hips: 6, outseam: 1, inseam: 0 },
      },
    }),
  },
  {
    id: 'studio-training-set',
    isNewProduct: true,
    category: 'sets',
    kind: 'set',
    typeLabel: 'Tee + pant set',
    name: 'Studio Training Set',
    price: 99.99,
    rating: 4.7,
    reviews: 134,
    image: '/images/training.jpg',
    badge: 'Studio pick',
    productCategory: 'training',
    description: 'A studio-ready tee and tapered pant with a soft hand-feel and a clean, matched finish.',
    features: ['Matched colourway', 'Brushed inner waistband', 'Set saving'],
    fitLabel: 'Regular fit',
    sustainability: '68% recycled materials',
    match: 95,
    stretch: 18,
    colors: [
      { name: 'Midnight', hex: '#101828' },
      { name: 'Optic White', hex: '#F5F7FA' },
      { name: 'Racing Blue', hex: '#0072CE' },
    ],
    avatar: { top: 'tee', bottom: 'pants' },
    chart: buildChart({
      top: {
        base: { chest: 92, waist: 82, length: 67, sleeve: 19 },
        steps: { chest: 6, waist: 6, length: 1.3, sleeve: 0.8 },
      },
      bottom: {
        base: { waist: 72, hips: 90, outseam: 100, inseam: 80 },
        steps: { waist: 6, hips: 6, outseam: 1.2, inseam: 1.2 },
      },
    }),
  },
]

export const garmentProductRecords = garments
  .filter((garment) => garment.isNewProduct)
  .map((garment) => ({
    id: garment.id,
    name: garment.name,
    subtitle: garment.typeLabel,
    category: garment.productCategory,
    type: 'Apparel',
    price: garment.price,
    rating: garment.rating,
    reviews: garment.reviews,
    image: garment.image,
    badge: garment.badge,
    colors: garment.colors.map((color) => color.hex),
    colorName: garment.colors[0].name,
    sizes: sizeOrder,
    description: garment.description,
    features: garment.features,
    fit: garment.fitLabel,
    sustainability: garment.sustainability,
    match: garment.match,
  }))
