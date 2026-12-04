// Rich product sheets for the adaptive product page (/#/product?id=...).
// `complexity` drives the layout: a simple everyday item gets a short,
// decision-first page; a technical item gets geometry, components and workshop.

export const detailedProducts = [
  {
    id: 'run-socks-ankle',
    name: 'RunCool Ankle Socks',
    subtitle: 'Breathable running socks — sold in packs',
    category: 'running',
    type: 'Socks',
    complexity: 'simple',
    price: 9.99,
    rating: 4.7,
    reviews: 3812,
    image: '/images/socks.svg',
    badge: 'Everyday essential',
    colors: ['#F5F7FA', '#101828', '#3643BA'],
    colorName: 'Optic White',
    sizes: ['35-38', '39-42', '43-46', '47-50'],
    description:
      'Thin, breathable ankle socks with a padded heel tab and a reinforced toe. Made to be worn every day and washed at 40°C hundreds of times.',
    features: ['Anti-blister heel tab', 'Reinforced heel & toe', 'Mesh ventilation zone', 'Left / right anatomical'],
    fit: 'True to shoe size',
    sustainability: '65% recycled polyester',
    match: 96,
    packs: [
      { qty: 1, price: 9.99 },
      { qty: 3, price: 24.99, tag: 'Most chosen' },
      { qty: 5, price: 37.99, tag: 'Best price / pair' },
    ],
    durability: {
      washes: 300,
      abrasion: 82, // Martindale-style score out of 100
      label: 'Lab-tested: 300 washes at 40°C without holes on heel or toe.',
    },
    simple: {
      beginner: 'Light socks that keep your feet dry and stop the heel from rubbing. Take the same size as your shoes.',
      expert: 'Polyamide/elastane knit, 1.2 mm terry under the heel and forefoot, 3D-knit heel cup, flat toe seam (linking). 300-wash abrasion protocol.',
    },
    accessories: ['aerorun-pro', 'aerosplit-shorts', 'coretech-tee'],
    repair: { score: 6.1, text: 'Darning kit sold in store. Recycled through our textile take-back bins once worn out.' },
  },
  {
    id: 'gravel-gr520',
    name: 'GRVL 520 Gravel Bike',
    subtitle: 'Aluminium gravel bike, 1×11, 45 mm tyres',
    category: 'cycling',
    type: 'Bikes',
    complexity: 'technical',
    price: 1199,
    compareAt: 1349,
    rating: 4.8,
    reviews: 412,
    image: '/images/bike1.jpg',
    badge: 'Workshop set-up included',
    colors: ['#4B5D3A', '#101828', '#C9B79C'],
    colorName: 'Olive',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    description:
      'A versatile gravel bike to ride from your door to the forest tracks. Stable geometry, wide tyres and a simple 1× drivetrain that tolerates mud.',
    features: ['6061 aluminium frame', 'Carbon fork, thru-axles', 'SRAM Apex 1×11', 'Hydraulic disc brakes', 'Tubeless-ready 45 mm tyres'],
    fit: 'Endurance gravel geometry',
    sustainability: 'Frame guaranteed for life · parts available 10 years',
    match: 94,
    // Geometry in mm (and degrees) per frame size.
    geometry: {
      columns: ['XS', 'S', 'M', 'L', 'XL'],
      riderHeight: [[150, 162], [162, 172], [172, 182], [182, 192], [192, 202]],
      rows: [
        { key: 'stack', label: 'Stack', unit: 'mm', values: [548, 566, 585, 607, 630], hint: 'Height of the bars: higher = more upright.' },
        { key: 'reach', label: 'Reach', unit: 'mm', values: [372, 380, 389, 397, 405], hint: 'Length to the bars: shorter = less stretched.' },
        { key: 'headAngle', label: 'Head angle', unit: '°', values: [70, 70.5, 71, 71.5, 71.5], hint: 'Slacker = more stable on loose ground.' },
        { key: 'seatAngle', label: 'Seat angle', unit: '°', values: [74.5, 74, 73.5, 73.5, 73], hint: 'Position of the saddle above the cranks.' },
        { key: 'chainstay', label: 'Chainstay', unit: 'mm', values: [430, 430, 430, 435, 435], hint: 'Longer = steadier, shorter = livelier.' },
        { key: 'standover', label: 'Standover', unit: 'mm', values: [715, 748, 781, 814, 846], hint: 'Must be below your inseam with room to spare.' },
      ],
    },
    components: [
      { group: 'Drivetrain', name: 'SRAM Apex 1×11, 40T / 11-42', beginner: 'One chainring: just one shifter to use.', expert: '40T narrow-wide, 11-42 cassette: 0.95 to 3.64 gear ratio.' },
      { group: 'Brakes', name: 'SRAM Apex hydraulic disc, 160 mm', beginner: 'Strong braking with one finger, even in the rain.', expert: 'Flat-mount, 160/160 rotors, DOT 5.1 fluid.' },
      { group: 'Wheels', name: 'Alloy 24 mm inner, tubeless ready', beginner: 'Strong wheels that accept puncture-proof set-ups.', expert: '24 mm internal width, 28 h, 12×142 / 12×100 thru-axles.' },
      { group: 'Tyres', name: 'Gravel King SK 700×45c', beginner: 'Wide tyres for comfort and grip off-road.', expert: '45 mm, 120 TPI, run 2.0–2.8 bar tubeless.' },
      { group: 'Mounts', name: '3 bottle cages, racks, mudguards', beginner: 'Room for bags and mudguards for long trips.', expert: 'Triple bosses on fork legs, rack + guard eyelets, top-tube bag mount.' },
    ],
    weight: '10.4 kg (size M)',
    workshop: {
      services: [
        { id: 'setup', name: 'Set-up & bike fit', minutes: 45, price: 0 },
        { id: 'tubeless', name: 'Tubeless conversion', minutes: 30, price: 19 },
        { id: 'service', name: '1-month free check-up', minutes: 30, price: 0 },
      ],
      // Next free slots per store, generated relative to today.
      stores: [
        { name: 'Decathlon Paris La Défense', distanceKm: 3.2, slotsInDays: [1, 1, 3, 4] },
        { name: 'Decathlon Wagram', distanceKm: 5.9, slotsInDays: [0, 2, 2, 5] },
        { name: 'Decathlon Rosny 2', distanceKm: 14.6, slotsInDays: [2, 6] },
      ],
      stock: { online: 'In stock — ships in 48 h', store: 'Click & collect in 2 h in 2 stores' },
    },
    terrains: [
      { id: 'gravel', label: 'Forest gravel', pressure: '2.2 bar', text: 'The 45 mm tyres float over loose stones; the slacker head angle keeps steering calm.', tone: '#9a8565' },
      { id: 'road', label: 'Road commute', pressure: '3.0 bar', text: 'Inflate higher and it rolls like an endurance road bike — mudguards fit for winter.', tone: '#6b7686' },
      { id: 'mud', label: 'Wet & muddy', pressure: '1.9 bar', text: 'Wide clearance (up to 50 mm) and 1× drivetrain: less mud trapped, no front derailleur to clog.', tone: '#5b4a3a' },
      { id: 'bikepacking', label: 'Bikepacking', pressure: '2.6 bar', text: '3 bottle cages and fork mounts: carry 3 days of gear without a backpack.', tone: '#4b5d3a' },
    ],
    accessories: ['trail-pack-32', 'aeroshell-jacket', 'run-socks-ankle'],
    repair: { score: 8.7, text: 'Standard parts, threaded bottom bracket, replaceable derailleur hanger. Exploded views and spare parts for 10 years.' },
    secondLifeId: 'secondlife-road',
  },
]

