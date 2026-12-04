// Procedural, detailed human twin (male + female), built only with Three.js.
//
// Visual references (not downloaded, used only as inspiration):
//  - male: an A-pose reference body scan (athletic build, arms out),
//  - female: a woman in a black halter dress.
//
// Units: the male figure is ~3.08 units tall (≈ 178 cm, 1 unit ≈ 58 cm), feet on y = 0.
// Body surfaces come from shape functions (cross-sections along the height), and every
// garment is generated from the same functions plus a small offset, so clothes follow
// the body exactly instead of clipping through it.

import * as THREE from 'three'
import { ParametricGeometry } from 'three/examples/jsm/geometries/ParametricGeometry.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// ---------------------------------------------------------------------------
// Shape helpers
// ---------------------------------------------------------------------------

// Smooth (Catmull-Rom) interpolation through keyframes [[key, a, b, c...], ...].
function makeTrack(keys) {
  const n = keys.length
  return (k) => {
    if (k <= keys[0][0]) return keys[0].slice(1)
    if (k >= keys[n - 1][0]) return keys[n - 1].slice(1)
    let i = 0
    while (k > keys[i + 1][0]) i += 1
    const k0 = keys[Math.max(i - 1, 0)]
    const k1 = keys[i]
    const k2 = keys[i + 1]
    const k3 = keys[Math.min(i + 2, n - 1)]
    const t = (k - k1[0]) / (k2[0] - k1[0])
    const t2 = t * t
    const t3 = t2 * t
    return k1.slice(1).map((_, j) => {
      const p0 = k0[j + 1]
      const p1 = k1[j + 1]
      const p2 = k2[j + 1]
      const p3 = k3[j + 1]
      return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    })
  }
}

// Torso-like surface: elliptical sections with different front/back depth plus
// anatomical bumps (pecs, bust, glutes). `garment` bridges the gap between paired
// bumps, like fabric stretched across the chest.
function torsoSurface(spec, { offset = 0, yBottom, yTop, garment = false, shape, bumpsAbove = -Infinity }) {
  const topAt = typeof yTop === 'function' ? yTop : () => yTop
  return new ParametricGeometry((u, v, target) => {
    const angle = u * Math.PI * 2
    const s = Math.sin(angle)
    const c = Math.cos(angle)
    const y = yBottom + (topAt(angle) - yBottom) * v
    let [rx, zf, zb] = spec.torso(y)
    if (shape) [rx, zf, zb] = shape(y, rx, zf, zb)
    const x = (rx + offset) * c
    let z = s >= 0 ? (zf + offset) * s : (zb + offset) * s
    spec.bumps.forEach((b) => {
      if (Math.sign(s) !== b.side || y < bumpsAbove) return
      const ax = Math.abs(x)
      const dx = garment && ax < b.x ? 0 : ax - b.x
      const dy = y - b.y
      const sy = garment ? b.sy * 1.25 : b.sy
      z += b.side * b.amp * Math.exp(-(dx * dx) / (b.sx * b.sx) - (dy * dy) / (sy * sy)) * Math.abs(s)
    })
    target.set(x, y, z)
  }, 72, 64)
}

// Limb hanging down from its joint: radius profile [[t (0..1), r], ...] along `length`.
function limbGeometry(length, profile, { offset = 0, from = 0, to = 1, segments = 32 } = {}) {
  const track = makeTrack(profile)
  const steps = 24
  const points = []
  for (let i = 0; i <= steps; i += 1) {
    const t = from + ((to - from) * i) / steps
    const r = track(Math.min(1, Math.max(0, t)))[0] + offset
    points.push(new THREE.Vector2(r, -t * length))
  }
  // Lathe expects ascending y for outward normals.
  return new THREE.LatheGeometry(points.reverse(), segments)
}

function mesh(geometry, material, parent, { position, rotation, scale } = {}) {
  const m = new THREE.Mesh(geometry, material)
  if (position) m.position.set(...position)
  if (rotation) m.rotation.set(...rotation)
  if (scale) m.scale.set(...scale)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}

