// Detailed procedural bike, modelled in metres from a real endurance / gravel
// geometry (size M: stack 585, reach 389, head 71°, seat 73.5°, chainstay 430).
// Everything is built from three.js primitives: no external model needed.

import * as THREE from 'three'

const UP = new THREE.Vector3(0, 1, 0)
const X_AXIS = new THREE.Vector3(1, 0, 0)
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z)

// ------------------------------------------------------------------ helpers

function placeBetween(mesh, a, b) {
  const dir = new THREE.Vector3().subVectors(b, a)
  const length = dir.length()
  mesh.position.copy(a).addScaledVector(dir, 0.5)
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize())
  mesh.scale.set(1, length, 1)
}

// Tapered tube: radius r1 at a, r2 at b.
function tube(parent, a, b, r1, r2, material, segments = 28) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, 1, segments, 1, false), material)
  placeBetween(mesh, a, b)
  parent.add(mesh)
  return mesh
}

function joint(parent, p, r, material) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), material)
  mesh.position.copy(p)
  parent.add(mesh)
  return mesh
}

function curveTube(parent, points, r, material, tubular = 48, radial = 12, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal')
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, tubular, r, radial, closed), material)
  parent.add(mesh)
  return mesh
}

// Solid of revolution around the Z axis (wheel axis). profile: [[radius, z], ...]
function lathe(profile, material, segments = 96) {
  const geometry = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), segments)
  geometry.rotateX(Math.PI / 2)
  return new THREE.Mesh(geometry, material)
}

function arc(cx, cy, r, a0, a1, n, z) {
  const pts = []
  for (let i = 0; i <= n; i += 1) {
    const a = THREE.MathUtils.degToRad(a0 + ((a1 - a0) * i) / n)
    pts.push(V(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z))
  }
  return pts
}

function decalTexture(text) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 72
  const g = canvas.getContext('2d')
  g.fillStyle = '#ffffff'
  g.font = '800 54px "Space Grotesk Variable", "Arial Black", Arial, sans-serif'
  g.textBaseline = 'middle'
  g.fillText(text, 10, 38)
  g.fillRect(380, 30, 120, 8)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// ------------------------------------------------------------------ materials

function makeMaterials(gravel) {
  return {
    frame: new THREE.MeshPhysicalMaterial({ color: '#3643ba', roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08 }),
    black: new THREE.MeshPhysicalMaterial({ color: '#17191d', roughness: 0.42, metalness: 0.35, clearcoat: 0.4, clearcoatRoughness: 0.3 }),
    matteBlack: new THREE.MeshStandardMaterial({ color: '#1b1d21', roughness: 0.75, metalness: 0.1 }),
    tape: new THREE.MeshStandardMaterial({ color: '#1d1f23', roughness: 0.95, metalness: 0 }),
    alloy: new THREE.MeshStandardMaterial({ color: '#c3c9d0', roughness: 0.28, metalness: 1 }),
    steel: new THREE.MeshStandardMaterial({ color: '#9aa1a9', roughness: 0.22, metalness: 1 }),
    chain: new THREE.MeshStandardMaterial({ color: '#5d636b', roughness: 0.35, metalness: 1 }),
    tread: new THREE.MeshStandardMaterial({ color: '#141516', roughness: 0.92, metalness: 0, side: THREE.DoubleSide }),
    sidewall: new THREE.MeshStandardMaterial({
      color: gravel ? '#9c7552' : '#1a1b1d',
      roughness: 0.85,
      metalness: 0,
      side: THREE.DoubleSide,
    }),
    saddle: new THREE.MeshPhysicalMaterial({ color: '#16171a', roughness: 0.55, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.5, sheen: 0.4 }),
    bottle: new THREE.MeshPhysicalMaterial({ color: '#f3f5f8', roughness: 0.35, metalness: 0, clearcoat: 0.5 }),
    bottleBand: new THREE.MeshStandardMaterial({ color: '#3643ba', roughness: 0.5 }),
    rotor: new THREE.MeshStandardMaterial({ color: '#b9bfc6', roughness: 0.18, metalness: 1, side: THREE.DoubleSide }),
  }
}

// ------------------------------------------------------------------ wheel

