// Zero-dependency procedural Web Audio soundscape:
// Filtered mountain wind + Chinese pentatonic chimes (ADSR + lowpass sweep + convolution reverb)
// + ethereal sword resonance + tactile Foley/Earcon micro-interactions

const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25]

function createImpulseResponse(ctx: AudioContext, duration = 1.75, decay = 2.8): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * duration)
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const channel = impulse.getChannelData(ch)
    for (let i = 0; i < length; i++) {
      const t = i / length
      // Soft exponential hall decay with gentle early-reflection bloom
      const env = Math.pow(1 - t, decay) * (0.35 + 0.65 * Math.min(1, i / (ctx.sampleRate * 0.025)))
      channel[i] = (Math.random() * 2 - 1) * env
    }
  }
  return impulse
}

class CinemaSoundscape {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private reverbSend: ConvolverNode | null = null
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

      // Procedural Convolution Reverb bus (mountain hall resonance)
      const convolver = ctx.createConvolver()
      convolver.buffer = createImpulseResponse(ctx, 1.8, 2.9)
      const reverbFilter = ctx.createBiquadFilter()
      reverbFilter.type = 'lowpass'
      reverbFilter.frequency.value = 2200
      const reverbWet = ctx.createGain()
      reverbWet.gain.value = 0.24
      convolver.connect(reverbFilter)
      reverbFilter.connect(reverbWet)
      reverbWet.connect(master)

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
      this.reverbSend = convolver
      this.windGain = wGain
      this.windFilter = filter
    }
    return this.ctx
  }

  private connectOutput(node: AudioNode, sendReverb = true) {
    if (!this.masterGain) return
    node.connect(this.masterGain)
    if (sendReverb && this.reverbSend) {
      node.connect(this.reverbSend)
    }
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

  // Pentatonic chime with warm ADSR envelope + lowpass filter sweep + convolution reverb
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
    const lpf = this.ctx.createBiquadFilter()
    const env = this.ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now)
    harmonic.type = 'triangle'
    harmonic.frequency.setValueAtTime(freq * 2, now)

    lpf.type = 'lowpass'
    lpf.frequency.setValueAtTime(3400, now)
    lpf.frequency.exponentialRampToValueAtTime(680, now + 1.8)
    lpf.Q.value = 0.9

    const harmGain = this.ctx.createGain()
    harmGain.gain.value = 0.14

    // Soft ADSR envelope
    const peak = 0.18 * intensity
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(peak, now + 0.028)
    env.gain.exponentialRampToValueAtTime(peak * 0.42, now + 0.32)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.35)

    osc.connect(lpf)
    harmonic.connect(harmGain)
    harmGain.connect(lpf)
    lpf.connect(env)
    this.connectOutput(env, true)

    osc.start(now)
    harmonic.start(now)
    osc.stop(now + 2.45)
    harmonic.stop(now + 2.45)
  }

  public playSunburstChord() {
    if (!this.enabled) return
    ;[0, 2, 4, 5].forEach((n, i) => {
      setTimeout(() => this.playChime(0.5, n), i * 110)
    })
  }

  // Ethereal metallic-silk sword resonance (清越剑鸣泛音 + 低通扫频)
  public playSwordDraw(power = 0.75) {
    if (!this.enabled || !this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    const freqs = [587.33, 880, 1174.66, 1760]

    const lpf = this.ctx.createBiquadFilter()
    lpf.type = 'lowpass'
    lpf.frequency.setValueAtTime(4800, now)
    lpf.frequency.exponentialRampToValueAtTime(1100, now + 1.45)
    this.connectOutput(lpf, true)

    freqs.forEach((f, idx) => {
      if (!this.ctx) return
      const osc = this.ctx.createOscillator()
      const env = this.ctx.createGain()
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle'
      osc.frequency.setValueAtTime(f * 0.92, now)
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.085)
      osc.frequency.exponentialRampToValueAtTime(f * 0.995, now + 1.65)

      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime((0.085 / (idx + 1)) * power, now + 0.036)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.5 - idx * 0.18)

      osc.connect(env)
      env.connect(lpf)
      osc.start(now)
      osc.stop(now + 1.6)
    })
  }

  // Tactile mechanical shutter / Leica-like Earcon for Copy-MD & AI triggers
  public playShutterClick(intensity = 0.55) {
    if (!this.enabled || !this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime

    // Short pitch-dropped woody/metallic click transient
    const osc = this.ctx.createOscillator()
    const env = this.ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1680, now)
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.032)

    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.14 * intensity, now + 0.004)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.048)

    osc.connect(env)
    this.connectOutput(env, false)
    osc.start(now)
    osc.stop(now + 0.055)
  }

  // Subtle tactile detent tick for citation anchoring & micro-hover cues
  public playTick(intensity = 0.3) {
    if (!this.enabled || !this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const env = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(920, now)
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.022)

    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.07 * intensity, now + 0.003)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.028)

    osc.connect(env)
    this.connectOutput(env, false)
    osc.start(now)
    osc.stop(now + 0.035)
  }
}

export const soundscape = new CinemaSoundscape()
