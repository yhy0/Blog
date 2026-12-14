// Zero-dependency procedural Web Audio soundscape:
// Gentle filtered mountain wind + Chinese pentatonic chimes + ethereal sword resonance

const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25]

class CinemaSoundscape {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private windGain: GainNode | null = null
  private windFilter: BiquadFilterNode | null = null
  private enabled = false

  public isEnabled() {
    return this.enabled
  }

  public toggle(): boolean {
    if (this.enabled) {
      this.disable()
      return false
    }
    this.enable()
    return true
  }

  private ensureContext() {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      const ctx = new AudioCtx()
      const master = ctx.createGain()
      master.gain.value = 0.0001
      master.connect(ctx.destination)

      const bufferSize = ctx.sampleRate * 3
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const output = noiseBuffer.getChannelData(0)
      let lastOut = 0
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1
        output[i] = (lastOut + 0.025 * white) / 1.025
        lastOut = output[i]
      }
      const whiteNoise = ctx.createBufferSource()
      whiteNoise.buffer = noiseBuffer
      whiteNoise.loop = true

      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = 340
      filter.Q.value = 1.4

      const wGain = ctx.createGain()
      wGain.gain.value = 0.14

      whiteNoise.connect(filter)
      filter.connect(wGain)
      wGain.connect(master)
      whiteNoise.start()

      this.ctx = ctx
      this.masterGain = master
      this.windGain = wGain
      this.windFilter = filter
    }
    return this.ctx
  }

  public enable() {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
    const now = ctx.currentTime
    this.masterGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setTargetAtTime(0.45, now, 0.35)
    this.enabled = true
    this.playSwordDraw(0.65)
  }

  public disable() {
    if (!this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    this.masterGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25)
    this.enabled = false
  }

  public updateWind(scrollProgress: number, lightBurst: number) {
    if (!this.enabled || !this.ctx || !this.windFilter || !this.windGain) return
    const now = this.ctx.currentTime
    const freq = 260 + scrollProgress * 280 + lightBurst * 320
    const vol = 0.11 + scrollProgress * 0.06 + lightBurst * 0.12
    this.windFilter.frequency.setTargetAtTime(freq, now, 0.25)
    this.windGain.gain.setTargetAtTime(vol, now, 0.25)
  }

  public playChime(intensity = 0.35, noteIndex?: number) {
    if (!this.enabled || !this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    const idx =
      typeof noteIndex === 'number'
        ? noteIndex % PENTATONIC_HZ.length
        : Math.floor(Math.random() * PENTATONIC_HZ.length)
    const freq = PENTATONIC_HZ[idx]

    const osc = this.ctx.createOscillator()
    const harmonic = this.ctx.createOscillator()
    const env = this.ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now)
    harmonic.type = 'triangle'
    harmonic.frequency.setValueAtTime(freq * 2, now)

    const harmGain = this.ctx.createGain()
    harmGain.gain.value = 0.14

    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.18 * intensity, now + 0.03)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4)

    osc.connect(env)
    harmonic.connect(harmGain)
    harmGain.connect(env)
    env.connect(this.masterGain)

    osc.start(now)
    harmonic.start(now)
    osc.stop(now + 2.5)
    harmonic.stop(now + 2.5)
  }

  public playSunburstChord() {
    if (!this.enabled) return
    ;[0, 2, 4, 5].forEach((n, i) => {
      setTimeout(() => this.playChime(0.5, n), i * 110)
    })
  }

  // Ethereal metallic-silk sword resonance (清越剑鸣泛音)
  public playSwordDraw(power = 0.75) {
    if (!this.enabled || !this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    const freqs = [587.33, 880, 1174.66, 1760]
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return
      const osc = this.ctx.createOscillator()
      const env = this.ctx.createGain()
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle'
      osc.frequency.setValueAtTime(f * 0.92, now)
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.09)
      osc.frequency.exponentialRampToValueAtTime(f * 0.995, now + 1.7)

      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime((0.085 / (idx + 1)) * power, now + 0.04)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.5 - idx * 0.18)

      osc.connect(env)
      env.connect(this.masterGain)
      osc.start(now)
      osc.stop(now + 1.6)
    })
  }
}

export const soundscape = new CinemaSoundscape()