function buildWheel(m, { R, tyreR, gravel, rear }) {
  const wheel = new THREE.Group()
  const c = R - tyreR

  // Tyre: rubber tread band + sidewalls (tan gumwall on gravel).
  const tyrePoint = (deg) => {
    const a = THREE.MathUtils.degToRad(deg)
    return [c + Math.cos(a) * tyreR, Math.sin(a) * tyreR * 1.08]
  }
  const range = (a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => tyrePoint(a0 + ((a1 - a0) * i) / n))
  wheel.add(lathe(range(-62, 62, 18), m.tread, 128))
  wheel.add(lathe(range(62, 150, 10), m.sidewall, 128))
  wheel.add(lathe(range(-150, -62, 10), m.sidewall, 128))

  // Knobs for gravel tyres.
  if (gravel) {
    const count = 96
    const knobs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.009, 0.005, 0.01), m.tread, count * 3)
    const dummy = new THREE.Object3D()
    let k = 0
    for (let i = 0; i < count; i += 1) {
      const rows = i % 2 ? [-0.013, 0.013] : [0]
      rows.forEach((z) => {
        const a = ((i + (z ? 0.5 : 0)) / count) * Math.PI * 2
        const r = R + 0.0015
        dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, z)
        dummy.rotation.set(0, 0, a)
        dummy.updateMatrix()
        knobs.setMatrixAt(k, dummy.matrix)
        k += 1
      })
    }
    knobs.count = k
    wheel.add(knobs)
  }

  // Rim: hollow U section.
  const rimOuter = c - tyreR * 0.62
  const rimInner = rimOuter - 0.024
  wheel.add(
    lathe(
      [
        [rimInner, -0.008],
        [rimOuter - 0.004, -0.0125],
        [rimOuter, -0.0125],
        [rimOuter + 0.002, -0.011],
        [rimOuter + 0.002, 0.011],
        [rimOuter, 0.0125],
        [rimOuter - 0.004, 0.0125],
        [rimInner, 0.008],
        [rimInner, -0.008],
      ],
      m.black,
      128,
    ),
  )

  // Hub with flanges and thru-axle.
  wheel.add(
    lathe(
      [
        [0.002, -0.052],
        [0.016, -0.052],
        [0.017, -0.043],
        [0.028, -0.041],
        [0.028, -0.035],
        [0.017, -0.033],
        [0.015, 0],
        [0.017, 0.03],
        [0.028, 0.032],
        [0.028, 0.038],
        [0.017, 0.04],
        [0.016, 0.052],
        [0.002, 0.052],
      ],
      m.matteBlack,
      48,
    ),
  )
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.16, 16), m.alloy)
  axle.rotation.x = Math.PI / 2
  wheel.add(axle)
  const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 20), m.black)
  lever.rotation.x = Math.PI / 2
  lever.position.z = -0.085
  wheel.add(lever)

  // Spokes: 2-cross lacing on both flanges.
  const spokes = 28
  const spokeMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0011, 0.0011, 1, 6), m.steel, spokes)
  const dummy = new THREE.Object3D()
  for (let i = 0; i < spokes; i += 1) {
    const side = i % 2 ? 1 : -1
    const h = (i / spokes) * Math.PI * 2
    const cross = (i % 4 < 2 ? 1 : -1) * ((2 * Math.PI * 2.5) / spokes)
    const a = V(Math.cos(h) * 0.026, Math.sin(h) * 0.026, side * 0.035)
    const b = V(Math.cos(h + cross) * (rimInner + 0.001), Math.sin(h + cross) * (rimInner + 0.001), side * 0.003)
    placeBetween(dummy, a, b)
    dummy.updateMatrix()
    spokeMesh.setMatrixAt(i, dummy.matrix)
  }
  wheel.add(spokeMesh)

  // Disc rotor on the non-drive side (-z).
  const rotor = new THREE.Mesh(new THREE.RingGeometry(0.058, 0.08, 96), m.rotor)
  rotor.position.z = -0.046
  wheel.add(rotor)
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.007, 0.002), m.rotor)
    arm.position.set(Math.cos(a) * 0.04, Math.sin(a) * 0.04, -0.046)
    arm.rotation.z = a
    wheel.add(arm)
  }

  // Cassette 11–42 on the drive side of the rear wheel.
  if (rear) {
    const teeth = [42, 36, 32, 28, 24, 21, 19, 17, 15, 13, 11]
    teeth.forEach((t, i) => {
      const r = (t * 0.0127) / (2 * Math.PI) + 0.003
      const z = 0.017 + i * 0.0037
      wheel.add(
        lathe(
          [
            [0.014, z - 0.001],
            [r, z - 0.001],
            [r + 0.0015, z],
            [r, z + 0.001],
            [0.014, z + 0.001],
          ],
          i % 2 ? m.steel : m.alloy,
          t * 2,
        ),
      )
    })
  }

  return wheel
}

