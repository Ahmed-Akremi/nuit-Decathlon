import { garmentProductRecords } from './garments'
import { detailedProducts } from './productDetails'

export const categories = [
  {
    id: 'running',
    name: 'Running',
    tagline: 'Find your rhythm',
    count: 148,
    image: '/images/run.jpg',
    className: 'category-running',
  },
  {
    id: 'cycling',
    name: 'Cycling',
    tagline: 'Go further, faster',
    count: 96,
    image: '/images/cycling.jpg',
    className: 'category-cycling',
  },
  {
    id: 'training',
    name: 'Training',
    tagline: 'Built for the work',
    count: 212,
    image: '/images/training.jpg',
    className: 'category-training',
  },
  {
    id: 'outdoor',
    name: 'Outdoor',
    tagline: 'Beyond the ordinary',
    count: 174,
    image: '/images/outdoor.jpg',
    className: 'category-outdoor',
  },
]

const baseProducts = [
  {
    id: 'aerorun-pro',
    name: 'AeroRun Pro 2',
    subtitle: 'Responsive road running shoe',
    category: 'running',
    type: 'Footwear',
    price: 129.99,
    compareAt: 159.99,
    rating: 4.9,
    reviews: 1284,
    image: '/images/shoe1.jpg',
    badge: 'Best seller',
    colors: ['#E43D30', '#101828', '#F5F7FA'],
    colorName: 'Signal Red',
    sizes: ['7', '8', '8.5', '9', '9.5', '10', '10.5', '11', '12'],
    description:
      'A featherlight daily trainer with a responsive foam core and a breathable engineered mesh upper. Tuned for tempo runs and long-distance comfort.',
    features: ['Ultralight foam core', 'Breathable knit upper', '8 mm drop', 'Recycled mesh'],
    fit: 'True to size',
    sustainability: '42% recycled materials',
    match: 98,
  },
  {
    id: 'cloudstride-elite',
    name: 'CloudStride Elite',
    subtitle: 'Max-cushion race day shoe',
    category: 'running',
    type: 'Footwear',
    price: 149.99,
    rating: 4.8,
    reviews: 846,
    image: '/images/shoe2.jpg',
    badge: 'New',
    colors: ['#F5F7FA', '#3643BA', '#D7E8F7'],
    colorName: 'Cloud White',
    sizes: ['7', '8', '8.5', '9', '9.5', '10', '10.5', '11', '12'],
    description:
      'Our most cushioned stride yet. A carbon-infused plate and high-energy foam return every ounce of effort on race day.',
    features: ['Carbon-infused plate', 'Max energy return', 'Seamless race upper', '6 mm drop'],
    fit: 'Runs slightly small',
    sustainability: '28% recycled materials',
    match: 96,
  },
  {
    id: 'velocity-knit',
    name: 'Velocity Knit Trainer',
    subtitle: 'Everyday versatile training shoe',
    category: 'training',
    type: 'Footwear',
    price: 89.99,
    rating: 4.7,
    reviews: 621,
    image: '/images/shoe3.jpg',
    badge: 'Twin pick',
    colors: ['#F5F7FA', '#101828', '#3643BA'],
    colorName: 'Arctic White',
    sizes: ['6', '7', '8', '9', '10', '11', '12'],
    description:
      'A stable, flexible trainer for lifting, HIIT and everything between. The knit upper moves with you while the flat outsole keeps you grounded.',
    features: ['Multi-directional grip', 'Stable heel cradle', 'Flexible knit upper', 'Machine washable'],
    fit: 'True to size',
    sustainability: '35% recycled materials',
    match: 94,
  },
  {
    id: 'trailpulse-gtx',
    name: 'TrailPulse GTX',
    subtitle: 'All-weather trail running shoe',
    category: 'outdoor',
    type: 'Footwear',
    price: 139.99,
    compareAt: 169.99,
    rating: 4.8,
    reviews: 412,
    image: '/images/shoe4.jpg',
    badge: 'Weatherproof',
    colors: ['#101828', '#DD7B32', '#D7E8F7'],
    colorName: 'Deep Forest',
    sizes: ['7', '8', '9', '10', '11', '12'],
    description:
      'Built for wet roots, loose rock and long days out. A waterproof membrane and aggressive lug pattern keep you moving when the weather turns.',
    features: ['Waterproof membrane', '5 mm trail lugs', 'Rock plate protection', 'Quick-lace system'],
    fit: 'Roomy toe box',
    sustainability: '31% recycled materials',
    match: 91,
  },
  {
    id: 'aeroshell-jacket',
    name: 'AeroShell Cycling Jacket',
    subtitle: 'Windproof packable shell',
    category: 'cycling',
    type: 'Apparel',
    price: 119.99,
    rating: 4.8,
    reviews: 328,
    image: '/images/jacket1.jpg',
    badge: 'Staff pick',
    colors: ['#101828', '#3643BA', '#FA5A3D'],
    colorName: 'Midnight',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    description:
      'A featherweight shell that disappears into a jersey pocket and appears when the weather changes. Windproof, water-resistant and cut for the ride.',
    features: ['Windproof front panel', 'Packs into pocket', 'Reflective details', 'Ventilated back'],
    fit: 'Race fit',
    sustainability: 'Bluesign approved fabric',
    match: 95,
  },
  {
    id: 'coretech-tee',
    name: 'CoreTech Training Tee',
    subtitle: 'Breathable performance tee',
    category: 'training',
    type: 'Apparel',
    price: 34.99,
    rating: 4.6,
    reviews: 1102,
    image: '/images/tshirt1.jpg',
    badge: 'Everyday essential',
    colors: ['#F5F7FA', '#101828', '#3643BA'],
    colorName: 'Optic White',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    description:
      'The training tee you will reach for every day. Quick-drying, odour-resistant and cut with room to move through every rep.',
    features: ['Quick-dry knit', 'Anti-odour finish', 'Articulated sleeves', '100% recyclable'],
    fit: 'Regular fit',
    sustainability: '100% recycled polyester',
    match: 92,
  },
  {
    id: 'aerosplit-shorts',
    name: 'AeroSplit 5" Shorts',
    subtitle: 'Lightweight running shorts',
    category: 'running',
    type: 'Apparel',
    price: 44.99,
    rating: 4.7,
    reviews: 714,
    image: '/images/leggings1.jpg',
    badge: 'Twin pick',
    colors: ['#101828', '#3643BA', '#D7E8F7'],
    colorName: 'Midnight',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    description:
      'A featherlight split short with a supportive inner brief and secure phone pocket. Built for fast cadence and warm days.',
    features: ['4-way stretch shell', 'Zip phone pocket', 'Reflective trim', 'Recycled ripstop'],
    fit: 'Regular fit',
    sustainability: '86% recycled materials',
    match: 95,
  },
  {
    id: 'flexform-tights',
    name: 'FlexForm 7/8 Tights',
    subtitle: 'High-support training tights',
    category: 'training',
    type: 'Apparel',
    price: 59.99,
    rating: 4.9,
    reviews: 2084,
    image: '/images/leggings1.jpg',
    badge: 'Top rated',
    colors: ['#101828', '#4A2334', '#3643BA'],
    colorName: 'Midnight',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    description:
      'Sculpting support without the squeeze. A wide waistband stays put through every movement while the four-way stretch moves with you.',
    features: ['Squat-proof knit', 'Hidden pocket', '4-way stretch', 'Seamless construction'],
    fit: 'Compressive fit',
    sustainability: '78% recycled nylon',
    match: 97,
  },
  {
    id: 'aeroroad-900',
    name: 'AeroRoad 900 CF',
    subtitle: 'Carbon endurance road bike',
    category: 'cycling',
    type: 'Bikes',
    price: 1899,
    rating: 4.9,
    reviews: 168,
    image: '/images/bike1.jpg',
    badge: 'Bike Fit ready',
    colors: ['#3643BA', '#101828', '#D7E8F7'],
    colorName: 'Racing Blue',
    sizes: ['S', 'M', 'L', 'XL'],
    description:
      'A full-carbon endurance frame that balances race-day speed with all-day comfort. Integrated cable routing and clearance for 32 mm tyres.',
    features: ['Full carbon frame', 'Hydraulic disc brakes', '32 mm tyre clearance', 'Integrated cockpit'],
    fit: 'Endurance geometry',
    sustainability: 'Recyclable alloy components',
    match: 99,
  },
  {
    id: 'trail-pack-32',
    name: 'TrailPack 32L',
    subtitle: 'Technical day hiking pack',
    category: 'outdoor',
    type: 'Accessories',
    price: 79.99,
    compareAt: 99.99,
    rating: 4.7,
    reviews: 533,
    image: '/images/bag1.jpg',
    badge: 'New',
    colors: ['#101828', '#556B4E', '#3643BA'],
    colorName: 'Graphite',
    sizes: ['One size'],
    description:
      'A streamlined 32-litre pack with a close-fitting back panel and just enough organisation for long days on the trail.',
    features: ['32 litre capacity', 'Ventilated back panel', 'Hydration compatible', 'Recycled ripstop'],
    fit: 'Adjustable torso',
    sustainability: '64% recycled materials',
    match: 89,
  },
  {
    id: 'adjustabell-20',
    name: 'AdjustaBell 20 kg',
    subtitle: 'Space-saving adjustable dumbbell',
    category: 'training',
    type: 'Equipment',
    price: 99.99,
    rating: 4.6,
    reviews: 974,
    image: '/images/dumbbell1.jpg',
    colors: ['#101828', '#B8BEC8'],
    colorName: 'Graphite',
    sizes: ['One size'],
    description:
      'One dumbbell, five weight settings. A compact strength solution for small spaces and big ambitions.',
    features: ['2–20 kg settings', 'Quick-lock mechanism', 'Compact footprint', 'Knurled grip'],
    fit: 'One size',
    sustainability: 'PVC-free construction',
    match: 88,
  },
  {
    id: 'aerorun-lite',
    name: 'AeroRun Lite',
    subtitle: 'Everyday neutral running shoe',
    category: 'running',
    type: 'Footwear',
    price: 99.99,
    rating: 4.7,
    reviews: 1962,
    image: '/images/hero-athlete2.jpg',
    badge: 'Second Life',
    colors: ['#F5F7FA', '#3643BA'],
    colorName: 'White / Blue',
    sizes: ['8', '9', '10', '11'],
    description:
      'A certified Second Life pair, inspected and renewed by our workshop. Everyday cushioning with a lighter footprint.',
    features: ['Certified renewed', 'Inspected by experts', '2-year guarantee', 'Lower carbon footprint'],
    fit: 'True to size',
    sustainability: 'Second Life certified',
    match: 90,
    secondLife: true,
    condition: 'Excellent condition',
  },
  {
    id: 'secondlife-road',
    name: 'AeroRoad 900 — Renewed',
    subtitle: 'Certified pre-owned road bike',
    category: 'cycling',
    type: 'Bikes',
    price: 1299,
    compareAt: 1899,
    rating: 4.8,
    reviews: 74,
    image: '/images/bike1.jpg',
    badge: 'Second Life',
    colors: ['#3643BA'],
    colorName: 'Racing Blue',
    sizes: ['M', 'L'],
    description:
      'A fully serviced AeroRoad 900, restored by our certified mechanics. Minor cosmetic marks, major performance.',
    features: ['Certified 42-point check', 'New chain & tyres', '2-year guarantee', 'Saved 28 kg CO₂'],
    fit: 'Endurance geometry',
    sustainability: 'Second Life certified',
    match: 95,
    secondLife: true,
    condition: 'Very good condition',
  },
]

