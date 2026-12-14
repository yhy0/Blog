import * as THREE from 'three'
import type { BlogPost } from '@/lib/notion'

export type WorldMood = 'celadon' | 'sumi' | 'dusk'

export interface MoodPalette {
  skyTop: THREE.Color
  skyHorizon: THREE.Color
  sun: THREE.Color
  fog: THREE.Color
  mountainLow: THREE.Color
  mountainMid: THREE.Color
  mountainHigh: THREE.Color
  inkRim: THREE.Color
  waterDeep: THREE.Color
  waterSpec: THREE.Color
  godRay: THREE.Color
  particleA: THREE.Color
  particleB: THREE.Color
  accent: THREE.Color
  isDark: boolean
}

export function getPalette(mood: WorldMood): MoodPalette {
  if (mood === 'dusk') {
    return {
      skyTop: new THREE.Color('#13090a'),
      skyHorizon: new THREE.Color('#c8733b'),
      sun: new THREE.Color('#ffe2a8'),
      fog: new THREE.Color('#3b1c15'),
      mountainLow: new THREE.Color('#381a14'),
      mountainMid: new THREE.Color('#7c3e24'),
      mountainHigh: new THREE.Color('#1e0f0c'),
      inkRim: new THREE.Color('#f4b468'),
      waterDeep: new THREE.Color('#22110e'),
      waterSpec: new THREE.Color('#ffd898'),
      godRay: new THREE.Color('#ffbe73'),
      particleA: new THREE.Color('#ffd996'),
      particleB: new THREE.Color('#f08a4b'),
      accent: new THREE.Color('#f09c52'),
      isDark: true
    }
  }
  if (mood === 'sumi') {
    return {
      skyTop: new THREE.Color('#c6cecd'),
      skyHorizon: new THREE.Color('#f5f3ec'),
      sun: new THREE.Color('#ffffff'),
      fog: new THREE.Color('#e8e6de'),
      mountainLow: new THREE.Color('#e2e0d8'),
      mountainMid: new THREE.Color('#5a6a6c'),
      mountainHigh: new THREE.Color('#182124'),
      inkRim: new THREE.Color('#0c1113'),
      waterDeep: new THREE.Color('#bcc4c3'),
      waterSpec: new THREE.Color('#ffffff'),
      godRay: new THREE.Color('#ffffff'),
      particleA: new THREE.Color('#263236'),
      particleB: new THREE.Color('#b53024'),
      accent: new THREE.Color('#b53024'),
      isDark: false
    }
  }
  return {
    skyTop: new THREE.Color('#7aa9ae'),
    skyHorizon: new THREE.Color('#faf3de'),
    sun: new THREE.Color('#fff7d6'),
    fog: new THREE.Color('#ebe6d4'),
    mountainLow: new THREE.Color('#e3dfc9'),
    mountainMid: new THREE.Color('#4a8086'),
    mountainHigh: new THREE.Color('#143c39'),
    inkRim: new THREE.Color('#0c2927'),
    waterDeep: new THREE.Color('#8db3b0'),
    waterSpec: new THREE.Color('#fff9df'),
    godRay: new THREE.Color('#fff5cc'),
    particleA: new THREE.Color('#fff7d4'),
    particleB: new THREE.Color('#3b7a7c'),
    accent: new THREE.Color('#ad3923'),
    isDark: false
  }
}

// Sculpt a grand winding Song-dynasty river canyon with towering ridged peaks
export function canyonHeight(x: number, z: number): number {
  const riverCurve = Math.sin(z * 0.032) * 14 + Math.cos(z * 0.017) * 8
  const distFromRiver = Math.abs(x - riverCurve)
  const valleyMask = THREE.MathUtils.smoothstep(distFromRiver, 9, 44)

  const n1 = 1.0 - Math.abs(Math.sin(x * 0.048 + z * 0.031) * Math.cos(z * 0.042 - x * 0.025))
  const n2 = 1.0 - Math.abs(Math.sin(x * 0.11 - z * 0.085) * Math.sin(z * 0.095 + x * 0.06))
  const n3 = Math.sin(x * 0.24 + z * 0.21) * 0.5 + 0.5

  const ridge = Math.pow(n1, 1.8) * 32 + Math.pow(n2, 2.1) * 13 + n3 * 3.5
  const farPeakWall = THREE.MathUtils.smoothstep(-z, 82, 128) * (18 + Math.pow(n1, 1.5) * 24)

  return Math.max(-3.5, valleyMask * ridge + farPeakWall - 2.6)
}

