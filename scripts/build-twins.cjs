// Builds the realistic digital-twin bodies (public/models/twin-male.glb and
// twin-female.glb) from the MakeHuman base mesh and targets (CC0 licence).
//
//   node scripts/build-twins.cjs [folder]   (default: scripts/makehuman-data)
//
// Inputs (from github.com/makehumancommunity/makehuman, makehuman/data/):
//   3dobjs/base.obj
//   targets/macrodetails/caucasian-{male,female}-young.target
//   targets/macrodetails/universal-{male,female}-young-maxmuscle-averageweight.target
//
// Output meshes (names are used by src/components/RealisticAvatar.js):
//   body, eyes, lashes, hair, tee, jacket, shorts, leggings, shoes, soles, bodice, skirt, straps
// plus empty nodes "joint-*" (head, neck, eyes…) for placing details.

const fs = require('fs')
const path = require('path')

const SRC = process.argv[2] || path.join(__dirname, 'makehuman-data')
const OUT = path.join(__dirname, '..', 'public', 'models')

// ---------------------------------------------------------------------------
// Parse base.obj
// ---------------------------------------------------------------------------
const lines = fs.readFileSync(path.join(SRC, 'base.obj'), 'utf8').split(/\r?\n/)
const baseVerts = []
const faces = [] // { group, v: [i0, i1, i2, i3] }
let group = ''
for (const line of lines) {
  if (line.startsWith('v ')) baseVerts.push(line.trim().split(/\s+/).slice(1, 4).map(Number))
  else if (line.startsWith('g ')) group = line.slice(2).trim()
  else if (line.startsWith('f ')) faces.push({ group, v: line.trim().split(/\s+/).slice(1).map((t) => Number(t.split('/')[0]) - 1) })
}

function readTarget(file) {
  const offsets = []
  for (const line of fs.readFileSync(path.join(SRC, file), 'utf8').split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue
    const [i, x, y, z] = line.trim().split(/\s+/).map(Number)
    if (Number.isFinite(i)) offsets.push([i, x, y, z])
  }
  return offsets
}

// ---------------------------------------------------------------------------
// Small vector helpers
// ---------------------------------------------------------------------------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = (a) => Math.hypot(a[0], a[1], a[2])
const norm = (a) => scale(a, 1 / (len(a) || 1))

// Distance from p to segment ab, and position t (0..1) along it.
function segment(p, a, b) {
  const ab = sub(b, a)
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab)))
  return { d: len(sub(p, add(a, scale(ab, t)))), t }
}

