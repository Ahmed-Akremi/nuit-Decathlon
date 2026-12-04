import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { applyHumanAppearance, buildHuman } from './HumanAvatar'
import { buildBike } from './BikeModel'
import { applyRealisticAppearance, createRealisticHuman } from './RealisticAvatar'

const defaultAppearance = {
  bodyType: 'male',
  topStyle: 'tee',
  topColor: '#101828',
  bottomStyle: 'shorts',
  bottomColor: '#3643BA',
  shoeColor: '#F5F7FA',
  sockColor: '#F7F7FF',
  height: 178,
  weight: 72,
  chest: 96,
}

// "Stop motion" (accessibility panel) or the OS reduced-motion setting freezes idle animation.
function motionStill() {
  return (
    document.documentElement.classList.contains('a11y-still') ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )
}

function disposeScene(scene, renderer) {
  scene.traverse((object) => {
    if (object.userData.shared) return
    if (object.geometry && !object.geometry.userData.shared) object.geometry.dispose()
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

function disposeObject(object) {
  object.traverse((child) => {
    if (child.userData.shared) return
    if (child.geometry && !child.geometry.userData.shared) child.geometry.dispose()
    if (child.material) {
      const materials = Array.isArray(child.material) ? child.material : [child.material]
      materials.forEach((material) => material.dispose())
    }
  })
}

function buildStage() {
  const group = new THREE.Group()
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
    new THREE.MeshBasicMaterial({ color: '#3643ba', transparent: true, opacity: 0.55 }),
  )
  platformRing.rotation.x = Math.PI / 2
  platformRing.position.y = 0.025
  group.add(platformRing)

  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.006, 6, 96),
    new THREE.MeshBasicMaterial({ color: '#3643ba', transparent: true, opacity: 0.22 }),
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
      new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? '#7f8bff' : '#93a4b8' }),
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
    new THREE.PointsMaterial({ color: '#a3aaeb', size: 0.018, transparent: true, opacity: 0.5 }),
  )
  group.add(particles)

  return { group, platformRing, orbitRing, dots, particles }
}

// Camera framings: "default" leaves room for the platform; "stage" lifts the
// figure so the feet stay clear of the caption overlay in compact try-on panels.
const AVATAR_VIEWS = {
  default: { fov: 32, position: [0.55, 1.85, 6.7], target: [0, 1.5, 0] },
  stage: { fov: 32, position: [0.6, 1.55, 7.9], target: [0, 1.28, 0] },
}