// Crisp high-DPI floating 3D Ink-Glass Stele texture for a real Notion post
export function createSteleTexture(post: BlogPost, mood: WorldMood): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 680
  const g = c.getContext('2d')!
  const isDusk = mood === 'dusk'

  const grad = g.createLinearGradient(0, 0, 512, 680)
  if (isDusk) {
    grad.addColorStop(0, 'rgba(34, 19, 15, 0.92)')
    grad.addColorStop(1, 'rgba(18, 10, 9, 0.86)')
  } else {
    grad.addColorStop(0, 'rgba(252, 249, 240, 0.94)')
    grad.addColorStop(1, 'rgba(238, 234, 220, 0.88)')
  }
  g.fillStyle = grad
  g.fillRect(0, 0, 512, 680)

  g.strokeStyle = isDusk ? 'rgba(244, 180, 104, 0.52)' : 'rgba(21, 61, 57, 0.35)'
  g.lineWidth = 2
  g.strokeRect(20, 20, 472, 640)

  const accent = isDusk ? '#f09c52' : '#ad3923'
  g.fillStyle = accent
  g.fillRect(48, 56, 36, 3)
  g.font = '600 24px "Songti SC", "PingFang SC", serif'
  g.fillText(post.category || '文章', 96, 66)

  g.fillStyle = isDusk ? 'rgba(246, 234, 214, 0.65)' : 'rgba(21, 61, 57, 0.6)'
  g.font = '500 20px monospace'
  g.fillText(post.date || '', 48, 114)

  g.fillStyle = isDusk ? '#fff8eb' : '#0f2c29'
  g.font = '800 38px "Songti SC", "STSong", serif'
  const lines: string[] = []
  let cur = ''
  for (const ch of Array.from(post.title)) {
    if (g.measureText(cur + ch).width > 406) {
      lines.push(cur)
      cur = ch
      if (lines.length >= 4) break
    } else {
      cur += ch
    }
  }
  if (cur && lines.length < 4) lines.push(cur)
  lines.forEach((line, idx) => g.fillText(line, 48, 205 + idx * 58))

  if (post.summary) {
    g.fillStyle = isDusk ? 'rgba(218, 198, 172, 0.78)' : 'rgba(65, 86, 82, 0.82)'
    g.font = '400 22px "PingFang SC", sans-serif'
    const sLines: string[] = []
    let sCur = ''
    for (const ch of Array.from(post.summary)) {
      if (g.measureText(sCur + ch).width > 406) {
        sLines.push(sCur)
        sCur = ch
        if (sLines.length >= 3) break
      } else {
        sCur += ch
      }
    }
    if (sCur && sLines.length < 3) sLines.push(sCur)
    sLines.forEach((line, idx) => g.fillText(line, 48, 468 + idx * 34))
  }

  g.fillStyle = accent
  g.font = '600 22px "Songti SC", serif'
  g.fillText('点击入卷 ↗', 48, 622)

  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 4
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export const SKY_VERT = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const SKY_FRAG = `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uSunCol;
  uniform vec3 uSunDir;
  uniform float uBurst;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y * 1.45 + 0.12, 0.0, 1.0);
    vec3 col = mix(uHorizon, uTop, pow(h, 0.72));
    float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
    col += uSunCol * pow(sunDot, 14.0) * (0.48 + uBurst * 0.55);
    float disc = smoothstep(0.9962, 0.9982, sunDot);
    col = mix(col, uSunCol * 1.3, disc * 0.9);
    float horz = exp(-abs(d.y - uSunDir.y) * 58.0) * pow(sunDot, 4.0);
    col += uSunCol * horz * (0.34 + uBurst * 0.65);
    gl_FragColor = vec4(col, 1.0);
  }
`

export const TERRAIN_VERT = `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

export const TERRAIN_FRAG = `
  uniform vec3 uLow;
  uniform vec3 uMid;
  uniform vec3 uHigh;
  uniform vec3 uInkRim;
  uniform vec3 uFog;
  uniform vec3 uSunCol;
  uniform vec3 uSunDir;
  uniform vec3 uAccent;
  uniform float uTime;
  uniform float uBurst;
  uniform vec3 uWaveOrigin;
  uniform float uWaveRadius;
  varying vec3 vWorldPos;
  varying vec3 vNormal;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    float h = clamp((vWorldPos.y + 1.0) / 34.0, 0.0, 1.0);
    float grain = hash(floor(vWorldPos.xz * 2.2)) * 0.06;
    vec3 baseCol = mix(uLow, uMid, smoothstep(0.05, 0.48, h + grain));
    baseCol = mix(baseCol, uHigh, smoothstep(0.45, 0.92, h));

    float ndl = max(dot(N, L), 0.0);
    float cloudBand = sin(vWorldPos.x * 0.045 + uTime * 0.28 + sin(vWorldPos.z * 0.03) * 1.4);
    float cloudShadow = mix(0.84, 1.08, smoothstep(-0.4, 0.6, cloudBand));
    baseCol *= (0.76 + ndl * 0.44) * cloudShadow;

    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.7);
    baseCol = mix(baseCol, uInkRim, fresnel * 0.46);

    float backLight = pow(max(dot(V, -L), 0.0), 3.0) * fresnel;
    baseCol += uSunCol * backLight * (0.28 + uBurst * 0.55);

    if (uWaveRadius > 0.0) {
      float dWave = length(vWorldPos.xz - uWaveOrigin.xz);
      float ring = exp(-pow((dWave - uWaveRadius) * 0.22, 2.0));
      baseCol += mix(uSunCol, uAccent, 0.35) * ring * 0.72;
    }

    float valleyMist = exp(-max(vWorldPos.y, 0.0) * 0.14) * (0.68 - uBurst * 0.35);
    float dist = length(cameraPosition - vWorldPos);
    float distFog = 1.0 - exp(-dist * 0.0115);
    float totalFog = clamp(max(valleyMist * 0.58, distFog), 0.0, 0.95);
    gl_FragColor = vec4(mix(baseCol, uFog, totalFog), 1.0);
  }