// ---------------------------------------------------------------------------
// Build one body
// ---------------------------------------------------------------------------
function buildBody(sex, muscle) {
  const verts = baseVerts.map((v) => v.slice())
  const targets = [[`caucasian-${sex}-young.target`, 1], [`universal-${sex}-young-maxmuscle-averageweight.target`, muscle]]
  for (const [file, weight] of targets) {
    for (const [i, x, y, z] of readTarget(file)) {
      verts[i][0] += x * weight
      verts[i][1] += y * weight
      verts[i][2] += z * weight
    }
  }

  const groupFaces = (name) => faces.filter((f) => f.group === name)
  const centroidOfGroup = (name) => {
    const ids = new Set(groupFaces(name).flatMap((f) => f.v))
    const s = [0, 0, 0]
    ids.forEach((i) => { s[0] += verts[i][0]; s[1] += verts[i][1]; s[2] += verts[i][2] })
    return scale(s, 1 / ids.size)
  }
  const J = {}
  ;['pelvis', 'neck', 'head', 'l-shoulder', 'r-shoulder', 'l-elbow', 'r-elbow', 'l-hand', 'r-hand', 'l-upper-leg', 'r-upper-leg',
    'l-knee', 'r-knee', 'l-ankle', 'r-ankle', 'l-foot-2', 'r-foot-2', 'l-clavicle', 'r-clavicle'].forEach((n) => { J[n] = centroidOfGroup(`joint-${n}`) })

  // Per-vertex normals (area weighted) for a list of quads.
  function normalsFor(quads) {
    const n = new Map()
    for (const f of quads) {
      const [a, b, c, d] = f.v.map((i) => verts[i])
      const fn = add(cross(sub(b, a), sub(c, a)), cross(sub(c, a), sub(d, a)))
      f.v.forEach((i) => n.set(i, add(n.get(i) || [0, 0, 0], fn)))
    }
    n.forEach((v, k) => n.set(k, norm(v)))
    return n
  }

  // Body zones as capsules (segment + radius); a face belongs to the closest surface.
  const torsoTop = add(J.neck, [0, -0.2, 0])
  const torsoBottom = [0, J.pelvis[1] - 1.0, J.pelvis[2]]
  const zones = [
    { name: 'torso', a: torsoBottom, b: torsoTop, r: 1.45 },
    { name: 'head', a: J.neck, b: add(J.head, [0, 0.9, 0]), r: 0.95 },
  ]
  ;['l', 'r'].forEach((s) => {
    zones.push(
      { name: 'upperarm', a: J[`${s}-shoulder`], b: J[`${s}-elbow`], r: 0.48 },
      { name: 'forearm', a: J[`${s}-elbow`], b: J[`${s}-hand`], r: 0.38 },
      { name: 'thigh', a: J[`${s}-upper-leg`], b: J[`${s}-knee`], r: 0.75 },
      { name: 'shin', a: J[`${s}-knee`], b: J[`${s}-ankle`], r: 0.5 },
      { name: 'foot', a: J[`${s}-ankle`], b: J[`${s}-foot-2`], r: 0.45 },
    )
  })
  function zoneOf(p) {
    let best = null
    for (const z of zones) {
      const { d, t } = segment(p, z.a, z.b)
      const score = d - z.r
      if (!best || score < best.score) best = { name: z.name, t, score }
    }
    return best
  }

  const faceCenter = (f) => scale(f.v.reduce((s, i) => add(s, verts[i]), [0, 0, 0]), 1 / f.v.length)
  const tights = groupFaces('helper-tights').map((f) => ({ ...f, c: faceCenter(f), zone: zoneOf(faceCenter(f)) }))
  const tightsNormals = normalsFor(tights)

  const waist = J.pelvis[1] + 1.0
  const neckLine = J.neck[1] - 0.25
  // Round crew neck: keep torso fabric outside a sphere around the base of the neck.
  const collarCenter = add(J.neck, [0, -0.15, 0.25])
  const outsideCollar = (c) => len(sub(c, collarCenter)) > 0.72
  const select = (rule) => tights.filter((f) => rule(f.zone, f.c))
  const garments = {
    tee: { offset: 0.06, faces: select((z, c) => (z.name === 'torso' && c[1] > J.pelvis[1] - 0.05 && c[1] < J.neck[1] + 0.1 && outsideCollar(c)) || (z.name === 'upperarm' && z.t < 0.42)) },
    jacket: { offset: 0.11, faces: select((z, c) => (z.name === 'torso' && c[1] > J.pelvis[1] - 0.25 && c[1] < J.neck[1] + 0.15) || z.name === 'upperarm' || (z.name === 'forearm' && z.t < 0.9)) },
    shorts: { offset: 0.045, faces: select((z, c) => (z.name === 'torso' && c[1] < waist) || (z.name === 'thigh' && z.t < 0.55)) },
    leggings: { offset: 0.018, faces: select((z, c) => (z.name === 'torso' && c[1] < waist) || z.name === 'thigh' || (z.name === 'shin' && z.t < 0.9)) },
    // Shoes: the foot and ankle of the tights layer, pushed out like an upper.
    shoes: { offset: 0.09, faces: select((z) => z.name === 'foot' || (z.name === 'shin' && z.t > 0.93)) },
    // Sole band: the lower part of the foot, a little wider than the upper.
    soles: { offset: 0.13, faces: select((z, c) => z.name === 'foot' && c[1] < Math.min(J['l-ankle'][1], J['r-ankle'][1]) - 0.42) },
    // Halter bodice: fitted from the waist to above the chest, higher at the front, open back.
    bodice: {
      offset: 0.04,
      faces: select((z, c) => {
        if (z.name !== 'torso') return false
        const front = c[2] > J.pelvis[2]
        const top = front ? J.neck[1] - 1.05 : J.pelvis[1] + 2.0
        return c[1] > J.pelvis[1] + 0.3 && c[1] < top
      }),
    },
  }

  // Mesh output helper: compacts the used vertices and triangulates quads.
  function makeMesh(name, quads, { offset = 0, normals = null } = {}) {
    const n = normals || normalsFor(quads)
    const remap = new Map()
    const pos = []
    const nor = []
    const idx = []
    const vid = (i) => {
      if (!remap.has(i)) {
        remap.set(i, pos.length / 3)
        const v = verts[i]
        const vn = n.get(i)
        pos.push(v[0] + vn[0] * offset, v[1] + vn[1] * offset, v[2] + vn[2] * offset)
        nor.push(...vn)
      }
      return remap.get(i)
    }
    for (const f of quads) {
      const q = f.v.map(vid)
      idx.push(q[0], q[1], q[2])
      if (q.length === 4) idx.push(q[0], q[2], q[3])
    }
    return { name, positions: new Float32Array(pos), normals: new Float32Array(nor), indices: new Uint32Array(idx) }
  }

  const meshes = [makeMesh('body', groupFaces('body'))]
  meshes.push(makeMesh('eyes', [...groupFaces('helper-l-eye'), ...groupFaces('helper-r-eye')]))
  meshes.push(makeMesh('lashes', [...groupFaces('helper-l-eyelashes-1'), ...groupFaces('helper-r-eyelashes-1'), ...groupFaces('helper-l-eyelashes-2'), ...groupFaces('helper-r-eyelashes-2')]))

  // Hair: a scalp cut from the head surface along a natural hairline
  // (high on the forehead, above the ears, down to the nape), pushed out for volume.
  const head = J.head
  const lift = sex === 'male' ? 0.18 : 0
  const hairline = (c) => {
    const front = c[2] - head[2]
    if (front > 0.45) return c[1] > head[1] + 0.55 + lift // forehead
    if (front > 0.05) return c[1] > head[1] + 0.25 + lift * 0.6 + (front - 0.05) * 0.6 // temples
    if (front > -0.35) return c[1] > head[1] - 0.05 // above the ears
    return c[1] > J.neck[1] + 0.35 // back of the head, down to the nape
  }
  const scalp = groupFaces('body').filter((f) => {
    const c = faceCenter(f)
    return c[1] > J.neck[1] + 0.2 && Math.abs(c[0]) < 1.2 && hairline(c)
  })
  const hairQuads = [...scalp]
  // Long hair for the woman: the back of the helper shell only (never over the face).
  if (sex === 'female') {
    hairQuads.push(...groupFaces('helper-hair').filter((f) => {
      const c = faceCenter(f)
      return c[2] < head[2] - 0.05 && c[1] < head[1] + 0.2
    }))
  }
  meshes.push(makeMesh('hair', hairQuads, { offset: sex === 'female' ? 0.09 : 0.06 }))

  Object.entries(garments).forEach(([name, g]) => meshes.push(makeMesh(name, g.faces, { offset: g.offset, normals: tightsNormals })))

  // Skirt: the helper reaches the ankles; cut it a little above the knee.
  const hem = Math.max(J['l-knee'][1], J['r-knee'][1]) + 0.55
  meshes.push(makeMesh('skirt', groupFaces('helper-skirt').filter((f) => faceCenter(f)[1] > hem), { offset: 0.03 }))

  // Halter straps: from the top of the bodice, around the neck, tied at the back.
  const bodyFaces = groupFaces('body')
  const bodyVerts = [...new Set(bodyFaces.flatMap((f) => f.v))]
  const surfaceZ = (x, y, front = true) => {
    let best = null
    for (const i of bodyVerts) {
      const v = verts[i]
      if (Math.abs(v[0] - x) > 0.15 || Math.abs(v[1] - y) > 0.15) continue
      if (!best || (front ? v[2] > best : v[2] < best)) best = v[2]
    }
    return best ?? 0
  }
  const strapPos = []
  const strapNor = []
  const strapIdx = []
  const chestTop = J.neck[1] - 1.05
  ;[-1, 1].forEach((side) => {
    const pts = [
      [side * 0.75, chestTop, surfaceZ(side * 0.75, chestTop) + 0.05],
      [side * 0.6, chestTop + 0.45, surfaceZ(side * 0.6, chestTop + 0.45) + 0.05],
      [side * 0.42, J.neck[1] - 0.1, surfaceZ(side * 0.42, J.neck[1] - 0.1) + 0.04],
      [side * 0.4, J.neck[1] + 0.25, J.neck[2] + 0.05],
      [side * 0.2, J.neck[1] + 0.35, surfaceZ(side * 0.2, J.neck[1] + 0.35, false) - 0.04],
      [0, J.neck[1] + 0.35, surfaceZ(0, J.neck[1] + 0.35, false) - 0.05],
    ]
    // Simple tube through the points (8 sides).
    const radius = 0.075
    const samples = []
    for (let i = 0; i < pts.length - 1; i += 1) {
      for (let s = 0; s < 6; s += 1) {
        const t = s / 6
        samples.push(add(scale(pts[i], 1 - t), scale(pts[i + 1], t)))
      }
    }
    samples.push(pts[pts.length - 1])
    const base = strapPos.length / 3
    samples.forEach((p, i) => {
      const next = samples[Math.min(i + 1, samples.length - 1)]
      const prev = samples[Math.max(i - 1, 0)]
      const tangent = norm(sub(next, prev))
      const u = norm(cross(tangent, [0, 0, 1]))
      const w = norm(cross(tangent, u))
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * Math.PI * 2
        const dir = add(scale(u, Math.cos(a)), scale(w, Math.sin(a)))
        strapPos.push(...add(p, scale(dir, radius)))
        strapNor.push(...dir)
      }
    })
    for (let i = 0; i < samples.length - 1; i += 1) {
      for (let k = 0; k < 8; k += 1) {
        const a = base + i * 8 + k
        const b = base + i * 8 + ((k + 1) % 8)
        const c = a + 8
        const d = b + 8
        strapIdx.push(a, c, b, b, c, d)
      }
    }
  })
  meshes.push({ name: 'straps', positions: new Float32Array(strapPos), normals: new Float32Array(strapNor), indices: new Uint32Array(strapIdx) })

  const eyeCenter = (s) => centroidOfGroup(`helper-${s}-eye`)
  const nodes = {
    'joint-head': J.head,
    'joint-neck': J.neck,
    'joint-eye-l': eyeCenter('l'),
    'joint-eye-r': eyeCenter('r'),
  }
  return { meshes, nodes }
}