// Accessory pitch: why each item goes with a given product.
export const accessoryReasons = {
  'aerorun-pro': 'Socks are designed around this shoe’s heel shape',
  'aerosplit-shorts': 'Same breathable fabric family',
  'coretech-tee': 'Completes the running kit',
  'trail-pack-32': 'Fits the frame-bag-free bikepacking set-up',
  'aeroshell-jacket': 'Packs into a jersey pocket for windy gravel descents',
  'run-socks-ankle': 'Cool feet on long rides',
}

// Customer reviews. `level` and `use` let the engine rank them for the visitor.
export const productReviews = {
  'run-socks-ankle': [
    { id: 1, author: 'Inès', rating: 5, level: 'beginner', use: 'running', date: '2026-11-02', helpful: 41, text: 'Started running this year and no more blisters. Comfortable and they don’t slide down in the shoe.' },
    { id: 2, author: 'Marc', rating: 4, level: 'expert', use: 'running', date: '2026-10-14', helpful: 28, text: 'Good for tempo runs up to half marathon. A bit thin for an ultra, but the heel tab is well placed and dries quickly.' },
    { id: 3, author: 'Leïla', rating: 5, level: 'beginner', use: 'training', date: '2026-09-27', helpful: 19, text: 'I use them at the gym too. After 6 months of washing still no holes, great value with the pack of 5.' },
    { id: 4, author: 'Tom', rating: 3, level: 'expert', use: 'trail', date: '2026-08-18', helpful: 12, text: 'Too thin for trail: small stones get in and the toe wore out after 400 km. Fine on road though.' },
    { id: 5, author: 'Sophie', rating: 5, level: 'beginner', use: 'walking', date: '2026-11-20', helpful: 7, text: 'Soft and the size is right. I bought the white and the black packs.' },
    { id: 6, author: 'Yanis', rating: 2, level: 'beginner', use: 'running', date: '2026-07-03', helpful: 15, text: 'Size 43-46 a bit tight for me at 46, the sock slipped under the heel. Take the size above if you are at the top of the range.' },
  ],
  'gravel-gr520': [
    { id: 1, author: 'Julien', rating: 5, level: 'expert', use: 'bikepacking', date: '2026-10-30', helpful: 54, text: 'Did 3 days in the Vercors fully loaded. Geometry is stable downhill, Apex 1× gearing is enough with 40×42. Swapped the tyres to tubeless at the workshop for free puncture peace.' },
    { id: 2, author: 'Clara', rating: 5, level: 'beginner', use: 'commute', date: '2026-11-11', helpful: 33, text: 'My first “real” bike. The workshop adjusted the saddle to my height, I commute 12 km a day and ride forest tracks on weekends. Very comfortable.' },
    { id: 3, author: 'Nico', rating: 4, level: 'expert', use: 'gravel', date: '2026-09-09', helpful: 26, text: 'Reach is short so I put a 10 mm longer stem. Frame stiffness is good for aluminium; carbon fork takes the buzz. 10.4 kg is fair at this price.' },
    { id: 4, author: 'Amel', rating: 3, level: 'beginner', use: 'road', date: '2026-08-22', helpful: 14, text: 'Heavier than my friend’s road bike on asphalt, so I’m a bit slower. But I can go anywhere and the brakes are excellent.' },
    { id: 5, author: 'Paul', rating: 5, level: 'expert', use: 'mud', date: '2026-11-25', helpful: 21, text: 'Raced a muddy winter gravel event: lots of clearance, no front derailleur to clog. Bearings still smooth after cleaning.' },
    { id: 6, author: 'Hugo', rating: 2, level: 'beginner', use: 'gravel', date: '2026-06-15', helpful: 9, text: 'Had to wait 10 days for the set-up appointment in my store. Bike itself is fine once adjusted.' },
  ],
}