`

export const WATER_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

export const WATER_FRAG = `
  uniform vec3 uDeep;
  uniform vec3 uSky;
  uniform vec3 uSpec;
  uniform vec3 uFog;
  uniform vec3 uAccent;
  uniform vec3 uSunDir;
  uniform float uTime;
  uniform float uBurst;
  uniform vec3 uRipplePos;
  uniform float uRippleTime;
  varying vec3 vWorldPos;

  void main() {
    vec2 p = vWorldPos.xz;
    float w1 = sin(p.x * 0.45 + uTime * 1.15) * cos(p.y * 0.35 - uTime * 0.85);
    float w2 = sin(p.x * 1.15 - p.y * 0.9 + uTime * 1.7) * 0.45;
    vec3 N = normalize(vec3((w1 + w2) * 0.08, 1.0, (w1 - w2) * 0.08));

    float rippleGlow = 0.0;
    if (uRippleTime < 2.2) {
      float d = length(p - uRipplePos.xz);
      float rad = uRippleTime * 18.0;
      float ring = sin((d - rad) * 1.8) * exp(-abs(d - rad) * 0.35) * (1.0 - uRippleTime / 2.2);
      N.x += ring * 0.22;
      N.z += ring * 0.22;
      rippleGlow = max(0.0, ring) * 0.65;
    }

    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);

    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
    vec3 col = mix(uDeep, uSky, 0.35 + fresnel * 0.58);

    float spec = pow(max(dot(N, H), 0.0), 96.0);
    float broadSpec = pow(max(dot(N, H), 0.0), 16.0);
    col += uSpec * (spec * 1.35 + broadSpec * (0.28 + uBurst * 0.45));
    col += uAccent * rippleGlow * 0.5;

    float dist = length(cameraPosition - vWorldPos);
    float fogAmt = 1.0 - exp(-dist * 0.012);
    gl_FragColor = vec4(mix(col, uFog, clamp(fogAmt, 0.0, 0.94)), 0.94);
  }
`

export const GODRAY_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const GODRAY_FRAG = `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uBurst;
  varying vec2 vUv;
  void main() {
    float edgeX = sin(vUv.x * 3.14159265);
    float fadeY = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
    float streak = 0.65 + 0.35 * sin(vUv.x * 14.0 + uTime * 0.7);
    float alpha = pow(edgeX, 1.8) * fadeY * streak * (0.09 + uBurst * 0.22);
    gl_FragColor = vec4(uColor, alpha);
  }
`

export const ASTRO_VERT = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mv.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }
`

export const ASTRO_FRAG = `
  uniform vec3 uBase;
  uniform vec3 uGlow;
  uniform vec3 uAccent;
  uniform float uBurst;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float f = pow(1.0 - abs(dot(N, V)), 2.2);
    vec3 col = mix(uBase, uGlow, f * 0.85);
    col += uAccent * pow(f, 3.0) * (0.45 + uBurst * 0.9);
    gl_FragColor = vec4(col, 0.32 + f * 0.65);
  }
`

export const PARTICLE_VERT = `
  attribute vec3 aSeed;
  uniform float uTime;
  uniform float uBurst;
  uniform vec3 uMouse3D;
  uniform float uPixelRatio;
  varying float vMix;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float phase = aSeed.x;
    float speed = aSeed.y;

    p.x += sin(uTime * 0.45 * speed + phase + p.z * 0.06) * 2.4;
    p.y += cos(uTime * 0.38 * speed + phase * 1.3) * 1.5;
    p.z += mod(uTime * (2.2 + uBurst * 22.0) * speed + phase * 8.0, 145.0) - 72.5;
    if (p.z > 52.0) p.z -= 145.0;

    vec3 toMouse = uMouse3D - p;
    float dMouse = length(toMouse);
    if (dMouse < 18.0) {
      float pull = (1.0 - dMouse / 18.0);
      vec3 swirl = normalize(cross(toMouse, vec3(0.0, 1.0, 0.0)) + vec3(0.001));
      p += swirl * pull * (3.2 + uBurst * 4.5);
    }

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float dist = max(-mvPos.z, 1.0);
    gl_PointSize = clamp((18.0 + uBurst * 16.0) * aSeed.y * uPixelRatio / dist, 1.5, 11.0);
    vMix = aSeed.z;
    vAlpha = smoothstep(130.0, 22.0, dist) * (0.42 + uBurst * 0.45);
  }
`

export const PARTICLE_FRAG = `
  uniform vec3 uColA;
  uniform vec3 uColB;
  varying float vMix;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = pow(1.0 - d * 2.0, 2.0);
    gl_FragColor = vec4(mix(uColA, uColB, vMix), glow * vAlpha);
  }
`
