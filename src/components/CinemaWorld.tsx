'use client'

import { useEffect, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'

export type WorldMood = 'dusk' | 'sumi' | 'celadon'

export interface CameraTelemetry {
  zoom: number
  focalMm: number
  actLabel: string
  blur: number
}

interface CinemaWorldProps {
  mood: WorldMood
  progressRef: MutableRefObject<number>
  velocityRef?: MutableRefObject<number>
  warpRef?: MutableRefObject<number>
  telemetryRef?: MutableRefObject<CameraTelemetry>
  mode?: 'cinema' | 'reading' | 'article'
}

const ART_PATHS: Record<WorldMood, string> = {
  dusk: '/art/sword-dark.jpg',
  sumi: '/art/sword-frost.jpg',
  celadon: '/art/sword-paper.jpg'
}

const BG_HEX: Record<WorldMood, string> = {
  dusk: '#08090d',
  sumi: '#f2f4f7',
  celadon: '#f8f5ee'
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform float uMix;
  uniform vec2 uResolution;
  uniform vec2 uImageAspect; // (imgW / imgH, 1.0)
  uniform float uTime;
  uniform float uZoom;
  uniform vec2 uPan;
  uniform float uBlur;
  uniform float uChromatic;
  uniform float uDive;
  uniform float uMoodDark;   // 1.0 for dusk, 0.0 for light moods
  uniform vec2 uMouse;       // normalized 0..1
  uniform vec2 uMouseVel;    // smoothed velocity
  uniform vec2 uShockPos;    // normalized 0..1
  uniform float uShockTime;  // seconds since click (large if inactive)
  uniform float uReadingMode;

  // Compact value noise + FBM for subtle living ink/smoke breathing
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  // Divergence-free 2D Curl Noise (旋度噪声流场) for organic ink/vapor vortex drift
  vec2 curlNoise(vec2 p) {
    float eps = 0.08;
    float n1 = fbm(p + vec2(0.0, eps));
    float n2 = fbm(p - vec2(0.0, eps));
    float n3 = fbm(p + vec2(eps, 0.0));
    float n4 = fbm(p - vec2(eps, 0.0));
    float dndy = (n1 - n2) / (2.0 * eps);
    float dndx = (n3 - n4) / (2.0 * eps);
    return vec2(dndy, -dndx);
  }

  // Signed Distance Field (SDF) for optical pointer aura ring
  float sdCircle(vec2 p, float r) {
    return length(p) - r;
  }

  // Cover-fit UV preserving 16:9 artwork aspect ratio on any viewport
  vec2 getCoverUv(vec2 uv, float zoom, vec2 pan) {
    float screenAspect = uResolution.x / max(uResolution.y, 1.0);
    float imgAspect = uImageAspect.x;
    vec2 centered = uv - 0.5;
    if (screenAspect > imgAspect) {
      centered.y *= imgAspect / screenAspect;
    } else {
      centered.x *= screenAspect / imgAspect;
    }
    centered = centered / max(zoom, 0.5) + pan;
    return clamp(centered + 0.5, vec2(0.002), vec2(0.998));
  }

  vec3 sampleBlended(vec2 uv) {
    vec3 a = texture2D(uTexA, uv).rgb;
    vec3 b = texture2D(uTexB, uv).rgb;
    return mix(a, b, uMix);
  }

  float getDepthWeight(vec3 col) {
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    // In dark mood, luminous sword-qi fibers are foreground (high depth).
    // In light moods, rich dark ink strokes & cinnabar/frost highlights stand forward.
    return mix(1.0 - lum, lum, uMoodDark);
  }

  // 12-tap Golden-Angle Optical Bokeh Blur
  vec3 sampleOpticalBokeh(vec2 uv, float radius) {
    if (radius < 0.0005) {
      return sampleBlended(uv);
    }
    vec2 aspectScale = vec2(uResolution.y / max(uResolution.x, 1.0), 1.0);
    vec3 acc = sampleBlended(uv) * 1.4;
    float total = 1.4;
    const float GOLDEN_ANGLE = 2.39996323;
    for (int i = 1; i <= 12; i++) {
      float fi = float(i);
      float r = sqrt(fi / 12.0) * radius;
      float theta = fi * GOLDEN_ANGLE;
      vec2 offset = vec2(cos(theta), sin(theta)) * r * aspectScale;
      float w = 1.0 - 0.35 * (fi / 12.0);
      acc += sampleBlended(clamp(uv + offset, vec2(0.002), vec2(0.998))) * w;
      total += w;
    }
    return acc / total;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);

    // 1. Base cover UV with camera dolly zoom & pan
    vec2 baseUv = getCoverUv(uv, uZoom, uPan);

    // 2. Luminance-driven 2.5D depth parallax (foreground qi fibers shift closer to lens)
    vec3 probeCol = sampleBlended(baseUv);
    float depth = getDepthWeight(probeCol);
    vec2 mouseOffset = (uMouse - 0.5) * 2.0;
    vec2 parallax = mouseOffset * (0.008 + depth * 0.022) * (1.0 - uReadingMode * 0.55);

    // 3. Divergence-free Curl Noise atmospheric vortex drift (perceptible living ink flow)
    vec2 curl = curlNoise(baseUv * 3.0 + vec2(uTime * 0.048, -uTime * 0.036));
    vec2 inkDrift = curl * (0.0055 + depth * 0.0082) * (1.0 - uReadingMode * 0.45);

    // 4. Tactile cursor optical lens / SDF Fresnel rim + fluid-air displacement
    vec2 toMouse = uv - uMouse;
    vec2 toMouseAspect = vec2(toMouse.x * aspect, toMouse.y);
    float mDist = length(toMouseAspect);
    float mInfluence = exp(-mDist * mDist * 14.0);
    float mouseSpeed = clamp(length(uMouseVel), 0.0, 1.6);
    float sdfRing = abs(sdCircle(toMouseAspect, 0.088 + mouseSpeed * 0.045));
    float fresnelRim = exp(-sdfRing * 62.0) * (0.28 + smoothstep(0.015, 0.32, mouseSpeed) * 0.72) * (1.0 - uReadingMode * 0.65);
    vec2 mouseRipple = -uMouseVel * mInfluence * 0.2 + normalize(toMouseAspect + 1e-4) * sin(mDist * 20.0 - uTime * 3.8) * mInfluence * 0.0038;

    // 5. Click Refractive Optical Shockwave Ring (crisp film-VFX light refraction)
    vec2 toShock = uv - uShockPos;
    vec2 toShockAspect = vec2(toShock.x * aspect, toShock.y);
    float sDist = length(toShockAspect);
    float waveRadius = uShockTime * 0.86;
    float ringDelta = sDist - waveRadius;
    float ringEnv = exp(-ringDelta * ringDelta * 125.0) * exp(-uShockTime * 1.85) * step(0.0, uShockTime) * step(uShockTime, 2.0);
    vec2 shockDisplace = normalize(toShockAspect + 1e-4) * ringEnv * 0.044 * sin(ringDelta * 42.0);

    vec2 finalUv = clamp(baseUv - parallax + inkDrift + mouseRipple + shockDisplace, vec2(0.002), vec2(0.998));

    // 6. Anamorphic Optical Chromatic Dispersion (edges + scroll velocity + click shockwave + article dive)
    vec2 fromCenter = uv - 0.5;
    float radial = length(fromCenter);
    float caAmount = uChromatic * (0.0035 + radial * 0.013) + ringEnv * 0.018 + uDive * radial * 0.025;

    vec3 color;
    if (caAmount > 0.0006) {
      vec2 caDir = normalize(fromCenter + 1e-4) * caAmount;
      float r = sampleOpticalBokeh(clamp(finalUv + caDir, vec2(0.002), vec2(0.998)), uBlur).r;
      float g = sampleOpticalBokeh(finalUv, uBlur).g;
      float b = sampleOpticalBokeh(clamp(finalUv - caDir, vec2(0.002), vec2(0.998)), uBlur).b;
      color = vec3(r, g, b);
    } else {
      color = sampleOpticalBokeh(finalUv, uBlur);
    }

    // 7. Selective Bloom Threshold + Subsurface Scatter Tint + SDF Fresnel Rim Highlight
    float colLum = dot(color, vec3(0.299, 0.587, 0.114));
    float bloomMask = smoothstep(0.66, 1.0, colLum) * uMoodDark;
    vec3 sssTint = vec3(0.98, 0.62, 0.30);
    color += sssTint * bloomMask * 0.26;

    // 7b. Tyndall Volumetric Light Shafts (丁达尔效应 — 135° top-left locked light axis)
    float diagCoord = (uv.x * 0.78 + (1.0 - uv.y) * 0.62);
    float rayWave = fbm(vec2(diagCoord * 6.5 - uTime * 0.045, uTime * 0.03));
    float rayMask = smoothstep(0.46, 0.82, rayWave) * smoothstep(1.25, 0.05, uv.x + (1.0 - uv.y)) * (1.0 - uReadingMode * 0.5);
    vec3 rayColor = mix(vec3(0.98, 0.95, 0.88), vec3(0.96, 0.70, 0.42), uMoodDark);
    color += rayColor * rayMask * (uMoodDark > 0.5 ? 0.075 : 0.045);

    // 7c. Optical Caustics (焦散光斑) around pointer & Anamorphic Horizontal Lens Flare (变形宽银幕眩光)
    float causticPattern = pow(max(0.0, sin(mDist * 34.0 - uTime * 2.4) * cos(atan(toMouseAspect.y, toMouseAspect.x) * 5.0 + uTime * 0.8)), 3.0);
    float causticGlow = causticPattern * mInfluence * (0.22 + mouseSpeed * 0.35) * (1.0 - uReadingMode * 0.6);
    float anamorphicFlare = exp(-abs(toShock.y) * 52.0) * exp(-abs(toShock.x) * 2.4) * exp(-uShockTime * 2.6) * step(0.0, uShockTime) * step(uShockTime, 1.4);
    vec3 flareColor = mix(vec3(0.28, 0.54, 0.96), vec3(0.48, 0.76, 1.0), uMoodDark);
    color += flareColor * anamorphicFlare * 0.42;

    // 7d. Cinema Teal-Orange Split Toning (青橙分离) in dark mood
    if (uMoodDark > 0.5) {
      vec3 shadowTeal = vec3(0.015, 0.032, 0.048) * (1.0 - colLum);
      vec3 highAmber = vec3(0.032, 0.018, 0.005) * colLum;
      color += shadowTeal + highAmber;
    }

    float crestGlow = ringEnv * 0.32 + mInfluence * mouseSpeed * 0.65 + fresnelRim * 0.42 + causticGlow;
    color += mix(vec3(0.08, 0.10, 0.14), vec3(0.98, 0.84, 0.66), uMoodDark) * crestGlow;

    // 8. Cinema vignette & reading-mode calm veil
    float vig = smoothstep(1.08, 0.24, radial);
    if (uMoodDark > 0.5) {
      color *= mix(0.62, 1.04, vig);
      // Subtle lower-left readability gradient for Act I hero typography
      float heroScrim = smoothstep(0.55, 0.0, uv.x) * smoothstep(0.52, 0.0, uv.y);
      color *= (1.0 - heroScrim * 0.28);
      // Gentle atmospheric dim when blurred behind Notion cards
      color = mix(color, vec3(0.035, 0.04, 0.055), clamp(uBlur * 11.0, 0.0, 0.34));
    } else {
      // Soft luminous gallery framing on paper/frost plates
      vec3 paperTint = mix(vec3(0.97, 0.96, 0.93), vec3(0.95, 0.96, 0.98), 0.5);
      color = mix(color, paperTint, clamp(uBlur * 14.0, 0.0, 0.42));
      color *= mix(0.95, 1.01, vig);
    }

    // 9. Article-entry Optical Lens Dive bloom
    if (uDive > 0.001) {
      vec3 diveTint = uMoodDark > 0.5 ? vec3(0.05, 0.055, 0.075) : vec3(0.97, 0.96, 0.94);
      color = mix(color, diveTint, smoothstep(0.35, 1.0, uDive) * 0.65);
    }

    // 10. Micro film grain for cinema texture
    float grain = (hash(uv * uResolution + fract(uTime * 17.3)) - 0.5) * 0.018;
    color += grain;

    gl_FragColor = vec4(color, 1.0);
  }
`

export default function CinemaWorld({
  mood,
  progressRef,
  velocityRef,
  warpRef,
  telemetryRef,
  mode = 'cinema'
}: CinemaWorldProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const moodRef = useRef<WorldMood>(mood)
  const texturesRef = useRef<Partial<Record<WorldMood, THREE.Texture>>>({})
  const materialRef = useRef<THREE.ShaderMaterial | null>(null)
  const crossfadeRef = useRef<{ active: boolean; progress: number; targetMood: WorldMood }>({
    active: false,
    progress: 1,
    targetMood: mood
  })

  // Trigger smooth GPU cross-dissolve whenever mood changes
  useEffect(() => {
    const prevMood = moodRef.current
    moodRef.current = mood
    const mat = materialRef.current
    const targetTex = texturesRef.current[mood]
    if (!mat || !targetTex) return

    if (prevMood !== mood) {
      mat.uniforms.uTexA.value = mat.uniforms.uTexB.value || targetTex
      mat.uniforms.uTexB.value = targetTex
      mat.uniforms.uMix.value = 0
      crossfadeRef.current = { active: true, progress: 0, targetMood: mood }
    }
  }, [mood])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let width = window.innerWidth
    let height = window.innerHeight

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance'
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height)
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

    // 1x1 fallback texture while JPEGs load
    const fallbackData = new Uint8Array([12, 13, 18, 255])
    const fallbackTex = new THREE.DataTexture(fallbackData, 1, 1, THREE.RGBAFormat)
    fallbackTex.needsUpdate = true

    const isReading = mode === 'reading' || mode === 'article'

    const uniforms = {
      uTexA: { value: fallbackTex as THREE.Texture },
      uTexB: { value: fallbackTex as THREE.Texture },
      uMix: { value: 1.0 },
      uResolution: { value: new THREE.Vector2(width, height) },
      uImageAspect: { value: new THREE.Vector2(16 / 9, 1) },
      uTime: { value: 0 },
      uZoom: { value: isReading ? 1.14 : 1.03 },
      uPan: { value: new THREE.Vector2(0, 0) },
      uBlur: { value: isReading ? 0.022 : 0.0 },
      uChromatic: { value: 0.0 },
      uDive: { value: 0.0 },
      uMoodDark: { value: moodRef.current === 'dusk' ? 1.0 : 0.0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uMouseVel: { value: new THREE.Vector2(0, 0) },
      uShockPos: { value: new THREE.Vector2(0.5, 0.5) },
      uShockTime: { value: 10.0 },
      uReadingMode: { value: isReading ? 1.0 : 0.0 }
    }

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthWrite: false,
      depthTest: false
    })
    materialRef.current = material

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
    scene.add(quad)

    // Preload all 3 bespoke fine-art sword-qi plates
    const loader = new THREE.TextureLoader()
    ;(Object.keys(ART_PATHS) as WorldMood[]).forEach((m) => {
      loader.load(ART_PATHS[m], (tex) => {
        tex.minFilter = THREE.LinearFilter
        tex.magFilter = THREE.LinearFilter
        tex.generateMipmaps = false
        tex.wrapS = THREE.ClampToEdgeWrapping
        tex.wrapT = THREE.ClampToEdgeWrapping
        tex.colorSpace = THREE.NoColorSpace
        texturesRef.current[m] = tex

        if (m === moodRef.current) {
          uniforms.uTexA.value = tex
          uniforms.uTexB.value = tex
          uniforms.uMix.value = 1.0
          if (tex.image?.width && tex.image?.height) {
            uniforms.uImageAspect.value.set(tex.image.width / tex.image.height, 1)
          }
        }
      })
    })

    // Smooth pointer & shockwave tracking
    const targetMouse = { x: 0.5, y: 0.5 }
    const smoothMouse = { x: 0.5, y: 0.5 }
    const smoothVel = { x: 0, y: 0 }
    let shockElapsed = 10.0

    const onPointerMove = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(width, 1)
      const ny = 1.0 - e.clientY / Math.max(height, 1)
      targetMouse.x = nx
      targetMouse.y = ny
    }

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (target && target.closest('button, a, input, textarea')) return
      const nx = e.clientX / Math.max(width, 1)
      const ny = 1.0 - e.clientY / Math.max(height, 1)
      uniforms.uShockPos.value.set(nx, ny)
      shockElapsed = 0.0
    }

    const onResize = () => {
      width = window.innerWidth
      height = window.innerHeight
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.setSize(width, height)
      uniforms.uResolution.value.set(width, height)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('resize', onResize)

    // Smooth camera state
    let curZoom = isReading ? 1.14 : 1.03
    let curPanX = 0
    let curPanY = 0
    let curBlur = isReading ? 0.022 : 0
    let curChromatic = 0
    let curDive = 0
    let curMoodDark = moodRef.current === 'dusk' ? 1.0 : 0.0

    const smoothstep = (edge0: number, edge1: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(edge1 - edge0, 1e-5)))
      return t * t * (3 - 2 * t)
    }

    let prevNow = performance.now()
    let rafId = 0

    const animate = (now: number) => {
      const dt = Math.min((now - prevNow) / 1000, 0.05)
      prevNow = now
      uniforms.uTime.value += dt

      // Advance shockwave
      if (shockElapsed < 3.0) {
        shockElapsed += dt
      }
      uniforms.uShockTime.value = shockElapsed

      // Advance mood crossfade
      if (crossfadeRef.current.active) {
        crossfadeRef.current.progress = Math.min(1, crossfadeRef.current.progress + dt * 1.35)
        const eased =
          crossfadeRef.current.progress *
          crossfadeRef.current.progress *
          (3 - 2 * crossfadeRef.current.progress)
        uniforms.uMix.value = eased
        if (crossfadeRef.current.progress >= 1) {
          crossfadeRef.current.active = false
        }
      }

      const targetDark = moodRef.current === 'dusk' ? 1.0 : 0.0
      curMoodDark += (targetDark - curMoodDark) * Math.min(1, dt * 4.5)
      uniforms.uMoodDark.value = curMoodDark

      // Smooth pointer + velocity
      const prevMx = smoothMouse.x
      const prevMy = smoothMouse.y
      smoothMouse.x += (targetMouse.x - smoothMouse.x) * Math.min(1, dt * 7.5)
      smoothMouse.y += (targetMouse.y - smoothMouse.y) * Math.min(1, dt * 7.5)
      const instVx = (smoothMouse.x - prevMx) / Math.max(dt, 0.008)
      const instVy = (smoothMouse.y - prevMy) / Math.max(dt, 0.008)
      smoothVel.x += (Math.max(-1.2, Math.min(1.2, instVx * 0.28)) - smoothVel.x) * Math.min(1, dt * 8)
      smoothVel.y += (Math.max(-1.2, Math.min(1.2, instVy * 0.28)) - smoothVel.y) * Math.min(1, dt * 8)
      uniforms.uMouse.value.set(smoothMouse.x, smoothMouse.y)
      uniforms.uMouseVel.value.set(smoothVel.x, smoothVel.y)

      // Multi-Act Cinema Camera Push / Pull / Rack-Focus Choreography
      const p = progressRef.current || 0
      const vel = velocityRef?.current || 0
      const targetDive = warpRef?.current || 0

      let targetZoom = 1.03
      let targetPanX = 0
      let targetPanY = 0
      let targetBlur = 0
      let actLabel = '远景定场'

      const breath = Math.sin(uniforms.uTime.value * 0.42) * 0.014

      if (isReading) {
        targetZoom = 1.14 + p * 0.14 + breath
        targetPanX = (p - 0.5) * 0.06
        targetPanY = (0.5 - p) * 0.03
        targetBlur = 0.024
        actLabel = '沉浸阅读'
      } else {
        // Act I (0 -> 0.16): Establishing Wide
        // Act II (0.16 -> 0.40): Dramatic Dolly-In Push into the luminous sword-qi core
        // Act III (0.40 -> 0.58): Graceful Pull-Back + Optical Rack-Focus Bokeh for Notion Archive
        // Act IV (0.58 -> 1.00): Gentle drifting telephoto sweep while reading articles
        const pushIn = smoothstep(0.05, 0.32, p)
        const pullBack = smoothstep(0.34, 0.56, p)
        const driftTail = smoothstep(0.56, 1.0, p)

        targetZoom =
          1.03 +
          pushIn * 0.58 -
          pullBack * 0.44 +
          driftTail * 0.14 +
          breath +
          Math.min(0.08, Math.abs(vel) * 0.0018)

        targetPanX =
          pushIn * 0.058 -
          pullBack * 0.042 +
          (driftTail - 0.5) * 0.055

        targetPanY =
          pushIn * -0.028 +
          pullBack * 0.032 -
          driftTail * 0.025

        targetBlur = pullBack * 0.022 + driftTail * 0.005

        if (p < 0.12) actLabel = '远景定场'
        else if (p < 0.36) actLabel = '推镜入剑'
        else if (p < 0.56) actLabel = '拉远移焦'
        else actLabel = '漫游展卷'
      }

      // Article-click Optical Lens Dive
      curDive += (targetDive - curDive) * Math.min(1, dt * 6.5)
      targetZoom += curDive * 0.62
      targetBlur += curDive * 0.018

      const speedChromatic = Math.min(1.0, Math.abs(vel) / 36)
      const targetChromatic = speedChromatic * 0.72 + curDive * 1.15

      // Cinema-damped lens inertia
      const lerpFactor = Math.min(1, dt * 5.2)
      curZoom += (targetZoom - curZoom) * lerpFactor
      curPanX += (targetPanX - curPanX) * lerpFactor
      curPanY += (targetPanY - curPanY) * lerpFactor
      curBlur += (targetBlur - curBlur) * lerpFactor
      curChromatic += (targetChromatic - curChromatic) * Math.min(1, dt * 7.0)

      uniforms.uZoom.value = curZoom
      uniforms.uPan.value.set(curPanX, curPanY)
      uniforms.uBlur.value = curBlur
      uniforms.uChromatic.value = curChromatic
      uniforms.uDive.value = curDive

      if (telemetryRef) {
        telemetryRef.current = {
          zoom: curZoom,
          focalMm: Math.round(24 + (curZoom - 1.0) * 95),
          actLabel: curDive > 0.12 ? '镜头入篇' : actLabel,
          blur: curBlur
        }
      }

      renderer.render(scene, camera)
      rafId = requestAnimationFrame(animate)
    }

    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('resize', onResize)
      quad.geometry.dispose()
      material.dispose()
      fallbackTex.dispose()
      Object.values(texturesRef.current).forEach((t) => t?.dispose())
      texturesRef.current = {}
      renderer.dispose()
    }
  }, [mode, progressRef, velocityRef, warpRef, telemetryRef])

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-0 pointer-events-none transition-colors duration-700"
      style={{ backgroundColor: BG_HEX[mood] }}
      aria-hidden="true"
    />
  )
}
