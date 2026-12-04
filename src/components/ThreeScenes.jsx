import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'

const defaultAppearance = {
  topStyle: 'tee',
  topColor: '#101828',
  bottomStyle: 'shorts',
  bottomColor: '#0072CE',
  shoeColor: '#F5F7FA',
  height: 178,
  weight: 72,
  chest: 96,
  topGarmentScale: 1,
  bottomGarmentScale: 1,
}

function applyGarmentScale(meshes, multiplier) {
  meshes.forEach((mesh) => {
    if (!mesh.userData.baseScale) mesh.userData.baseScale = mesh.scale.clone()
    const base = mesh.userData.baseScale
    mesh.scale.set(base.x * multiplier, base.y, base.z * multiplier)
  })
}

function disposeScene(scene, renderer) {
  scene.traverse((object) => {
    if (object.geometry) object.geometry.dispose()
    if (object.material) {
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      materials.forEach((material) => {
        Object.values(material).forEach((value) => {
          if (value && value.isTexture) value.dispose()
        })
        material.dispose()
      })
    }
  })
  renderer.dispose()
}

function addTube(parent, start, end, radius, material, radialSegments = 12) {
  const a = new THREE.Vector3(...start)
  const b = new THREE.Vector3(...end)
  const direction = new THREE.Vector3().subVectors(b, a)
  const length = direction.length()
  const geometry = new THREE.CylinderGeometry(radius, radius, length, radialSegments)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.userData.baseLength = length
  mesh.position.copy(a).add(b).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function updateTube(mesh, start, end) {
  const a = new THREE.Vector3(...start)
  const b = new THREE.Vector3(...end)
  const direction = new THREE.Vector3().subVectors(b, a)
  const length = direction.length()
  mesh.position.copy(a).add(b).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
  mesh.scale.y = length / mesh.userData.baseLength
}

function buildAvatar() {
  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)

  const skin = new THREE.MeshPhysicalMaterial({
    color: '#b9917b',
    roughness: 0.56,
    metalness: 0.05,
    clearcoat: 0.18,
    clearcoatRoughness: 0.8,
  })
  const skinDark = new THREE.MeshStandardMaterial({ color: '#8f6a56', roughness: 0.62 })
  const topMaterial = new THREE.MeshStandardMaterial({
    color: defaultAppearance.topColor,
    roughness: 0.58,
    metalness: 0.08,
  })
  const bottomMaterial = new THREE.MeshStandardMaterial({
    color: defaultAppearance.bottomColor,
    roughness: 0.52,
    metalness: 0.08,
  })
  const shoeMaterial = new THREE.MeshPhysicalMaterial({
    color: defaultAppearance.shoeColor,
    roughness: 0.42,
    metalness: 0.06,
    clearcoat: 0.35,
  })
  const soleMaterial = new THREE.MeshStandardMaterial({ color: '#c8d1dd', roughness: 0.7 })
  const accentMaterial = new THREE.MeshStandardMaterial({
    color: '#64b5ff',
    emissive: '#0072ce',
    emissiveIntensity: 0.55,
    roughness: 0.32,
  })

  const pantsGroup = new THREE.Group()
  const shortsGroup = new THREE.Group()
  const leggingsGroup = new THREE.Group()
  const fullPantsGroup = new THREE.Group()
  pantsGroup.add(shortsGroup, leggingsGroup, fullPantsGroup)
  const topMeshes = []
  const bottomMeshes = []

  // Torso — a softly tailored digital mannequin.
  const torsoProfile = [
    [0.255, 1.7],
    [0.38, 1.77],
    [0.36, 1.9],
    [0.31, 2.02],
    [0.34, 2.17],
    [0.43, 2.31],
    [0.48, 2.4],
    [0.45, 2.48],
    [0.31, 2.54],
    [0.2, 2.56],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 40), skin)
  torso.scale.z = 0.64
  torso.castShadow = true
  torso.receiveShadow = true
  body.add(torso)

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.37, 32, 24), skin)
  pelvis.scale.set(1.16, 0.74, 0.72)
  pelvis.position.y = 1.73
  pelvis.castShadow = true
  body.add(pelvis)

  const crewNeck = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 8, 32), topMaterial)
  crewNeck.rotation.x = Math.PI / 2
  crewNeck.position.set(0, 2.54, 0)
  body.add(crewNeck)

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.145, 0.26, 24), skin)
  neck.position.y = 2.62
  neck.castShadow = true
  body.add(neck)

  const head = new THREE.Group()
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.245, 40, 28), skin)
  skull.scale.set(0.9, 1.14, 0.91)
  skull.castShadow = true
  head.add(skull)
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.165, 32, 20), skin)
  jaw.scale.set(1.0, 0.78, 0.85)
  jaw.position.set(0, -0.17, 0.045)
  head.add(jaw)
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.09, 12), skin)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, -0.02, 0.235)
  head.add(nose)
  const earGeometry = new THREE.SphereGeometry(0.055, 16, 12)
  const earL = new THREE.Mesh(earGeometry, skinDark)
  earL.scale.set(0.45, 1, 0.7)
  earL.position.set(-0.225, -0.015, 0)
  const earR = earL.clone()
  earR.position.x = 0.225
  head.add(earL, earR)
  const scanBand = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.007, 6, 48, Math.PI * 1.25), accentMaterial)
  scanBand.rotation.set(Math.PI / 2, 0, -Math.PI * 0.12)
  scanBand.position.set(0, 0.065, 0)
  head.add(scanBand)
  head.position.y = 2.91
  head.rotation.x = -0.035
  body.add(head)

  // Shirt — modeled slightly over the torso for a clean digital fitting layer.
  const shirtProfile = [
    [0.305, 1.88],
    [0.335, 1.98],
    [0.36, 2.12],
    [0.44, 2.29],
    [0.5, 2.4],
    [0.46, 2.49],
    [0.285, 2.555],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  const shirt = new THREE.Mesh(new THREE.LatheGeometry(shirtProfile, 40), topMaterial)
  shirt.scale.z = 0.655
  shirt.castShadow = true
  shirt.receiveShadow = true
  body.add(shirt)
  topMeshes.push(shirt)

  const shirtZip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.54, 0.008), new THREE.MeshStandardMaterial({ color: '#5a6b81', roughness: 0.4 }))
  shirtZip.position.set(0, 2.18, 0.215)
  shirtZip.visible = false
  body.add(shirtZip)

  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.298, 0.017, 8, 40), bottomMaterial)
  hem.rotation.x = Math.PI / 2
  hem.geometry.scale(1, 0.66, 1)
  hem.position.y = 1.89
  body.add(hem)

  // Shoulders and limbs.
  const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 18), skin)
  shoulderL.scale.set(1.15, 0.9, 0.95)
  shoulderL.position.set(-0.49, 2.4, 0)
  const shoulderR = shoulderL.clone()
  shoulderR.position.x = 0.49
  body.add(shoulderL, shoulderR)

  const sleevesShort = new THREE.Group()
  const sleevesLong = new THREE.Group()
  body.add(sleevesShort, sleevesLong)

  const arms = []
  const legs = []
  const shoes = []

  function makeArm(side) {
    const armRoot = new THREE.Group()
    armRoot.position.set(side * 0.5, 2.39, 0)
    armRoot.rotation.z = side * -0.11
    armRoot.rotation.x = -0.035

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.3, 8, 14), skin)
    upper.position.y = -0.245
    upper.castShadow = true
    armRoot.add(upper)

    const shortSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.18, 8, 16), topMaterial)
    shortSleeve.position.y = -0.13
    shortSleeve.castShadow = true
    sleevesShort.add(shortSleeve)
    topMeshes.push(shortSleeve)
    shortSleeve.position.x = side * 0.5
    shortSleeve.position.y = 2.28
    shortSleeve.position.z = 0
    shortSleeve.rotation.z = side * -0.11

    const longSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.5, 8, 16), topMaterial)
    longSleeve.position.x = side * 0.5
    longSleeve.position.y = 2.15
    longSleeve.rotation.z = side * -0.11
    longSleeve.castShadow = true
    sleevesLong.add(longSleeve)
    topMeshes.push(longSleeve)

    const elbow = new THREE.Group()
    elbow.position.y = -0.5
    elbow.rotation.x = -0.08
    armRoot.add(elbow)

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.073, 0.27, 8, 14), skin)
    forearm.position.y = -0.22
    forearm.castShadow = true
    elbow.add(forearm)

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 18, 14), skinDark)
    hand.scale.set(0.85, 1.15, 0.62)
    hand.position.y = -0.43
    hand.castShadow = true
    elbow.add(hand)

    body.add(armRoot)
    arms.push({ root: armRoot, elbow })
  }

  function makeLeg(side) {
    const hip = new THREE.Group()
    hip.position.set(side * 0.195, 1.72, 0)
    hip.rotation.z = side * -0.015
    body.add(hip)

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.4, 10, 18), skin)
    thigh.position.y = -0.31
    thigh.castShadow = true
    hip.add(thigh)

    const thighShorts = new THREE.Mesh(new THREE.CylinderGeometry(0.157, 0.148, 0.3, 20, 1, true), bottomMaterial)
    thighShorts.position.y = -0.17
    thighShorts.castShadow = true
    shortsGroup.add(thighShorts)
    bottomMeshes.push(thighShorts)
    thighShorts.position.x = side * 0.195
    thighShorts.position.z = 0
    thighShorts.position.y = 1.55

    const thighLeggings = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.115, 0.67, 20, 1, true), bottomMaterial)
    thighLeggings.position.set(side * 0.195, 1.32, 0)
    thighLeggings.castShadow = true
    leggingsGroup.add(thighLeggings)
    bottomMeshes.push(thighLeggings)

    const thighPants = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.128, 0.72, 20, 1, true), bottomMaterial)
    thighPants.position.set(side * 0.195, 1.31, 0)
    thighPants.castShadow = true
    fullPantsGroup.add(thighPants)
    bottomMeshes.push(thighPants)

    const knee = new THREE.Group()
    knee.position.y = -0.64
    hip.add(knee)

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.37, 8, 16), skin)
    calf.position.y = -0.24
    calf.castShadow = true
    knee.add(calf)

    const calfLegging = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.075, 0.42, 18, 1, true), bottomMaterial)
    calfLegging.position.set(side * 0.195, 0.63, 0)
    calfLegging.castShadow = true
    leggingsGroup.add(calfLegging)
    bottomMeshes.push(calfLegging)

    const calfPants = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.084, 0.62, 18, 1, true), bottomMaterial)
    calfPants.position.set(side * 0.195, 0.62, 0)
    calfPants.castShadow = true
    fullPantsGroup.add(calfPants)
    bottomMeshes.push(calfPants)

    const ankle = new THREE.Group()
    ankle.position.y = -0.5
    knee.add(ankle)

    const shoe = new THREE.Group()
    const shoeBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.18, 8, 16), shoeMaterial)
    shoeBody.rotation.x = Math.PI / 2
    shoeBody.scale.set(1.05, 1, 1.35)
    shoeBody.position.set(0, -0.03, 0.1)
    shoeBody.castShadow = true
    shoe.add(shoeBody)
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.045, 0.36), soleMaterial)
    sole.position.set(0, -0.105, 0.09)
    sole.castShadow = true
    shoe.add(sole)
    const heelTab = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.03, 0.12), accentMaterial)
    heelTab.position.set(0, 0.02, -0.04)
    shoe.add(heelTab)
    shoe.position.set(side * 0.195, 0.15, 0)
    body.add(shoe)
    shoes.push(shoe)

    legs.push({ hip, knee, ankle })
  }

  makeArm(-1)
  makeArm(1)
  makeLeg(-1)
  makeLeg(1)
  body.add(pantsGroup)

  const shortsWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.392, 0.38, 0.2, 32, 1, true), bottomMaterial)
  shortsWaist.scale.z = 0.7
  shortsWaist.position.y = 1.82
  shortsWaist.castShadow = true
  shortsGroup.add(shortsWaist)
  bottomMeshes.push(shortsWaist)

  const leggingsWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.35, 0.34, 32, 1, true), bottomMaterial)
  leggingsWaist.scale.z = 0.7
  leggingsWaist.position.y = 1.76
  leggingsWaist.castShadow = true
  leggingsGroup.add(leggingsWaist)
  bottomMeshes.push(leggingsWaist)

  const pantsWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.395, 0.36, 0.34, 32, 1, true), bottomMaterial)
  pantsWaist.scale.z = 0.7
  pantsWaist.position.y = 1.76
  pantsWaist.castShadow = true
  fullPantsGroup.add(pantsWaist)
  bottomMeshes.push(pantsWaist)

  // Waistband accent.
  const waistband = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.012, 6, 40), accentMaterial)
  waistband.rotation.x = Math.PI / 2
  waistband.geometry.scale(1, 0.7, 1)
  waistband.position.y = 1.91
  body.add(waistband)

  // Platform + holographic scan details.
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.22, 0.075, 64),
    new THREE.MeshStandardMaterial({ color: '#f2f6fb', roughness: 0.56, metalness: 0.08 }),
  )
  platform.position.y = -0.02
  platform.receiveShadow = true
  group.add(platform)

  const platformRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.19, 0.012, 8, 80),
    new THREE.MeshBasicMaterial({ color: '#0072ce', transparent: true, opacity: 0.55 }),
  )
  platformRing.rotation.x = Math.PI / 2
  platformRing.position.y = 0.025
  group.add(platformRing)

  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.006, 6, 96),
    new THREE.MeshBasicMaterial({ color: '#0072ce', transparent: true, opacity: 0.22 }),
  )
  orbitRing.rotation.x = Math.PI / 2
  orbitRing.position.y = 0.03
  group.add(orbitRing)

  const dots = []
  for (let i = 0; i < 18; i += 1) {
    const angle = (i / 18) * Math.PI * 2
    const radius = 1.38 + Math.sin(i * 5.3) * 0.1
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.009, 6, 6),
      new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? '#64b5ff' : '#93a4b8' }),
    )
    dot.position.set(Math.cos(angle) * radius, 0.035, Math.sin(angle) * radius)
    group.add(dot)
    dots.push(dot)
  }

  const particlesGeometry = new THREE.BufferGeometry()
  const positions = []
  for (let i = 0; i < 90; i += 1) {
    const radius = 1.4 + Math.random() * 1.3
    const angle = Math.random() * Math.PI * 2
    const y = 0.2 + Math.random() * 2.7
    positions.push(Math.cos(angle) * radius, y, Math.sin(angle) * radius)
  }
  particlesGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  const particles = new THREE.Points(
    particlesGeometry,
    new THREE.PointsMaterial({ color: '#8fc8f4', size: 0.018, transparent: true, opacity: 0.5 }),
  )
  group.add(particles)

  return {
    group,
    body,
    head,
    arms,
    legs,
    shoes,
    platformRing,
    orbitRing,
    dots,
    particles,
    materials: { skin, skinDark, topMaterial, bottomMaterial, shoeMaterial, soleMaterial, accentMaterial },
    clothing: {
      sleevesShort,
      sleevesLong,
      shortsGroup,
      leggingsGroup,
      fullPantsGroup,
      shirtZip,
      shirt,
      topMeshes,
      bottomMeshes,
    },
  }
}