export const products = [...detailedProducts, ...baseProducts, ...garmentProductRecords]

export const sports = [
  { id: 'running', label: 'Running', icon: 'Footprints' },
  { id: 'cycling', label: 'Cycling', icon: 'Bike' },
  { id: 'training', label: 'Training', icon: 'Dumbbell' },
  { id: 'outdoor', label: 'Outdoor', icon: 'Mountain' },
  { id: 'recovery', label: 'Recovery', icon: 'HeartPulse' },
  { id: 'swimming', label: 'Swimming', icon: 'Waves' },
]

export const goals = [
  'Stay active',
  'Run my first 10K',
  'Train for a half marathon',
  'Ride further',
  'Build strength',
  'Get outdoors more',
]

export const fitPreferences = ['Slim', 'Regular', 'Relaxed']

export const stylistPrompts = [
  'Build me a kit for a rainy 10K',
  'I need a versatile gym outfit',
  'What should I wear for my first bike commute?',
  'Find me high-support training tights',
]

export const twinMetrics = [
  { key: 'height', label: 'Height', min: 145, max: 205, unit: 'cm', step: 1 },
  { key: 'weight', label: 'Weight', min: 40, max: 130, unit: 'kg', step: 1 },
  { key: 'chest', label: 'Chest', min: 70, max: 130, unit: 'cm', step: 1 },
  { key: 'waist', label: 'Waist', min: 55, max: 120, unit: 'cm', step: 1 },
  { key: 'hips', label: 'Hips', min: 70, max: 135, unit: 'cm', step: 1 },
  { key: 'inseam', label: 'Inseam', min: 60, max: 100, unit: 'cm', step: 1 },
]