const sphere = (r, w = 24, h = 18) => new THREE.SphereGeometry(r, w, h)

// Elliptical ring (collar, hem) following a torso section at height y.
function sectionRing(spec, y, offset, thickness, material, parent) {
  const [rx, zf, zb] = spec.torso(y)
  const r = rx + offset
  const ring = mesh(new THREE.TorusGeometry(r, thickness, 8, 64), material, parent, {
    position: [0, y, (zf - zb) / 2],
    rotation: [Math.PI / 2, 0, 0],
  })
  ring.scale.y = ((zf + zb) / 2 + offset) / r
  return ring
}

// Front-centre depth of a garment (bumps bridged like fabric).
function frontCenterZ(spec, y, offset) {
  let z = spec.torso(y)[1] + offset
  spec.bumps.forEach((b) => {
    if (b.side !== 1) return
    const dy = y - b.y
    z += b.amp * Math.exp(-(dy * dy) / (b.sy * 1.25) ** 2)
  })
  return z
}

// ---------------------------------------------------------------------------
// Body specifications
// ---------------------------------------------------------------------------

const BODY_SPECS = {
  male: {
    baseScale: 1,
    // y, half-width, front depth, back depth
    torso: makeTrack([
      [1.36, 0.03, 0.03, 0.03],
      [1.39, 0.16, 0.11, 0.13],
      [1.46, 0.3, 0.17, 0.21],
      [1.58, 0.37, 0.195, 0.245],
      [1.72, 0.36, 0.19, 0.205],
      [1.86, 0.33, 0.18, 0.17],
      [1.98, 0.335, 0.19, 0.168],
      [2.1, 0.37, 0.21, 0.178],
      [2.22, 0.405, 0.225, 0.19],
      [2.32, 0.425, 0.215, 0.2],
      [2.41, 0.41, 0.185, 0.19],
      [2.49, 0.33, 0.145, 0.15],
      [2.56, 0.19, 0.11, 0.115],
      [2.62, 0.115, 0.1, 0.1],
    ]),
    bumps: [
      { side: 1, x: 0.15, y: 2.2, amp: 0.028, sx: 0.1, sy: 0.08 }, // pectorals
      { side: -1, x: 0.15, y: 1.57, amp: 0.035, sx: 0.12, sy: 0.11 }, // glutes
      { side: -1, x: 0.16, y: 2.28, amp: 0.018, sx: 0.1, sy: 0.1 }, // shoulder blades
    ],
    hipX: 0.18,
    hipY: 1.5,
    thigh: 0.66,
    shin: 0.7,
    shoulderX: 0.44,
    shoulderY: 2.4,
    upperArm: 0.58,
    forearm: 0.5,
    armSpread: 0.22,
    limbs: {
      thigh: [[0, 0.168], [0.15, 0.174], [0.35, 0.168], [0.6, 0.15], [0.85, 0.124], [1, 0.112]],
      shin: [[0, 0.11], [0.1, 0.114], [0.26, 0.12], [0.45, 0.102], [0.7, 0.076], [0.9, 0.064], [1, 0.062]],
      upperArm: [[0, 0.108], [0.15, 0.104], [0.42, 0.1], [0.72, 0.084], [1, 0.073]],
      forearm: [[0, 0.075], [0.2, 0.08], [0.5, 0.066], [0.85, 0.051], [1, 0.048]],
    },
    neck: [[0, 0.118], [0.5, 0.108], [1, 0.112]],
    head: { skull: [0.88, 1.06, 0.98], jaw: [0.98, 0.82, 0.95], hair: 'short' },
    skin: '#c69a80',
    lips: '#a97367',
    hairColor: '#2a211c',
    shoe: 'trainer',
  },
  female: {
    baseScale: 0.955,
    torso: makeTrack([
      [1.36, 0.03, 0.03, 0.03],
      [1.39, 0.16, 0.11, 0.13],
      [1.46, 0.32, 0.17, 0.22],
      [1.58, 0.385, 0.19, 0.265],
      [1.72, 0.36, 0.18, 0.215],
      [1.86, 0.29, 0.158, 0.15],
      [1.98, 0.295, 0.165, 0.148],
      [2.1, 0.325, 0.19, 0.158],
      [2.22, 0.34, 0.205, 0.165],
      [2.32, 0.35, 0.2, 0.17],
      [2.41, 0.355, 0.165, 0.168],
      [2.49, 0.285, 0.13, 0.135],
      [2.56, 0.17, 0.1, 0.105],
      [2.62, 0.1, 0.09, 0.09],
    ]),
    bumps: [
      { side: 1, x: 0.14, y: 2.18, amp: 0.075, sx: 0.085, sy: 0.075 }, // bust
      { side: -1, x: 0.155, y: 1.58, amp: 0.045, sx: 0.12, sy: 0.12 }, // glutes
    ],
    hipX: 0.175,
    hipY: 1.5,
    thigh: 0.66,
    shin: 0.7,
    shoulderX: 0.35,
    shoulderY: 2.39,
    upperArm: 0.56,
    forearm: 0.48,
    armSpread: 0.2,
    limbs: {
      thigh: [[0, 0.172], [0.15, 0.175], [0.35, 0.16], [0.6, 0.138], [0.85, 0.114], [1, 0.104]],
      shin: [[0, 0.1], [0.1, 0.104], [0.26, 0.108], [0.45, 0.092], [0.7, 0.068], [0.9, 0.056], [1, 0.054]],
      upperArm: [[0, 0.09], [0.15, 0.088], [0.42, 0.08], [0.72, 0.07], [1, 0.062]],
      forearm: [[0, 0.064], [0.2, 0.066], [0.5, 0.056], [0.85, 0.044], [1, 0.042]],
    },
    neck: [[0, 0.1], [0.5, 0.09], [1, 0.094]],
    head: { skull: [0.84, 1.04, 0.95], jaw: [0.86, 0.78, 0.9], hair: 'long' },
    skin: '#d9ab92',
    lips: '#bb6a6c',
    hairColor: '#3b2419',
    shoe: 'flat',
  },
}