// ---------------------------------------------------------------------------
// Smart engine (runs in the browser, no data leaves the device).

const TOPICS = {
  comfort: ['comfortable', 'comfort', 'soft', 'buzz', 'blister', 'rubbing'],
  durability: ['wash', 'holes', 'wore', 'washing', 'bearings', 'stiffness', 'still'],
  sizing: ['size', 'tight', 'reach', 'stem', 'height', 'saddle', 'slipped'],
  performance: ['tempo', 'slower', 'gearing', 'heavier', 'kg', 'race', 'raced', 'stable'],
  service: ['workshop', 'appointment', 'adjusted', 'set-up', 'wait'],
  value: ['value', 'price', 'pack', 'fair'],
}
const POSITIVE = ['no more', 'great', 'good', 'excellent', 'comfortable', 'stable', 'enough', 'peace', 'smooth', 'fair', 'right', 'soft', 'anywhere']
const NEGATIVE = ['too', 'wore', 'tight', 'slipped', 'slower', 'heavier', 'wait', 'thin', 'small stones', 'had to']

export function analyseReview(review) {
  const text = review.text.toLowerCase()
  const topics = Object.keys(TOPICS).filter((topic) => TOPICS[topic].some((word) => text.includes(word)))
  const pos = POSITIVE.filter((w) => text.includes(w)).length
  const neg = NEGATIVE.filter((w) => text.includes(w)).length
  const sentiment = Math.max(-1, Math.min(1, (pos - neg) / 3 + (review.rating - 3) / 2))
  return { ...review, topics, sentiment }
}

