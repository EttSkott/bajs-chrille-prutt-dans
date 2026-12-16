// Fetching bytes is safe before a gesture. Don't construct Web Audio until Play.
const names = ['baktryck.mp3', 'puff-0.wav', 'puff-1.wav', 'puff-2.wav', 'puff-3.wav', 'miss.wav','combo.wav']
const chords = [
  [0,0,0,0], [3,0,-2,0], [-2,-2,-2,-1], [5,1,0,0]
]

export class Band {
  muted = false
  volume = .85
  get time() { return this.ctx?.currentTime ?? 0 }

  async preload() {
    this.bytes = await Promise.all(names.map(async name => {
      const res = await fetch(import.meta.env.BASE_URL+'audio/'+name)
      if (!res.ok) throw Error(name+' '+res.status)
      return res.arrayBuffer()
    }))
  }

  async unlock() {
    if (!this.ctx) {
      const Context = window.AudioContext || window.webkitAudioContext
      const c = this.ctx = new Context({latencyHint:'interactive'})
      this.master = c.createGain()
      this.master.gain.value = this.muted ? 0 : this.volume
      const limiter = c.createDynamicsCompressor()
      limiter.threshold.value = -12
      limiter.knee.value = 6
      limiter.ratio.value = 5
      limiter.attack.value = .002
      limiter.release.value = .12
      this.master.connect(limiter).connect(c.destination)
    }
    const c = this.ctx
    const resume = c.resume()
    const silent = c.createBufferSource()
    silent.buffer = c.createBuffer(1,1,c.sampleRate)
    silent.connect(this.master)
    silent.start()
    await resume
    if (!this.buffers) {
      this.buffers = await Promise.all(this.bytes.map(data=>c.decodeAudioData(data.slice(0))))
      this.bytes = null
    }
  }

  setMuted(muted) {
    this.muted = muted
    this.master?.gain.setTargetAtTime(muted ? 0 : this.volume, this.time, .008)
  }

  start(origin,offset) {
    this.stop()
    const c = this.ctx
    this.bus = c.createGain()
    this.bus.connect(this.master)
    this.backing = c.createGain()
    this.backing.gain.value = .45
    this.backing.connect(this.bus)
    const source = this.song = c.createBufferSource()
    source.buffer = this.buffers[0]
    source.connect(this.backing)
    source.start(origin+offset,offset)
  }

  stop() {
    const bus = this.bus
    if (!bus) return
    bus.gain.setTargetAtTime(0,this.time,.006)
    this.song.stop(this.time+.04)
    setTimeout(()=>bus.disconnect(),80)
    this.bus = null
  }

  sample(index,rate,level,delay=0) {
    const source = this.ctx.createBufferSource()
    source.buffer = this.buffers[index]
    source.playbackRate.value = rate
    const gain = this.ctx.createGain()
    gain.gain.value = level
    source.connect(gain).connect(this.bus)
    source.start(this.time+delay)
  }

  hit(beat,lane,combo,style) {
    if (!this.bus) return
    const semitones = chords[Math.floor(beat/4)%4][lane]
    const pitch = 2 ** (semitones/12)
    const bass = this.backing.gain
    bass.cancelScheduledValues(this.time)
    bass.setTargetAtTime(.28,this.time,.008)
    bass.setTargetAtTime(.45,this.time+.12,.09)
    this.sample(1+lane,pitch,.45)
    // Double pop, rattling bus exhaust and a squeaky table-tennis return.
    if (style===1) this.sample(4,pitch*.75,.34,.15)
    if (style===2) this.sample(1,pitch*.72,.31,.085)
    if (style===3) this.sample(3,pitch*1.5,.34,.2)
    if (combo && combo%8===0) this.sample(6,.9,.6,.05)
  }

  miss() {
    if (this.bus) this.sample(5,.92,.35)
  }
}