// ------------------------------------------------------------------ bike

export function buildBike(saddleHeight = 72.4, { gravel = false } = {}) {
  const m = makeMaterials(gravel)
  const outer = new THREE.Group()
  const bike = new THREE.Group()
  const SCALE = 2.3
  bike.scale.setScalar(SCALE)
  outer.add(bike)

  // --- geometry (metres, bottom bracket at x = 0)
  const R = gravel ? 0.357 : 0.345
  const tyreR = gravel ? 0.0225 : 0.015
  const bb = V(0, R - 0.07)
  const rear = V(-Math.sqrt(0.43 ** 2 - 0.07 ** 2), R)
  const front = V(0.62, R)
  const seatDir = V(-Math.cos(THREE.MathUtils.degToRad(73.5)), Math.sin(THREE.MathUtils.degToRad(73.5)))
  const axisDown = V(Math.cos(THREE.MathUtils.degToRad(71)), -Math.sin(THREE.MathUtils.degToRad(71)))
  const headTop = V(0.389, bb.y + 0.585)
  const headBottom = headTop.clone().addScaledVector(axisDown, 0.15)
  const seatTop = bb.clone().addScaledVector(seatDir, 0.52)
  const seatCluster = bb.clone().addScaledVector(seatDir, 0.47)
  const at = (p, z) => V(p.x, p.y, z)

  bike.position.x = -((rear.x - R + front.x + R) / 2) * SCALE

  // --- wheels
  const rearWheel = buildWheel(m, { R, tyreR, gravel, rear: true })
  rearWheel.position.copy(rear)
  const frontWheel = buildWheel(m, { R, tyreR, gravel, rear: false })
  frontWheel.position.copy(front)
  bike.add(rearWheel, frontWheel)

  // --- main triangle
  const f = m.frame
  const dtFront = headBottom.clone().addScaledVector(axisDown, -0.03)
  const ttFront = headTop.clone().addScaledVector(axisDown, 0.025)
  tube(bike, bb, dtFront, 0.022, 0.026, f)
  tube(bike, seatCluster, ttFront, 0.0155, 0.0175, f)
  tube(bike, bb, seatTop, 0.0185, 0.0165, f)
  tube(bike, headBottom.clone().addScaledVector(axisDown, 0.01), headTop.clone().addScaledVector(axisDown, -0.012), 0.027, 0.022, f, 32)
  joint(bike, seatCluster, 0.0175, f)
  joint(bike, dtFront, 0.024, f)
  joint(bike, ttFront, 0.02, f)
  // Bottom bracket shell.
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.07, 28), f)
  shell.rotation.x = Math.PI / 2
  shell.position.copy(bb)
  bike.add(shell)
  // Seat collar.
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.018, 24), m.black)
  placeBetween(collar, seatTop.clone().addScaledVector(seatDir, -0.009), seatTop.clone().addScaledVector(seatDir, 0.009))
  bike.add(collar)

  // --- rear triangle (pairs of stays, flared around the tyre)
  ;[-1, 1].forEach((s) => {
    curveTube(bike, [at(bb, s * 0.03), V(-0.2, bb.y + 0.03, s * 0.058), at(rear, s * 0.066)], 0.0105, f, 24, 12)
    const stayMid = seatCluster.clone().lerp(rear, 0.55)
    curveTube(bike, [at(seatCluster, s * 0.016), at(stayMid, s * 0.05), at(rear, s * 0.066)], 0.0085, f, 24, 12)
    const dropout = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.04, 0.008), m.black)
    dropout.position.set(rear.x + 0.006, rear.y + 0.004, s * 0.067)
    bike.add(dropout)
  })

  // --- fork: tapered steerer, crown, curved blades with rake
  const crown = headBottom.clone().addScaledVector(axisDown, 0.03)
  const crownMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.085, 8, 20), f)
  crownMesh.rotation.x = Math.PI / 2
  crownMesh.position.copy(crown)
  bike.add(crownMesh)
  ;[-1, 1].forEach((s) => {
    // Straight blades along the steering axis, curving forward only near the dropout (rake).
    const upperBlade = crown.clone().addScaledVector(axisDown, 0.16)
    const lowerBlade = crown.clone().addScaledVector(axisDown, 0.3).add(V(0.012, 0))
    curveTube(bike, [at(crown, s * 0.05), at(upperBlade, s * 0.056), at(lowerBlade, s * 0.058), at(front, s * 0.058)], 0.0125, f, 32, 12)
  })

  // --- cockpit
  const steererTop = headTop.clone().addScaledVector(axisDown, -0.04)
  tube(bike, headTop.clone().addScaledVector(axisDown, 0.005), steererTop, 0.0175, 0.0175, m.black)
  const stemEnd = V(steererTop.x + 0.09, steererTop.y + 0.01)
  tube(bike, steererTop.clone().addScaledVector(axisDown, 0.015), stemEnd, 0.016, 0.0145, m.black)
  const stemClamp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.042, 24), m.black)
  placeBetween(stemClamp, steererTop.clone().addScaledVector(axisDown, 0.028), steererTop.clone().addScaledVector(axisDown, -0.014))
  bike.add(stemClamp)
  const faceplate = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.045, 24), m.black)
  faceplate.rotation.x = Math.PI / 2
  faceplate.position.copy(stemEnd)
  bike.add(faceplate)

  const x0 = stemEnd.x
  const y0 = stemEnd.y
  ;[-1, 1].forEach((s) => {
    // Flared drop bar wrapped in tape.
    curveTube(
      bike,
      [
        V(x0, y0, 0),
        V(x0, y0, s * 0.12),
        V(x0 + 0.012, y0 + 0.002, s * 0.19),
        V(x0 + 0.06, y0 - 0.004, s * 0.208),
        V(x0 + 0.09, y0 - 0.04, s * 0.216),
        V(x0 + 0.088, y0 - 0.1, s * 0.226),
        V(x0 + 0.045, y0 - 0.128, s * 0.236),
        V(x0 - 0.04, y0 - 0.132, s * 0.246),
      ],
      0.0155,
      m.tape,
      72,
      14,
    )
    // Brake / shift hood and lever blade.
    const hood = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.05, 8, 16), m.matteBlack)
    hood.position.set(x0 + 0.078, y0 + 0.006, s * 0.21)
    hood.rotation.z = -Math.PI / 2 + 0.35
    bike.add(hood)
    const horn = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), m.matteBlack)
    horn.position.set(x0 + 0.108, y0 + 0.026, s * 0.21)
    bike.add(horn)
    curveTube(bike, [V(x0 + 0.104, y0 + 0.004, s * 0.211), V(x0 + 0.112, y0 - 0.05, s * 0.218), V(x0 + 0.1, y0 - 0.115, s * 0.228)], 0.006, m.black, 20, 8)
    // Housing / hydraulic hoses running into the head tube.
    curveTube(
      bike,
      [V(x0 + 0.06, y0 - 0.012, s * 0.2), V(x0 + 0.11, y0 - 0.1, s * 0.13), V(x0 + 0.07, y0 - 0.17, s * 0.04), V(headTop.x + 0.03, headTop.y - 0.04, s * 0.012)],
      0.0026,
      m.matteBlack,
      40,
      6,
    )
  })

  // --- saddle and seatpost
  const saddle = new THREE.Group()
  const shape = new THREE.Shape()
  shape.moveTo(0.14, 0)
  shape.quadraticCurveTo(0.14, 0.017, 0.1, 0.02)
  shape.lineTo(0.0, 0.03)
  shape.quadraticCurveTo(-0.07, 0.072, -0.118, 0.068)
  shape.quadraticCurveTo(-0.142, 0.058, -0.136, 0)
  shape.quadraticCurveTo(-0.142, -0.058, -0.118, -0.068)
  shape.quadraticCurveTo(-0.07, -0.072, 0.0, -0.03)
  shape.lineTo(0.1, -0.02)
  shape.quadraticCurveTo(0.14, -0.017, 0.14, 0)
  const saddleGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 5, curveSegments: 18 })
  saddleGeo.rotateX(-Math.PI / 2)
  saddleGeo.translate(0, -0.024, 0)
  // Slight dip in the middle, raised tail.
  const pos = saddleGeo.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    pos.setY(i, pos.getY(i) + 0.012 * Math.max(0, -x - 0.06) / 0.08 - 0.005 * Math.exp(-((x + 0.01) ** 2) / 0.003))
  }
  saddleGeo.computeVertexNormals()
  saddle.add(new THREE.Mesh(saddleGeo, m.saddle))
  ;[-1, 1].forEach((s) => {
    curveTube(saddle, [V(0.1, -0.026, s * 0.016), V(0.07, -0.04, s * 0.02), V(-0.06, -0.042, s * 0.024), V(-0.1, -0.028, s * 0.03)], 0.0035, m.alloy, 24, 6)
  })
  const saddleClamp = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.016, 0.05), m.black)
  saddleClamp.position.set(-0.005, -0.046, 0)
  saddle.add(saddleClamp)
  bike.add(saddle)
  const seatpost = new THREE.Mesh(new THREE.CylinderGeometry(0.0136, 0.0136, 1, 24), m.black)
  bike.add(seatpost)

  // --- drivetrain (drive side = +z)
  const ringR = (40 * 0.0127) / (2 * Math.PI)
  const ring = lathe(
    [
      [ringR - 0.026, -0.002],
      [ringR - 0.002, -0.002],
      [ringR - 0.002, 0.002],
      [ringR - 0.026, 0.002],
      [ringR - 0.026, -0.002],
    ],
    m.black,
    80,
  )
  ring.position.set(bb.x, bb.y, 0.046)
  bike.add(ring)
  const teeth = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0055, 0.008, 0.0035), m.black, 40)
  const dummy = new THREE.Object3D()
  for (let i = 0; i < 40; i += 1) {
    const a = (i / 40) * Math.PI * 2
    dummy.position.set(bb.x + Math.cos(a) * (ringR + 0.002), bb.y + Math.sin(a) * (ringR + 0.002), 0.046)
    dummy.rotation.set(0, 0, a + Math.PI / 2)
    dummy.updateMatrix()
    teeth.setMatrixAt(i, dummy.matrix)
  }
  bike.add(teeth)
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.006), m.black)
    arm.position.set(bb.x + Math.cos(a) * 0.03, bb.y + Math.sin(a) * 0.03, 0.05)
    arm.rotation.z = a
    bike.add(arm)
  }
  const crankLen = 0.1725
  ;[
    [1, THREE.MathUtils.degToRad(-62)],
    [-1, THREE.MathUtils.degToRad(118)],
  ].forEach(([s, a]) => {
    const pedalAt = V(bb.x + Math.cos(a) * crankLen, bb.y + Math.sin(a) * crankLen, s * 0.062)
    const arm = tube(bike, at(bb, s * 0.058), pedalAt, 0.013, 0.0095, m.black, 16)
    arm.scale.x = 0.7
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 12), m.steel)
    spindle.rotation.x = Math.PI / 2
    spindle.position.set(pedalAt.x, pedalAt.y, s * 0.085)
    bike.add(spindle)
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.07), m.matteBlack)
    pedal.position.set(pedalAt.x, pedalAt.y, s * 0.11)
    bike.add(pedal)
  })
  const spindleBB = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 16), m.black)
  spindleBB.rotation.x = Math.PI / 2
  spindleBB.position.copy(bb)
  bike.add(spindleBB)

  // Rear derailleur: hanger, parallelogram, cage and jockey wheels.
  const cogR = (21 * 0.0127) / (2 * Math.PI) + 0.002
  const upper = V(rear.x + 0.014, rear.y - 0.07, 0.052)
  const lower = V(rear.x + 0.05, rear.y - 0.152, 0.052)
  tube(bike, V(rear.x + 0.004, rear.y - 0.012, 0.07), V(rear.x - 0.01, rear.y - 0.05, 0.075), 0.011, 0.012, m.black, 16)
  tube(bike, V(rear.x - 0.01, rear.y - 0.05, 0.072), upper.clone().setZ(0.066), 0.009, 0.009, m.black, 16)
  ;[upper, lower].forEach((p) => {
    const pulley = lathe(
      [
        [0.003, -0.003],
        [0.017, -0.003],
        [0.018, 0],
        [0.017, 0.003],
        [0.003, 0.003],
      ],
      m.black,
      32,
    )
    pulley.position.copy(p)
    bike.add(pulley)
  })
  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1, 0.003), m.alloy)
  placeBetween(cage, upper.clone().setZ(0.059), lower.clone().setZ(0.059))
  bike.add(cage)

  // Chain: closed path around ring, cog and both jockey wheels, built from links.
  const chainZ = 0.049
  const path = [
    ...arc(bb.x, bb.y, ringR + 0.002, -95, 90, 14, chainZ),
    ...arc(rear.x, rear.y, cogR, 90, 235, 10, chainZ),
    ...arc(upper.x, upper.y, 0.017, 140, -40, 8, chainZ),
    ...arc(lower.x, lower.y, 0.017, 150, 300, 8, chainZ),
  ]
  const chainCurve = new THREE.CatmullRomCurve3(path, true, 'centripetal')
  const links = Math.round(chainCurve.getLength() / 0.0127)
  const linkMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0135, 0.0068, 0.0075), m.chain, links)
  for (let i = 0; i < links; i += 1) {
    const u = i / links
    const p = chainCurve.getPointAt(u)
    const t = chainCurve.getTangentAt(u)
    dummy.position.copy(p)
    dummy.quaternion.setFromUnitVectors(X_AXIS, t)
    dummy.scale.set(1, i % 2 ? 0.82 : 1, i % 2 ? 0.75 : 1)
    dummy.updateMatrix()
    linkMesh.setMatrixAt(i, dummy.matrix)
  }
  bike.add(linkMesh)

  // --- brakes: flat-mount calipers on the non-drive side + hoses
  const frontCaliper = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.032, 0.024), m.black)
  frontCaliper.position.set(front.x - 0.035, front.y + 0.06, -0.062)
  frontCaliper.rotation.z = -0.9
  const rearCaliper = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.032, 0.024), m.black)
  rearCaliper.position.set(rear.x + 0.06, rear.y + 0.035, -0.064)
  rearCaliper.rotation.z = 0.2
  bike.add(frontCaliper, rearCaliper)
  curveTube(bike, [V(crown.x + 0.02, crown.y + 0.01, -0.03), V(crown.x + 0.04, crown.y - 0.12, -0.066), V(front.x - 0.05, front.y + 0.1, -0.068)], 0.0026, m.matteBlack, 28, 6)

  // --- bottle cage + bottle on the down tube
  const dtDir = new THREE.Vector3().subVectors(dtFront, bb).normalize()
  const dtNormal = V(-dtDir.y, dtDir.x)
  const bottleStart = bb.clone().addScaledVector(dtDir, 0.17).addScaledVector(dtNormal, 0.064)
  const bottleEnd = bottleStart.clone().addScaledVector(dtDir, 0.2)
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 1, 32), m.bottle)
  placeBetween(bottle, bottleStart, bottleEnd)
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0375, 0.0375, 1, 32), m.bottleBand)
  placeBetween(band, bottleStart.clone().addScaledVector(dtDir, 0.08), bottleStart.clone().addScaledVector(dtDir, 0.12))
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.028, 1, 24), m.matteBlack)
  placeBetween(cap, bottleEnd, bottleEnd.clone().addScaledVector(dtDir, 0.03))
  bike.add(bottle, band, cap)
  ;[-1, 1].forEach((s) => {
    curveTube(
      bike,
      [
        bb.clone().addScaledVector(dtDir, 0.19).addScaledVector(dtNormal, 0.024).setZ(s * 0.01),
        bb.clone().addScaledVector(dtDir, 0.2).addScaledVector(dtNormal, 0.064).setZ(s * 0.04),
        bb.clone().addScaledVector(dtDir, 0.33).addScaledVector(dtNormal, 0.064).setZ(s * 0.04),
        bb.clone().addScaledVector(dtDir, 0.35).addScaledVector(dtNormal, 0.024).setZ(s * 0.01),
      ],
      0.0028,
      m.black,
      24,
      6,
    )
  })

  // --- down tube decals (both sides)
  const decal = new THREE.MeshBasicMaterial({ map: decalTexture(gravel ? 'GRVL 520' : 'AEROROAD'), transparent: true, depthWrite: false })
  const mid = bb.clone().lerp(dtFront, 0.52)
  const angle = Math.atan2(dtDir.y, dtDir.x)
  ;[-1, 1].forEach((s) => {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.031), decal)
    plane.position.set(mid.x, mid.y, s * 0.0245)
    plane.rotation.set(0, s < 0 ? Math.PI : 0, s < 0 ? -angle : angle)
    plane.renderOrder = 2
    bike.add(plane)
  })

  bike.traverse((o) => {
    if (o.isMesh || o.isInstancedMesh) {
      o.castShadow = !o.material.transparent
      o.receiveShadow = true
    }
  })

  function updateFit(nextSaddleHeight) {
    const h = THREE.MathUtils.clamp(nextSaddleHeight / 100, 0.6, 0.9)
    const top = bb.clone().addScaledVector(seatDir, h)
    saddle.position.copy(top)
    placeBetween(seatpost, seatTop.clone().addScaledVector(seatDir, -0.04), top.clone().addScaledVector(seatDir, -0.04))
  }
  updateFit(saddleHeight)

  return { group: outer, materials: { frameMaterial: m.frame }, updateFit }
}