// Rank reviews for this visitor: same level and same use first, then
// helpfulness and freshness. Returns the reasons so the UI can explain itself.
export function rankReviews(reviews, { level, use, topic }) {
  const now = new Date('2026-12-04').getTime()
  return reviews
    .map(analyseReview)
    .filter((r) => !topic || r.topics.includes(topic))
    .map((r) => {
      const reasons = []
      let score = Math.log2(1 + r.helpful)
      if (r.level === level) {
        score += 3
        reasons.push(level === 'expert' ? 'Expert like you' : 'Beginner like you')
      }
      if (use && r.use === use) {
        score += 2.5
        reasons.push(`Same use: ${use}`)
      }
      const ageDays = (now - new Date(r.date).getTime()) / 86400000
      score += Math.max(0, 2 - ageDays / 90)
      if (ageDays < 45) reasons.push('Recent')
      return { ...r, score, reasons }
    })
    .sort((a, b) => b.score - a.score)
}

export function summariseReviews(reviews) {
  const analysed = reviews.map(analyseReview)
  const tally = {}
  analysed.forEach((r) =>
    r.topics.forEach((t) => {
      tally[t] = tally[t] || { pos: 0, neg: 0 }
      if (r.sentiment >= 0) tally[t].pos += 1
      else tally[t].neg += 1
    }),
  )
  const pros = Object.entries(tally).filter(([, v]) => v.pos > v.neg).sort((a, b) => b[1].pos - a[1].pos).map(([t]) => t)
  // A topic is a watch-out as soon as a real share of reviews complain about it.
  const cons = Object.entries(tally).filter(([, v]) => v.neg > 0 && v.neg * 2 >= v.pos).sort((a, b) => b[1].neg - a[1].neg).map(([t]) => t)
  const average = analysed.reduce((s, r) => s + r.rating, 0) / (analysed.length || 1)
  return { pros, cons, average, topics: Object.keys(tally) }
}

// Smart size guide: picks the sock size from the shoe size, or the frame size
// from height and inseam (standover must leave ~3 cm of clearance).
export function recommendSize(product, twin, extra = {}) {
  if (product.type === 'Socks') {
    const shoe = Number(extra.shoeSize) || 42
    const ranges = [[35, 38], [39, 42], [43, 46], [47, 50]]
    const index = Math.max(0, ranges.findIndex(([a, b]) => shoe >= a && shoe <= b))
    const top = ranges[index][1]
    return {
      size: product.sizes[index],
      note: shoe === top
        ? `You are at the top of the ${product.sizes[index]} range: if you like a looser fit, take ${product.sizes[index + 1] || product.sizes[index]}.`
        : `Shoe size ${shoe} sits comfortably in ${product.sizes[index]}.`,
      confidence: shoe === top ? 78 : 95,
    }
  }
  if (product.geometry) {
    const { columns, riderHeight, rows } = product.geometry
    const height = twin.height || 178
    let index = riderHeight.findIndex(([a, b]) => height >= a && height < b)
    if (index < 0) index = height < riderHeight[0][0] ? 0 : columns.length - 1
    const standover = rows.find((r) => r.key === 'standover')
    const clearance = (twin.inseam || 82) * 10 - standover.values[index]
    let note = `${height} cm fits ${columns[index]} (${riderHeight[index][0]}–${riderHeight[index][1]} cm).`
    if (clearance < 30 && index > 0) {
      index -= 1
      note = `Your inseam (${twin.inseam} cm) leaves too little standover room on the larger frame: ${columns[index]} is safer.`
    } else {
      note += ` Standover clearance: ${Math.round(clearance / 10)} cm.`
    }
    return { size: columns[index], index, note, confidence: clearance < 50 ? 82 : 93 }
  }
  return { size: product.sizes?.[1], note: '', confidence: 80 }
}