export const DEFAULT_OUTFIT = { male: 'tee', female: 'dress' }

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------

function buildHead(spec, parent, mats) {
  const head = new THREE.Group()
  head.position.y = 2.86
  parent.add(head)

  mesh(sphere(0.2, 48, 32), mats.skin, head, { scale: spec.head.skull })
  mesh(sphere(0.15, 40, 24), mats.skin, head, { position: [0, -0.1, 0.035], scale: spec.head.jaw })
  // Soft cheekbones, sunk into the face.
  ;[-1, 1].forEach((side) => {
    mesh(sphere(0.05), mats.skin, head, { position: [side * 0.092, -0.045, 0.118], scale: [1, 0.62, 0.55] })
  })

  // Nose: bridge + tip + wings.
  mesh(new THREE.CapsuleGeometry(0.021, 0.07, 6, 12), mats.skin, head, { position: [0, -0.02, 0.19], rotation: [-0.38, 0, 0] })
  mesh(sphere(0.028), mats.skin, head, { position: [0, -0.065, 0.208] })
  ;[-1, 1].forEach((side) => mesh(sphere(0.017), mats.skin, head, { position: [side * 0.024, -0.072, 0.195] }))

  // Eyes, lids and brows.
  ;[-1, 1].forEach((side) => {
    const x = side * 0.07
    mesh(sphere(0.029, 20, 14), mats.eyeWhite, head, { position: [x, 0.012, 0.158] })
    mesh(sphere(0.016, 16, 12), mats.iris, head, { position: [x, 0.012, 0.183] })
    mesh(sphere(0.007, 8, 6), mats.pupil, head, { position: [x, 0.012, 0.198] })
    // Upper lid: half shell over the eyeball.
    mesh(new THREE.SphereGeometry(0.032, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), mats.skin, head, {
      position: [x, 0.014, 0.158],
      rotation: [0.5, 0, 0],
    })
    mesh(new THREE.CapsuleGeometry(0.008, 0.06, 4, 8), mats.brow, head, {
      position: [x, 0.062, 0.18],
      rotation: [0, 0, Math.PI / 2 + side * 0.12],
    })
  })

  // Lips.
  mesh(new THREE.CapsuleGeometry(0.0085, 0.042, 4, 12), mats.lips, head, { position: [0, -0.117, 0.17], rotation: [0, 0, Math.PI / 2], scale: [1, 1, 0.6] })
  mesh(new THREE.CapsuleGeometry(0.0105, 0.036, 4, 12), mats.lips, head, { position: [0, -0.134, 0.165], rotation: [0, 0, Math.PI / 2], scale: [1, 1, 0.6] })

  // Ears.
  ;[-1, 1].forEach((side) => {
    mesh(sphere(0.05), mats.skinShade, head, { position: [side * 0.172, -0.015, -0.005], scale: [0.4, 1, 0.68] })
  })

  // Hair.
  if (spec.head.hair === 'short') {
    mesh(new THREE.SphereGeometry(0.206, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.46), mats.hair, head, {
      position: [0, 0.012, -0.014],
      rotation: [-0.34, 0, 0],
      scale: [0.92, 1.08, 1.0],
    })
  } else {
    mesh(new THREE.SphereGeometry(0.206, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.hair, head, {
      position: [0, 0.014, -0.01],
      rotation: [-0.3, 0, 0],
      scale: [0.9, 1.07, 1.0],
    })
    // Shoulder-length hair: an open shell around the back, leaving the face free.
    const hairProfile = [[0.19, 0.12], [0.2, 0.02], [0.198, -0.1], [0.19, -0.2], [0.205, -0.3], [0.225, -0.37]]
      .map(([r, y]) => new THREE.Vector2(r, y))
      .reverse()
    mesh(new THREE.LatheGeometry(hairProfile, 40, Math.PI * 0.3, Math.PI * 1.4), mats.hair, head, {
      position: [0, 0, -0.012],
      scale: [0.98, 1, 1.02],
    })
  }

  return head
}

function buildHand(spec, parent, mats, side) {
  const hand = new THREE.Group()
  parent.add(hand)
  const k = spec === BODY_SPECS.female ? 0.88 : 1
  // Palm faces the thigh (normal along x), fingers fan along z.
  mesh(sphere(1, 20, 14), mats.skin, hand, { position: [0, -0.075 * k, 0], scale: [0.03 * k, 0.08 * k, 0.062 * k] })
  const fingerLengths = [0.12, 0.135, 0.13, 0.105]
  fingerLengths.forEach((len, i) => {
    const z = (-0.042 + i * 0.028) * k
    const finger = new THREE.Group()
    finger.position.set(0, -0.15 * k, z)
    finger.rotation.set(0, 0, -side * (0.1 + i * 0.03))
    hand.add(finger)
    mesh(new THREE.CapsuleGeometry(0.0155 * k, len * k, 4, 10), mats.skin, finger, { position: [0, -(len * k) / 2, 0] })
  })
  const thumb = new THREE.Group()
  thumb.position.set(-side * 0.012, -0.06 * k, 0.05 * k)
  thumb.rotation.set(0.45, 0, -side * 0.25)
  hand.add(thumb)
  mesh(new THREE.CapsuleGeometry(0.018 * k, 0.085 * k, 4, 10), mats.skin, thumb, { position: [0, -0.045 * k, 0] })
  return hand
}

function buildShoe(spec, parent, mats, side) {
  const shoe = new THREE.Group()
  shoe.position.set(side * spec.hipX, 0, 0.05)
  shoe.rotation.y = side * 0.07
  parent.add(shoe)
  if (spec.shoe === 'trainer') {
    mesh(new RoundedBoxGeometry(0.19, 0.06, 0.42, 4, 0.025), mats.sole, shoe, { position: [0, 0.03, 0.045] })
    mesh(new RoundedBoxGeometry(0.17, 0.012, 0.4, 2, 0.006), mats.outsole, shoe, { position: [0, 0.006, 0.045] })
    const upper = mesh(new THREE.CapsuleGeometry(0.078, 0.22, 8, 20), mats.shoe, shoe, {
      position: [0, 0.112, 0.03],
      rotation: [Math.PI / 2, 0, 0],
      scale: [1.08, 1, 0.82],
    })
    upper.rotation.x = Math.PI / 2 - 0.06
    // Collar, heel tab, side stripe and laces.
    mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 24), mats.shoeTrim, shoe, { position: [0, 0.175, -0.07], rotation: [Math.PI / 2 - 0.25, 0, 0] })
    mesh(new THREE.BoxGeometry(0.05, 0.06, 0.025), mats.accent, shoe, { position: [0, 0.155, -0.15] })
    mesh(new THREE.BoxGeometry(0.006, 0.03, 0.2), mats.accent, shoe, { position: [side * 0.087, 0.09, 0.03], rotation: [0.12, 0, 0] })
    for (let i = 0; i < 4; i += 1) {
      mesh(new THREE.BoxGeometry(0.08, 0.008, 0.012), mats.shoeTrim, shoe, { position: [0, 0.175 - i * 0.018, 0.02 + i * 0.045], rotation: [0.35, 0, 0] })
    }
  } else {
    // Ballet flat: thin sole, low upper, visible instep.
    mesh(new RoundedBoxGeometry(0.15, 0.022, 0.36, 3, 0.01), mats.outsole, shoe, { position: [0, 0.011, 0.04] })
    mesh(new THREE.CapsuleGeometry(0.06, 0.2, 8, 20), mats.skin, shoe, {
      position: [0, 0.062, 0.03],
      rotation: [Math.PI / 2 - 0.08, 0, 0],
      scale: [1.05, 1, 0.75],
    })
    mesh(new THREE.SphereGeometry(0.075, 24, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), mats.shoe, shoe, {
      position: [0, 0.075, 0.03],
      scale: [1, 0.85, 2.35],
    })
    mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 16), mats.accent, shoe, { position: [0, 0.075, 0.17], rotation: [-0.3, 0, 0] })
  }
  return shoe
}