// ---------------------------------------------------------------------------
// Minimal GLB writer (positions, normals, indices; no materials)
// ---------------------------------------------------------------------------
function writeGLB(file, { meshes, nodes }) {
  const chunks = []
  let byteLength = 0
  const gltf = { asset: { version: '2.0', generator: 'build-twins.cjs (MakeHuman CC0 base mesh)' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], accessors: [], bufferViews: [], buffers: [] }
  const view = (typed, target) => {
    const pad = (4 - (byteLength % 4)) % 4
    if (pad) { chunks.push(Buffer.alloc(pad)); byteLength += pad }
    const buf = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength)
    chunks.push(buf)
    gltf.bufferViews.push({ buffer: 0, byteOffset: byteLength, byteLength: buf.length, target })
    byteLength += buf.length
    return gltf.bufferViews.length - 1
  }
  meshes.forEach((m) => {
    if (!m.indices.length) return
    const min = [Infinity, Infinity, Infinity]
    const max = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < m.positions.length; i += 3) {
      for (let k = 0; k < 3; k += 1) {
        min[k] = Math.min(min[k], m.positions[i + k])
        max[k] = Math.max(max[k], m.positions[i + k])
      }
    }
    const count = m.positions.length / 3
    gltf.accessors.push({ bufferView: view(m.positions, 34962), componentType: 5126, count, type: 'VEC3', min, max })
    const pos = gltf.accessors.length - 1
    gltf.accessors.push({ bufferView: view(m.normals, 34962), componentType: 5126, count, type: 'VEC3' })
    const nor = gltf.accessors.length - 1
    const indices = count < 65536 ? Uint16Array.from(m.indices) : m.indices
    gltf.accessors.push({ bufferView: view(indices, 34963), componentType: count < 65536 ? 5123 : 5125, count: indices.length, type: 'SCALAR' })
    gltf.meshes.push({ name: m.name, primitives: [{ attributes: { POSITION: pos, NORMAL: nor }, indices: gltf.accessors.length - 1 }] })
    gltf.nodes.push({ name: m.name, mesh: gltf.meshes.length - 1 })
    gltf.scenes[0].nodes.push(gltf.nodes.length - 1)
  })
  Object.entries(nodes).forEach(([name, t]) => {
    gltf.nodes.push({ name, translation: t })
    gltf.scenes[0].nodes.push(gltf.nodes.length - 1)
  })
  const bin = Buffer.concat(chunks)
  const binPadded = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)])
  gltf.buffers.push({ byteLength: binPadded.length })
  let json = Buffer.from(JSON.stringify(gltf))
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)])
  const header = Buffer.alloc(12)
  header.writeUInt32LE(0x46546c67, 0)
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(12 + 8 + json.length + 8 + binPadded.length, 8)
  const jsonHeader = Buffer.alloc(8)
  jsonHeader.writeUInt32LE(json.length, 0)
  jsonHeader.writeUInt32LE(0x4e4f534a, 4)
  const binHeader = Buffer.alloc(8)
  binHeader.writeUInt32LE(binPadded.length, 0)
  binHeader.writeUInt32LE(0x004e4942, 4)
  fs.writeFileSync(file, Buffer.concat([header, jsonHeader, json, binHeader, binPadded]))
}

fs.mkdirSync(OUT, { recursive: true })
for (const [sex, muscle] of [['male', 0.55], ['female', 0.3]]) {
  const result = buildBody(sex, muscle)
  const file = path.join(OUT, `twin-${sex}.glb`)
  writeGLB(file, result)
  const summary = result.meshes.map((m) => `${m.name}:${m.indices.length / 3}`).join(' ')
  console.log(`${path.basename(file)} ${(fs.statSync(file).size / 1024).toFixed(0)} KB — ${summary}`)
}