export function AvatarCanvas({
  appearance = defaultAppearance,
  className = '',
  label = 'Interactive 3D digital twin',
  view = 'default',
  realistic = false,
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
    avatarRef.current?.setAppearance(appearance)
  }, [appearance])

  // Camera presets (front, 3/4, side, back) chosen by the page.
  useEffect(() => {
    viewRotationRef.current = viewRotation
    const avatar = avatarRef.current
    if (avatar?.state && typeof viewRotation === 'number') avatar.state.targetRotation = viewRotation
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

    const framing = AVATAR_VIEWS[view] || AVATAR_VIEWS.default
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(framing.fov, width / height, 0.1, 100)
    camera.position.set(...framing.position)
    camera.lookAt(...framing.target)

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
    key.shadow.normalBias = 0.02
    scene.add(key)

    const rim = new THREE.DirectionalLight('#66b8ff', 2.9)
    rim.position.set(-3.5, 3, -2.5)
    scene.add(rim)

    const fill = new THREE.PointLight('#ffffff', 18, 8, 2)
    fill.position.set(-1, 1.2, 3)
    scene.add(fill)

    // Turntable = platform + figure, rotated together.
    const turntable = new THREE.Group()
    scene.add(turntable)
    const stage = buildStage()
    turntable.add(stage.group)

    let disposed = false
    const avatar = {
      human: null,
      wanted: null,
      swap(human) {
        if (this.human) {
          turntable.remove(this.human.root)
          this.human.mixer?.stopAllAction()
          disposeObject(this.human.root)
        }
        this.human = human
        turntable.add(human.root)
      },
      apply(next) {
        if (!this.human) return
        if (this.human.realistic) applyRealisticAppearance(this.human, next)
        else applyHumanAppearance(this.human, next, defaultAppearance)
      },
      setAppearance(next) {
        const bodyType = next.bodyType === 'female' ? 'female' : 'male'
        const key = `${realistic ? 'real' : 'gen'}-${bodyType}`
        if (this.wanted !== key) {
          this.wanted = key
          if (realistic) {
            container.classList.add('is-loading')
            createRealisticHuman(bodyType)
              .then((human) => {
                if (disposed || this.wanted !== key) return
                this.swap(human)
                this.apply(appearanceRef.current)
              })
              .catch((error) => {
                // Fall back to the generated mannequin if the model cannot load.
                console.warn('Realistic twin unavailable, using the generated mannequin.', error)
                if (disposed || this.wanted !== key) return
                this.swap(buildHuman(bodyType))
                this.apply(appearanceRef.current)
              })
              .finally(() => {
                if (!disposed && this.wanted === key) container.classList.remove('is-loading')
              })
          } else {
            this.swap(buildHuman(bodyType))
          }
        }
        this.apply(next)
      },
    }
    avatar.setAppearance(appearanceRef.current)
    avatarRef.current = avatar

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
      const delta = clock.getDelta()
      const still = motionStill()
      const t = still ? 0 : clock.elapsedTime
      if (autoRotateRef.current && !still) state.targetRotation += 0.007
      const idleRotation = autoRotateRef.current ? 0 : Math.sin(t * 0.22) * 0.08
      const human = avatar.human
      turntable.rotation.y += (state.targetRotation + idleRotation - turntable.rotation.y) * 0.045
      turntable.rotation.x += (state.pointerY * 0.018 - turntable.rotation.x) * 0.04
      if (human?.mixer) human.mixer.update(delta)
      if (human && !human.realistic) {
        human.body.position.y = Math.sin(t * 1.25) * 0.009
        human.head.rotation.y = state.pointerX * 0.07 + Math.sin(t * 0.5) * 0.035
        human.arms.forEach(({ root, elbow, side, spread }, i) => {
          // Breathing sway, always outward from the body.
          root.rotation.z = side * (spread + Math.sin(t * 0.9 + i * 0.8) * 0.015)
          elbow.rotation.x = -0.12 + Math.sin(t * 0.8 + i) * 0.02
        })
      }
      stage.platformRing.material.opacity = 0.42 + Math.sin(t * 1.4) * 0.12
      stage.orbitRing.rotation.z = t * 0.1
      stage.particles.rotation.y = t * 0.018
      stage.dots.forEach((dot, i) => {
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
      disposed = true
      avatarRef.current = null
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement)
      disposeScene(scene, renderer)
    }
  }, [view, realistic])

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

export function BikeCanvas({
  className = '',
  accent = '#3643BA',
  saddleHeight = 72.4,
  label = 'Interactive 3D road bike',
  variant = 'road',
}) {
  const containerRef = useRef(null)
  const bikeRef = useRef(null)
  // Bumped when a container that had no size at mount (hidden / revealing
  // section) finally gets one, so the scene is created then.
  const [sized, setSized] = useState(0)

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
    if (!width || !height) {
      const waitForSize = new ResizeObserver(() => {
        if (container.clientWidth && container.clientHeight) setSized((n) => n + 1)
      })
      waitForSize.observe(container)
      return () => waitForSize.disconnect()
    }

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
    renderer.toneMappingExposure = 1.0
    renderer.outputColorSpace = THREE.SRGBColorSpace
    container.appendChild(renderer.domElement)

    // Studio reflections for paint, alloy and rubber.
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTexture
    pmrem.dispose()

    // Soft contact shadow on an invisible floor.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.22 }))
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(floor)

    const ambient = new THREE.HemisphereLight('#edf2f6', '#303944', 0.55)
    scene.add(ambient)
    const key = new THREE.DirectionalLight('#ffffff', 2.6)
    key.position.set(1.5, 7, 3)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.radius = 4
    key.shadow.bias = -0.0004
    key.shadow.camera.near = 0.1
    key.shadow.camera.far = 20
    key.shadow.camera.left = -4
    key.shadow.camera.right = 4
    key.shadow.camera.top = 4
    key.shadow.camera.bottom = -2
    scene.add(key)
    const rim = new THREE.DirectionalLight('#c6d5e5', 1.4)
    rim.position.set(-4, 2.5, -3)
    scene.add(rim)
    const fill = new THREE.PointLight('#ffffff', 3, 9, 2)
    fill.position.set(2, 1.3, 3)
    scene.add(fill)

    const bike = buildBike(saddleHeight, { gravel: variant === 'gravel' })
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
      const t = motionStill() ? 0 : clock.getElapsedTime()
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
      envTexture.dispose()
      disposeScene(scene, renderer)
    }
  }, [variant, sized])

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