export function buildHuman(bodyType = 'male') {
  const spec = BODY_SPECS[bodyType] || BODY_SPECS.male
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)

  const fabric = (color, roughness = 0.62) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.03, side: THREE.DoubleSide })
  const mats = {
    skin: new THREE.MeshPhysicalMaterial({
      color: spec.skin,
      roughness: 0.55,
      metalness: 0,
      sheen: 0.4,
      sheenColor: new THREE.Color('#ffd9c7'),
      clearcoat: 0.08,
      side: THREE.DoubleSide,
    }),
    skinShade: new THREE.MeshStandardMaterial({ color: new THREE.Color(spec.skin).multiplyScalar(0.86), roughness: 0.6 }),
    lips: new THREE.MeshStandardMaterial({ color: spec.lips, roughness: 0.45 }),
    eyeWhite: new THREE.MeshStandardMaterial({ color: '#f3efe9', roughness: 0.25 }),
    iris: new THREE.MeshStandardMaterial({ color: '#4a3424', roughness: 0.3 }),
    pupil: new THREE.MeshBasicMaterial({ color: '#0b0b0b' }),
    brow: new THREE.MeshStandardMaterial({ color: spec.hairColor, roughness: 0.9 }),
    hair: new THREE.MeshStandardMaterial({ color: spec.hairColor, roughness: 0.82, side: THREE.DoubleSide }),
    top: fabric('#101828'),
    bottom: fabric('#3643BA', 0.55),
    dress: new THREE.MeshPhysicalMaterial({ color: '#141418', roughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color('#5b5f7a'), side: THREE.DoubleSide }),
    dressSeam: new THREE.MeshStandardMaterial({ color: '#2a2b36', roughness: 0.5 }),
    trim: new THREE.MeshStandardMaterial({ color: '#5a6b81', roughness: 0.4, metalness: 0.25 }),
    sock: new THREE.MeshStandardMaterial({ color: '#f7f7ff', roughness: 0.85 }),
    shoe: new THREE.MeshPhysicalMaterial({ color: '#F5F7FA', roughness: 0.42, clearcoat: 0.3 }),
    shoeTrim: new THREE.MeshStandardMaterial({ color: '#d6dbe3', roughness: 0.6 }),
    sole: new THREE.MeshStandardMaterial({ color: '#eef1f5', roughness: 0.7 }),
    outsole: new THREE.MeshStandardMaterial({ color: '#2b2f38', roughness: 0.85 }),
    accent: new THREE.MeshStandardMaterial({ color: '#7f8bff', emissive: '#3643ba', emissiveIntensity: 0.5, roughness: 0.32 }),
  }
  if (spec.shoe === 'flat') {
    mats.shoe.color.set('#16161b')
    mats.outsole.color.set('#0e0e12')
  }

  const clothing = { tee: [], jacket: [], dress: [], shorts: [], leggings: [] }
  const tag = (key, m) => {
    clothing[key].push(m)
    return m
  }

  // --- Torso + neck + head ---------------------------------------------------
  mesh(torsoSurface(spec, { yBottom: 1.36, yTop: 2.62 }), mats.skin, body)
  const neck = mesh(limbGeometry(0.24, spec.neck), mats.skin, body, { position: [0, 2.8, -0.01] })
  neck.rotation.x = 0.06
  const head = buildHead(spec, body, mats)

  // --- Garments on the torso ----------------------------------------------------
  tag('tee', mesh(torsoSurface(spec, { offset: 0.032, yBottom: 1.66, yTop: 2.575, garment: true }), mats.top, body))
  tag('tee', sectionRing(spec, 2.572, 0.034, 0.016, mats.top, body))

  tag('jacket', mesh(torsoSurface(spec, { offset: 0.046, yBottom: 1.62, yTop: 2.6, garment: true }), mats.top, body))
  tag('jacket', mesh(limbGeometry(0.15, [[0, 0.15], [1, 0.135]]), mats.top, body, { position: [0, 2.74, -0.005] }))
  const zipCurve = new THREE.CatmullRomCurve3(
    [1.63, 1.8, 1.95, 2.1, 2.2, 2.3, 2.42, 2.52, 2.6].map((y) => new THREE.Vector3(0, y, frontCenterZ(spec, y, 0.05))),
  )
  tag('jacket', mesh(new THREE.TubeGeometry(zipCurve, 40, 0.007, 6), mats.trim, body))
  tag('jacket', sectionRing(spec, 1.628, 0.05, 0.014, mats.trim, body))

  // Bottoms (waist part).
  tag('shorts', mesh(torsoSurface(spec, { offset: 0.022, yBottom: 1.36, yTop: 1.86, garment: true }), mats.bottom, body))
  tag('leggings', mesh(torsoSurface(spec, { offset: 0.014, yBottom: 1.36, yTop: 1.84, garment: true }), mats.bottom, body))

  // Halter dress: fitted bodice that flares into an A-line skirt, open back,
  // and two straps tied behind the neck.
  // Fitted to the natural waist, then an A-line skirt that clears hips and thighs.
  const flareTop = 1.88
  const hemY = 0.98
  const [rx0, zf0, zb0] = spec.torso(flareTop)
  const hemRx = 0.5
  const hemZf = 0.37
  const hemZb = 0.39
  tag('dress', mesh(torsoSurface(spec, {
    offset: 0.02,
    yBottom: hemY,
    yTop: (angle) => 2.1 + 0.2 * Math.max(0, Math.sin(angle)) - 0.02 * Math.max(0, -Math.sin(angle)),
    garment: true,
    bumpsAbove: flareTop,
    shape: (y, rx, zf, zb) => {
      if (y >= flareTop) return [rx, zf, zb]
      const f = ((flareTop - y) / (flareTop - hemY)) ** 0.7
      const ease = f * f * (3 - 2 * f)
      const blend = (a, b) => a + (b - a) * (0.35 * f + 0.65 * ease)
      // Never tighter than the body underneath (hips, glutes).
      return [Math.max(rx + 0.012, blend(rx0, hemRx)), Math.max(zf + 0.012, blend(zf0, hemZf)), Math.max(zb + 0.02, blend(zb0, hemZb))]
    },
  }), mats.dress, body))
  ;[-1, 1].forEach((side) => {
    const frontZ = frontCenterZ(spec, 2.27, 0.03)
    const strap = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.11, 2.27, frontZ),
      new THREE.Vector3(side * 0.095, 2.44, 0.15),
      new THREE.Vector3(side * 0.1, 2.6, 0.04),
      new THREE.Vector3(side * 0.07, 2.69, -0.075),
      new THREE.Vector3(0, 2.7, -0.1),
    ])
    tag('dress', mesh(new THREE.TubeGeometry(strap, 32, 0.017, 8), mats.dress, body))
  })
  tag('dress', mesh(sphere(0.025), mats.dress, body, { position: [0, 2.7, -0.1] }))
  // Waist seam.
  tag('dress', sectionRing(spec, flareTop, 0.024, 0.009, mats.dressSeam, body))

  // --- Arms ---------------------------------------------------------------------
  const arms = []
  ;[-1, 1].forEach((side) => {
    const armRoot = new THREE.Group()
    armRoot.position.set(side * spec.shoulderX, spec.shoulderY, 0)
    armRoot.rotation.z = side * spec.armSpread
    body.add(armRoot)
    const L = spec.limbs

    // Deltoid.
    mesh(sphere(L.upperArm[0][1] * 1.04, 28, 20), mats.skin, armRoot, { position: [-0.012 * side, -0.03, 0], scale: [1.05, 0.95, 0.95] })
    mesh(limbGeometry(spec.upperArm, L.upperArm), mats.skin, armRoot)
    tag('tee', mesh(sphere(L.upperArm[0][1] * 1.04 + 0.026, 28, 20), mats.top, armRoot, { position: [-0.012 * side, -0.03, 0], scale: [1.05, 0.95, 0.95] }))
    tag('tee', mesh(limbGeometry(spec.upperArm, L.upperArm, { offset: 0.028, from: -0.04, to: 0.5 }), mats.top, armRoot))
    tag('jacket', mesh(sphere(L.upperArm[0][1] * 1.04 + 0.038, 28, 20), mats.top, armRoot, { position: [-0.012 * side, -0.03, 0], scale: [1.05, 0.95, 0.95] }))
    tag('jacket', mesh(limbGeometry(spec.upperArm, L.upperArm, { offset: 0.036 }), mats.top, armRoot))

    const elbow = new THREE.Group()
    elbow.position.y = -spec.upperArm
    elbow.rotation.x = -0.12
    armRoot.add(elbow)
    mesh(sphere(L.forearm[0][1] * 1.02, 22, 16), mats.skin, elbow)
    mesh(limbGeometry(spec.forearm, L.forearm), mats.skin, elbow)
    tag('jacket', mesh(sphere(L.forearm[0][1] + 0.036, 22, 16), mats.top, elbow))
    tag('jacket', mesh(limbGeometry(spec.forearm, L.forearm, { offset: 0.03, to: 0.9 }), mats.top, elbow))
    tag('jacket', mesh(limbGeometry(spec.forearm, L.forearm, { offset: 0.034, from: 0.86, to: 0.95 }), mats.trim, elbow))

    const wrist = new THREE.Group()
    wrist.position.y = -spec.forearm
    elbow.add(wrist)
    buildHand(spec, wrist, mats, side)

    arms.push({ root: armRoot, elbow, side, spread: spec.armSpread })
  })

  // --- Legs ---------------------------------------------------------------------
  const legs = []
  ;[-1, 1].forEach((side) => {
    const hip = new THREE.Group()
    hip.position.set(side * spec.hipX, spec.hipY, 0)
    body.add(hip)
    const L = spec.limbs

    mesh(sphere(L.thigh[0][1], 28, 20), mats.skin, hip)
    mesh(limbGeometry(spec.thigh, L.thigh), mats.skin, hip)
    tag('shorts', mesh(limbGeometry(spec.thigh, L.thigh, { offset: 0.038, from: -0.12, to: 0.62 }), mats.bottom, hip))
    tag('leggings', mesh(limbGeometry(spec.thigh, L.thigh, { offset: 0.014, from: -0.1, to: 1 }), mats.bottom, hip))

    const knee = new THREE.Group()
    knee.position.y = -spec.thigh
    hip.add(knee)
    mesh(sphere(L.shin[0][1] * 1.02, 24, 18), mats.skin, knee, { scale: [1, 1, 1.05] })
    // Kneecap.
    mesh(sphere(0.045), mats.skin, knee, { position: [0, 0.0, L.shin[0][1] * 0.82], scale: [1, 1.15, 0.6] })
    const shin = mesh(limbGeometry(spec.shin, L.shin), mats.skin, knee)
    shin.position.z = -0.008
    tag('leggings', mesh(sphere(L.shin[0][1] + 0.016, 24, 18), mats.bottom, knee))
    tag('leggings', mesh(limbGeometry(spec.shin, L.shin, { offset: 0.013, to: 0.9 }), mats.bottom, knee, { position: [0, 0, -0.008] }))
    if (spec.shoe === 'trainer') {
      mesh(limbGeometry(spec.shin, L.shin, { offset: 0.01, from: 0.78, to: 1.0 }), mats.sock, knee, { position: [0, 0, -0.008] })
    }

    const shoe = buildShoe(spec, body, mats, side)
    legs.push({ hip, knee, shoe })
  })

  return { bodyType: spec === BODY_SPECS.female ? 'female' : 'male', spec, root, body, head, arms, legs, mats, clothing }
}