export function AvatarCanvas({
  appearance = defaultAppearance,
  className = '',
  label = 'Interactive 3D digital twin',
  viewRotation,
  viewKey = 0,
  autoRotate = false,
}) {
  const containerRef = useRef(null)
  const appearanceRef = useRef(appearance)
  const avatarRef = useRef(null)
  const viewRotationRef = useRef(viewRotation)
  const autoRotateRef = useRef(autoRotate)

  useEffect(() => {
    appearanceRef.current = appearance
    const avatar = avatarRef.current
    if (!avatar) return
    const { materials, clothing } = avatar
    materials.topMaterial.color.set(appearance.topColor || defaultAppearance.topColor)
    materials.bottomMaterial.color.set(appearance.bottomColor || defaultAppearance.bottomColor)
    materials.shoeMaterial.color.set(appearance.shoeColor || defaultAppearance.shoeColor)
    const topStyle = appearance.topStyle || 'tee'
    clothing.sleevesShort.visible = topStyle === 'tee' || topStyle === 'jersey'
    clothing.sleevesLong.visible = topStyle === 'jacket'
    clothing.shirtZip.visible = topStyle === 'jacket' || topStyle === 'jersey'
    const bottomStyle = appearance.bottomStyle || 'shorts'
    clothing.shortsGroup.visible = bottomStyle === 'shorts'
    clothing.leggingsGroup.visible = bottomStyle === 'leggings'
    clothing.fullPantsGroup.visible = bottomStyle === 'pants'
    applyGarmentScale(clothing.topMeshes, appearance.topGarmentScale || 1)
    applyGarmentScale(clothing.bottomMeshes, appearance.bottomGarmentScale || 1)
    const heightScale = Math.max(0.88, Math.min(1.1, (appearance.height || 178) / 178))
    const widthScale = Math.max(
      0.94,
      Math.min(1.12, 1 + ((appearance.weight || 72) - 72) * 0.0025 + ((appearance.chest || 96) - 96) * 0.0015),
    )
    avatar.body.scale.set(widthScale, heightScale, widthScale)
    avatar.group.position.y = 0
  }, [appearance, viewKey])

  useEffect(() => {
    viewRotationRef.current = viewRotation
    const avatar = avatarRef.current
    if (avatar?.state && typeof viewRotation === 'number') {
      avatar.state.targetRotation = viewRotation
    }
  }, [viewRotation, viewKey])

  useEffect(() => {
    autoRotateRef.current = autoRotate
  }, [autoRotate])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let width = container.clientWidth
    let height = container.clientHeight
    if (!width || !height) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100)
    camera.position.set(0.55, 1.87, 6.55)
    camera.lookAt(0, 1.5, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.outputColorSpace = THREE.SRGBColorSpace
    container.appendChild(renderer.domElement)

    const ambient = new THREE.HemisphereLight('#eaf5ff', '#aebdcc', 2.15)
    scene.add(ambient)

    const key = new THREE.DirectionalLight('#ffffff', 4.2)
    key.position.set(2.8, 5.4, 4.5)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.camera.near = 0.5
    key.shadow.camera.far = 20
    key.shadow.camera.left = -3
    key.shadow.camera.right = 3
    key.shadow.camera.top = 4
    key.shadow.camera.bottom = -1
    key.shadow.bias = -0.0005
    scene.add(key)

    const rim = new THREE.DirectionalLight('#66b8ff', 2.9)
    rim.position.set(-3.5, 3, -2.5)
    scene.add(rim)

    const fill = new THREE.PointLight('#ffffff', 18, 8, 2)
    fill.position.set(-1, 1.2, 3)
    scene.add(fill)

    const avatar = buildAvatar()
    scene.add(avatar.group)
    avatarRef.current = avatar

    const { materials, clothing } = avatar
    materials.topMaterial.color.set(appearanceRef.current.topColor || defaultAppearance.topColor)
    materials.bottomMaterial.color.set(appearanceRef.current.bottomColor || defaultAppearance.bottomColor)
    materials.shoeMaterial.color.set(appearanceRef.current.shoeColor || defaultAppearance.shoeColor)
    const topStyle = appearanceRef.current.topStyle || 'tee'
    clothing.sleevesShort.visible = topStyle === 'tee' || topStyle === 'jersey'
    clothing.sleevesLong.visible = topStyle === 'jacket'
    clothing.shirtZip.visible = topStyle === 'jacket' || topStyle === 'jersey'
    const bottomStyle = appearanceRef.current.bottomStyle || 'shorts'
    clothing.shortsGroup.visible = bottomStyle === 'shorts'
    clothing.leggingsGroup.visible = bottomStyle === 'leggings'
    clothing.fullPantsGroup.visible = bottomStyle === 'pants'
    applyGarmentScale(clothing.topMeshes, appearanceRef.current.topGarmentScale || 1)
    applyGarmentScale(clothing.bottomMeshes, appearanceRef.current.bottomGarmentScale || 1)

    const state = {
      baseRotation: 0.05,
      targetRotation: typeof viewRotationRef.current === 'number' ? viewRotationRef.current : 0.05,
      pointerX: 0,
      pointerY: 0,
      dragging: false,
      lastX: 0,
      visible: true,
    }
    avatar.state = state

    const onPointerDown = (event) => {
      state.dragging = true
      state.lastX = event.clientX
      container.setPointerCapture?.(event.pointerId)
      container.classList.add('is-dragging')
    }
    const onPointerMove = (event) => {
      const rect = container.getBoundingClientRect()
      state.pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      state.pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 2
      if (state.dragging) {
        state.targetRotation += (event.clientX - state.lastX) * 0.008
        state.lastX = event.clientX
      }
    }
    const onPointerUp = (event) => {
      state.dragging = false
      container.releasePointerCapture?.(event.pointerId)
      container.classList.remove('is-dragging')
    }
    container.addEventListener('pointerdown', onPointerDown)
    container.addEventListener('pointermove', onPointerMove)
    container.addEventListener('pointerup', onPointerUp)
    container.addEventListener('pointercancel', onPointerUp)
    container.addEventListener('pointerleave', onPointerUp)

    const io = new IntersectionObserver(([entry]) => {
      state.visible = entry.isIntersecting
    })
    io.observe(container)

    const resizeObserver = new ResizeObserver(() => {
      width = container.clientWidth
      height = container.clientHeight
      if (!width || !height) return
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
    })
    resizeObserver.observe(container)

    const clock = new THREE.Clock()
    let frame = 0
    const animate = () => {
      frame = requestAnimationFrame(animate)
      if (!state.visible) return
      const t = clock.getElapsedTime()
      if (autoRotateRef.current) state.targetRotation += 0.007
      const idleRotation = Math.sin(t * 0.22) * 0.08
      avatar.group.rotation.y += (state.targetRotation + idleRotation - avatar.group.rotation.y) * 0.045
      avatar.group.rotation.x += (state.pointerY * 0.018 - avatar.group.rotation.x) * 0.04
      avatar.body.position.y = Math.sin(t * 1.25) * 0.009
      avatar.head.rotation.y = state.pointerX * 0.07 + Math.sin(t * 0.5) * 0.035
      avatar.arms[0].root.rotation.z = 0.11 + Math.sin(t * 0.9) * 0.018
      avatar.arms[1].root.rotation.z = -0.11 - Math.sin(t * 0.9 + 0.8) * 0.018
      avatar.arms[0].elbow.rotation.x = -0.08 + Math.sin(t * 0.8) * 0.02
      avatar.arms[1].elbow.rotation.x = -0.08 + Math.sin(t * 0.8 + 1) * 0.02
      avatar.platformRing.material.opacity = 0.42 + Math.sin(t * 1.4) * 0.12
      avatar.orbitRing.rotation.z = t * 0.1
      avatar.particles.rotation.y = t * 0.018
      avatar.dots.forEach((dot, i) => {
        dot.position.y = 0.035 + Math.sin(t * 1.2 + i * 0.7) * 0.012
      })
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(frame)
      io.disconnect()
      resizeObserver.disconnect()
      container.removeEventListener('pointerdown', onPointerDown)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerup', onPointerUp)
      container.removeEventListener('pointercancel', onPointerUp)
      container.removeEventListener('pointerleave', onPointerUp)
      avatarRef.current = null
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement)
      disposeScene(scene, renderer)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className={`canvas-scene avatar-scene ${className}`}
      role="img"
      aria-label={label}
      tabIndex={0}
    />
  )
}

