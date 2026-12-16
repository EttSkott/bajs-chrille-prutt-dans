// D minor, four bars. All times are in AudioContext seconds.
const roots = [38, 41, 36, 43]
const hz = midi => 440 * 2 ** ((midi - 69) / 12)
const root = beat => roots[Math.floor(Math.max(0, beat) / 4) % roots.length]

export class Band {
  muted = false

  get time() {
    return this.ctx?.currentTime ?? 0
  }

  async unlock() {
    // Must run in the Play gesture, before any other await.
    if (!this.ctx) {
      const Context = window.AudioContext || window.webkitAudioContext
      const c = this.ctx = new Context({ latencyHint: 'interactive' })
      this.master = c.createGain()
      this.master.gain.value = this.muted ? 0 : 0.75
      const limiter = c.createDynamicsCompressor()
      limiter.threshold.value = -12
      limiter.ratio.value = 6
      this.master.connect(limiter).connect(c.destination)
      this.noise = c.createBuffer(1, Math.ceil(c.sampleRate * 0.6), c.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const resume = this.ctx.resume()
    const silent = this.ctx.createBufferSource()
    silent.buffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate)
    silent.connect(this.master)
    silent.start()
    await resume
  }

  setMuted(muted) {
    this.muted = muted
    this.master?.gain.setTargetAtTime(muted ? 0 : 0.75, this.time, 0.008)
  }

  start(beats, origin) {
    this.stop()
    this.bus = this.ctx.createGain()
    this.bus.connect(this.master)
    let next = 0
    const pump = () => {
      const now = this.time
      while (next < beats.length && origin + beats[next].time <= now + 0.15) {
        const { time, step, i } = beats[next++]
        const t = origin + time
        if (t >= now - 0.055) this.beat(Math.max(now, t), step, i)
      }
      if (next === beats.length) clearInterval(this.timer)
    }
    this.timer = setInterval(pump, 30)
    pump()
  }

  stop() {
    clearInterval(this.timer)
    const bus = this.bus
    if (!bus) return
    bus.gain.setTargetAtTime(0, this.time, 0.006)
    setTimeout(() => bus.disconnect(), 60)
    this.bus = null
  }

  envelope(t, length, volume) {
    const out = this.ctx.createGain()
    out.gain.setValueAtTime(0, t)
    out.gain.linearRampToValueAtTime(volume, t + 0.004)
    out.gain.exponentialRampToValueAtTime(0.0001, t + length)
    out.connect(this.bus)
    return out
  }

  tone(t, length, wave, from, to, volume) {
    const osc = this.ctx.createOscillator()
    osc.type = wave
    osc.frequency.setValueAtTime(from, t)
    osc.frequency.exponentialRampToValueAtTime(to, t + length * 0.65)
    osc.connect(this.envelope(t, length, volume))
    osc.start(t)
    osc.stop(t + length)
  }

  hiss(t, length, type, frequency, volume) {
    const noise = this.ctx.createBufferSource()
    noise.buffer = this.noise
    const filter = this.ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = frequency
    noise.connect(filter).connect(this.envelope(t, length, volume))
    noise.start(t, Math.random() * 0.08)
    noise.stop(t + length)
  }

  puff(t, pitch, length, volume) {
    const c = this.ctx
    const reed = c.createOscillator()
    reed.type = 'sawtooth'
    reed.frequency.setValueAtTime(pitch * 1.4, t)
    reed.frequency.exponentialRampToValueAtTime(pitch, t + 0.035)
    reed.frequency.exponentialRampToValueAtTime(pitch * 0.58, t + length)
    const flutter = c.createOscillator()
    flutter.type = 'triangle'
    flutter.frequency.setValueAtTime(37, t)
    flutter.frequency.linearRampToValueAtTime(14, t + length)
    const bend = c.createGain()
    bend.gain.value = 310
    flutter.connect(bend).connect(reed.detune)
    const throat = c.createBiquadFilter()
    throat.type = 'lowpass'
    throat.Q.value = 4
    throat.frequency.setValueAtTime(1050, t)
    throat.frequency.exponentialRampToValueAtTime(280, t + length)
    const out = c.createGain()
    out.gain.setValueAtTime(0, t)
    out.gain.linearRampToValueAtTime(volume, t + 0.009)
    out.gain.linearRampToValueAtTime(volume * 0.6, t + length * 0.7)
    out.gain.exponentialRampToValueAtTime(0.0001, t + length)
    const pulse = c.createGain()
    pulse.gain.value = 0.72
    const depth = c.createGain()
    depth.gain.value = 0.28
    flutter.connect(depth).connect(pulse.gain)
    reed.connect(throat).connect(pulse).connect(out).connect(this.bus)
    this.hiss(t, Math.min(0.45, length), 'bandpass', 720, volume * 0.7)
    for (const osc of [reed, flutter]) {
      osc.start(t)
      osc.stop(t + length)
    }
  }

  beat(t, step, i) {
    const bass = hz(root(i))
    const off = t + step * 0.5
    this.tone(t, 0.29, 'sine', 155, 38, 0.92)
    this.hiss(t, 0.055, 'highpass', 7200, 0.12)
    this.hiss(off, i % 4 === 3 ? 0.18 : 0.09, 'highpass', 6200, 0.25)
    if (i % 2) this.hiss(t, 0.16, 'bandpass', 1700, 0.48)
    this.tone(t + 0.045, step * 0.83, 'triangle', bass, bass, 0.5)
    if (i % 2 === 0) this.puff(off, bass * 1.5, step * 0.41, 0.2)
    if (i % 4 === 3) {
      this.puff(t, bass * 2, step * 0.68, 0.19)
      this.puff(off, bass, step * 0.36, 0.21)
    }
  }

  hit(beat, lane, combo) {
    if (!this.bus) return
    const pitch = hz(root(beat) + [0, 7, 12, 19][lane])
    const t = this.time
    this.puff(t, pitch, [0.34, 0.24, 0.28, 0.18][lane], 0.4)
    if (combo > 0 && combo % 8 === 0) {
      for (const [i, ratio] of [2, 3, 4].entries()) {
        this.tone(t + i * 0.065, 0.25, 'sine', pitch * ratio, pitch * ratio, 0.2)
      }
    }
  }

  miss() {
    if (this.bus) {
      this.tone(this.time, 0.24, 'triangle', 630, 104, 0.32)
      this.puff(this.time + 0.025, 170, 0.15, 0.16)
    }
  }
}