export function getRecommendedSize(twin, type = 'top') {
  if (type === 'bottom') {
    if (twin.waist < 74) return 'XS'
    if (twin.waist < 80) return 'S'
    if (twin.waist < 88) return 'M'
    if (twin.waist < 98) return 'L'
    return 'XL'
  }
  if (twin.chest < 88) return 'XS'
  if (twin.chest < 96) return 'S'
  if (twin.chest < 104) return 'M'
  if (twin.chest < 112) return 'L'
  return 'XL'
}

export function getBikeFit({ height, inseam, flexibility, discipline }) {
  const frame = Math.round(inseam * 0.665)
  const saddle = Math.round(inseam * 0.883 * 10) / 10
  const reach = Math.round(365 + (height - 170) * 1.35 + (discipline === 'Race' ? 12 : 0))
  const standover = Math.round((frame - 5) * 10) / 10
  const flexBonus = flexibility === 'High' ? 4 : flexibility === 'Low' ? -5 : 0
  const score = Math.max(82, Math.min(99, 92 + flexBonus + (height > 165 && height < 190 ? 3 : 0)))
  let size = 'M'
  if (frame < 50) size = 'XS'
  else if (frame < 53) size = 'S'
  else if (frame < 56) size = 'M'
  else if (frame < 59) size = 'L'
  else size = 'XL'
  return { frame, saddle, reach, standover, score, size }
}

export const initialTwin = {
  height: 178,
  weight: 72,
  chest: 96,
  waist: 81,
  hips: 94,
  inseam: 82,
  shoulder: 44,
  sport: 'Running',
  goal: 'Train for a half marathon',
  fit: 'Regular',
  flexibility: 'Medium',
  topStyle: 'tee',
  topColor: '#101828',
  bottomStyle: 'shorts',
  bottomColor: '#3643BA',
  shoeColor: '#F5F7FA',
  scanned: true,
}

export const initialLook = {
  garmentId: 'coretech-tee',
  garmentName: 'CoreTech Training Tee',
  garmentCategory: 'tees',
  garmentType: 'Training T-shirt',
  preferredFit: 'Regular',
  topStyle: 'tee',
  topColor: '#101828',
  bottomStyle: 'shorts',
  bottomColor: '#3643BA',
  shoeProduct: 'aerorun-pro',
  shoeColor: '#F5F7FA',
  size: 'M',
}

export const initialBikeFit = {
  height: 178,
  inseam: 82,
  flexibility: 'Medium',
  discipline: 'Endurance',
}