function buildBike(saddleHeight = 72.4) {
  const group = new THREE.Group()
  const frameMaterial = new THREE.MeshPhysicalMaterial({
    color: '#0072ce',
    roughness: 0.3,
    metalness: 0.38,
    clearcoat: 0.5,
    clearcoatRoughness: 0.3,
  })
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#20252c', roughness: 0.4, metalness: 0.62 })
  const rubber = new THREE.MeshStandardMaterial({ color: '#111315', roughness: 0.95, metalness: 0.01 })
  const alloy = new THREE.MeshStandardMaterial({ color: '#aeb7c0', roughness: 0.34, metalness: 0.78 })
  const white = new THREE.MeshStandardMaterial({ color: '#f0f2f4', roughness: 0.48, metalness: 0.08 })
  const accent = new THREE.MeshStandardMaterial({ color: '#e8edf2', roughness: 0.42, metalness: 0.22 })
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#8fa0b0', transparent: true, opacity: 0.045 })

  const R = 0.69
  const rear = [-1.46, 0.71, 0]
  const front = [1.46, 0.71, 0]
  const bottomBracket = [-0.31, 0.53, 0]
  const seatTop = [-0.7, 1.64, 0]
  const headTop = [1.03, 1.52, 0]
  const headBottom = [1.12, 1.26, 0]

  function createWheel(x, y) {
    const wheel = new THREE.Group()
    wheel.position.set(x, y, 0)
    const tire = new THREE.Mesh(new THREE.TorusGeometry(R, 0.055, 14, 72), rubber)
    tire.castShadow = true
    tire.receiveShadow = true
    wheel.add(tire)
    const sidewall = new THREE.Mesh(
      new THREE.TorusGeometry(R - 0.052, 0.009, 6, 72),
      new THREE.MeshStandardMaterial({ color: '#303438', roughness: 0.82 }),
    )
    sidewall.position.z = 0.035
    wheel.add(sidewall)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R - 0.075, 0.014, 8, 72), darkMetal)
    wheel.add(rim)
    const spokeMaterial = new THREE.LineBasicMaterial({ color: '#aeb7c0', transparent: true, opacity: 0.72 })
    const points = []
    const spokeCount = 24
    for (let side = -1; side <= 1; side += 2) {
      const z = side * 0.045
      for (let i = 0; i < spokeCount; i += 1) {
        const hubAngle = (i / spokeCount) * Math.PI * 2
        const rimAngle = ((i + (i % 2 === 0 ? 2 : -2)) / spokeCount) * Math.PI * 2
        const flangeRadius = 0.065
        const rimRadius = R - 0.09
        points.push(
          Math.cos(hubAngle) * flangeRadius,
          Math.sin(hubAngle) * flangeRadius,
          z,
          Math.cos(rimAngle) * rimRadius,
          Math.sin(rimAngle) * rimRadius,
          z,
        )
      }
    }
    const spokeGeometry = new THREE.BufferGeometry()
    spokeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    wheel.add(new THREE.LineSegments(spokeGeometry, spokeMaterial))
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 20), alloy)
    hub.rotation.x = Math.PI / 2
    wheel.add(hub)
    const rotor = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.008, 6, 48), alloy)
    rotor.position.z = 0.105
    wheel.add(rotor)
    group.add(wheel)
  }

  createWheel(rear[0], rear[1])
  createWheel(front[0], front[1])

  addTube(group, rear, bottomBracket, 0.026, darkMetal, 10)
  addTube(group, rear, seatTop, 0.026, darkMetal, 10)
  addTube(group, bottomBracket, seatTop, 0.047, frameMaterial, 16)
  addTube(group, seatTop, headTop, 0.045, frameMaterial, 16)
  addTube(group, bottomBracket, headBottom, 0.05, frameMaterial, 16)
  addTube(group, [headBottom[0], headBottom[1], -0.06], [front[0], front[1], -0.06], 0.032, frameMaterial, 14)
  addTube(group, [headBottom[0], headBottom[1], 0.06], [front[0], front[1], 0.06], 0.032, frameMaterial, 14)
  addTube(group, headTop, headBottom, 0.055, frameMaterial, 16)

  // Seatpost and saddle.
  const seatpost = addTube(group, seatTop, [-0.73, 1.82, 0], 0.025, alloy, 10)
  const saddleAssembly = new THREE.Group()
  const saddle = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.25, 8, 20), darkMetal)
  saddle.rotation.z = Math.PI / 2
  saddle.scale.set(1, 0.5, 1.2)
  saddle.position.set(-0.1, 0.04, 0)
  saddle.castShadow = true
  saddleAssembly.position.set(-0.83, 1.82, 0)
  saddleAssembly.add(saddle)
  group.add(saddleAssembly)

  // Stem, bars and drops.
  addTube(group, headTop, [1.12, 1.62, 0], 0.024, darkMetal, 10)
  addTube(group, [1.12, 1.62, -0.25], [1.12, 1.62, 0.25], 0.02, darkMetal, 10)
  const dropCurve = (z) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.12, 1.62, z),
      new THREE.Vector3(1.31, 1.62, z),
      new THREE.Vector3(1.38, 1.52, z),
      new THREE.Vector3(1.36, 1.39, z),
      new THREE.Vector3(1.22, 1.37, z),
      new THREE.Vector3(1.16, 1.46, z),
    ])
    const bar = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.018, 8, false), darkMetal)
    bar.castShadow = true
    group.add(bar)
  }
  dropCurve(-0.25)
  dropCurve(0.25)

  // Crank and pedals.
  const chainring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 8, 42), alloy)
  chainring.position.set(bottomBracket[0], bottomBracket[1], -0.09)
  group.add(chainring)
  const chainringInner = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 28), darkMetal)
  chainringInner.position.copy(chainring.position)
  group.add(chainringInner)
  addTube(group, [bottomBracket[0], bottomBracket[1], 0.02], [-0.21, 0.36, 0.02], 0.018, alloy, 8)
  addTube(group, [bottomBracket[0], bottomBracket[1], 0.02], [-0.42, 0.69, 0.02], 0.018, alloy, 8)
  const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.025, 0.1), darkMetal)
  pedal.position.set(-0.42, 0.69, 0.06)
  group.add(pedal)

  // Bottle cage + bottle.
  addTube(group, [-0.15, 1.26, 0], [0.2, 1.34, 0], 0.05, white, 12)
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 16), accent)
  bottle.position.set(-0.11, 1.22, 0)
  bottle.rotation.z = 0.39
  group.add(bottle)

  // Chain.
  const chainPoints = [
    new THREE.Vector3(bottomBracket[0], bottomBracket[1] + 0.16, -0.1),
    new THREE.Vector3(rear[0], rear[1] + 0.065, -0.1),
    new THREE.Vector3(rear[0], rear[1] - 0.065, -0.1),
    new THREE.Vector3(bottomBracket[0], bottomBracket[1] - 0.16, -0.1),
    new THREE.Vector3(bottomBracket[0], bottomBracket[1] + 0.16, -0.1),
  ]
  const chainGeometry = new THREE.BufferGeometry().setFromPoints(chainPoints)
  group.add(new THREE.Line(chainGeometry, new THREE.LineBasicMaterial({ color: '#95a4b6' })))

  // Glowing floor halo.
  const floorShadow = new THREE.Mesh(new THREE.RingGeometry(1.55, 2.05, 80), shadowMat)
  floorShadow.rotation.x = -Math.PI / 2
  floorShadow.position.y = 0.005
  group.add(floorShadow)

  function updateFit(nextSaddleHeight) {
    const offset = (nextSaddleHeight - 72.4) * 0.02
    saddleAssembly.position.y = 1.82 + offset
    updateTube(seatpost, seatTop, [-0.73 - offset * 0.25, 1.82 + offset, 0])
  }
  updateFit(saddleHeight)

  return { group, materials: { frameMaterial }, updateFit }
}