export function applyHumanAppearance(human, appearance, defaults) {
  const { mats, clothing } = human
  const topColor = appearance.topColor || defaults.topColor
  mats.top.color.set(topColor)
  mats.dress.color.set(appearance.dressColor || (appearance.topStyle === 'dress' ? topColor : '#141418'))
  mats.bottom.color.set(appearance.bottomColor || defaults.bottomColor)
  if (human.spec.shoe === 'trainer') mats.shoe.color.set(appearance.shoeColor || defaults.shoeColor)
  mats.sock.color.set(appearance.sockColor || defaults.sockColor || '#F7F7FF')

  const styles = ['tee', 'jacket', 'dress']
  const topStyle = styles.includes(appearance.topStyle) ? appearance.topStyle : DEFAULT_OUTFIT[human.bodyType]
  const bottomStyle = appearance.bottomStyle === 'leggings' ? 'leggings' : 'shorts'
  clothing.tee.forEach((m) => { m.visible = topStyle === 'tee' })
  clothing.jacket.forEach((m) => { m.visible = topStyle === 'jacket' })
  clothing.dress.forEach((m) => { m.visible = topStyle === 'dress' })
  clothing.shorts.forEach((m) => { m.visible = topStyle !== 'dress' && bottomStyle === 'shorts' })
  clothing.leggings.forEach((m) => { m.visible = topStyle !== 'dress' && bottomStyle === 'leggings' })

  // Scale from the feet so the twin always stands on the platform.
  const heightScale = Math.max(0.88, Math.min(1.1, (appearance.height || 178) / 178))
  const widthScale = Math.max(
    0.94,
    Math.min(1.12, 1 + ((appearance.weight || 72) - 72) * 0.0025 + ((appearance.chest || 96) - 96) * 0.0015),
  )
  const base = human.spec.baseScale
  human.root.scale.set(base * widthScale, base * heightScale, base * widthScale)
}