export function BikeCanvas({
  className = '',
  accent = '#0072CE',
  saddleHeight = 72.4,
  label = 'Interactive 3D road bike',
}) {
  const containerRef = useRef(null)
  const bikeRef = useRef(null)

  useEffect(() => {
    const bike = bikeRef.current
    if (!bike) return
    bike.materials.frameMaterial.color.set(accent)
    bike.updateFit(saddleHeight)
  }, [accent, saddleHeight])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let width = container.clientWidth
    let height = container.clientHeight
    if (!width || !height) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100)
    camera.position.set(0, 1.5, 7.6)
    camera.lookAt(0, 1.05, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.16
    renderer.outputColorSpace = THREE.SRGBColorSpace
    container.appendChild(renderer.domElement)

    const ambient = new THREE.HemisphereLight('#edf2f6', '#303944', 1.35)
    scene.add(ambient)
    const key = new THREE.DirectionalLight('#ffffff', 4.2)
    key.position.set(3.5, 6, 5)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.camera.near = 0.1
    key.shadow.camera.far = 20
    key.shadow.camera.left = -4
    key.shadow.camera.right = 4
    key.shadow.camera.top = 4
    key.shadow.camera.bottom = -2
    scene.add(key)
    const rim = new THREE.DirectionalLight('#c6d5e5', 2.2)
    rim.position.set(-4, 2.5, -3)
    scene.add(rim)
    const fill = new THREE.PointLight('#ffffff', 9, 9, 2)
    fill.position.set(2, 1.3, 3)
    scene.add(fill)

    const bike = buildBike(saddleHeight)
    bike.group.rotation.y = -0.4
    scene.add(bike.group)
    bikeRef.current = bike
    bike.materials.frameMaterial.color.set(accent)

    const state = {
      targetRotation: -0.4,
      baseRotation: -0.4,
      pointerY: 0,
      dragging: false,
      lastX: 0,
      visible: true,
    }
    const onPointerDown = (event) => {
      state.dragging = true
      state.lastX = event.clientX
      container.setPointerCapture?.(event.pointerId)
      container.classList.add('is-dragging')
    }
    const onPointerMove = (event) => {
      const rect = container.getBoundingClientRect()
      state.pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 2
      if (state.dragging) {
        state.baseRotation += (event.clientX - state.lastX) * 0.006
        state.lastX = event.clientX
      }
    }
    const onPointerUp = (event) => {
      state.dragging = false
      container.releasePointerCapture?.(event.pointerId)
      container.classList.remove('is-dragging')
    }
    container.addEventListener('pointerdown', onPointerDown)
    container.addEventListener('pointermove', onPointerMove)
    container.addEventListener('pointerup', onPointerUp)
    container.addEventListener('pointercancel', onPointerUp)
    container.addEventListener('pointerleave', onPointerUp)

    const io = new IntersectionObserver(([entry]) => {
      state.visible = entry.isIntersecting
    })
    io.observe(container)

    const resizeObserver = new ResizeObserver(() => {
      width = container.clientWidth
      height = container.clientHeight
      if (!width || !height) return
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
    })
    resizeObserver.observe(container)

    const clock = new THREE.Clock()
    let frame = 0
    const animate = () => {
      frame = requestAnimationFrame(animate)
      if (!state.visible) return
      const t = clock.getElapsedTime()
      bike.group.rotation.y += (state.baseRotation + Math.sin(t * 0.23) * 0.03 - bike.group.rotation.y) * 0.05
      bike.group.rotation.x += (state.pointerY * 0.02 - bike.group.rotation.x) * 0.04
      bike.group.position.y = Math.sin(t * 0.9) * 0.01
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(frame)
      io.disconnect()
      resizeObserver.disconnect()
      container.removeEventListener('pointerdown', onPointerDown)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerup', onPointerUp)
      container.removeEventListener('pointercancel', onPointerUp)
      container.removeEventListener('pointerleave', onPointerUp)
      bikeRef.current = null
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement)
      disposeScene(scene, renderer)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className={`canvas-scene bike-scene ${className}`}
      role="img"
      aria-label={label}
      tabIndex={0}
    />
  )
}

export function TwinOrb({ className = '' }) {
  return (
    <div className={`twin-orb ${className}`} aria-hidden="true">
      <span className="twin-orb-ring ring-one" />
      <span className="twin-orb-ring ring-two" />
      <span className="twin-orb-ring ring-three" />
      <span className="twin-orb-core" />
    </div>
  )
}
