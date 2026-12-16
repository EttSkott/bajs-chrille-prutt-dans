// Fetching bytes is safe before a gesture. Don't construct Web Audio until Play.
const names = ['baktryck.mp3', 'puff-0.wav', 'puff-1.wav', 'puff-2.wav', 'puff-3.wav', 'miss.wav','combo.wav']
// Buffer index, onset (s), source length (s), level, pitch multiplier.
// Keep the original transients, but omit leading silence and the long tails.
const lanes=[
  [1,.003,.221,.84,1.02],
  [2,.087,.445,1.02,.985],
  [3,.162,.495,.73,.96],
  [4,.110,.407,.91,1.05]
]
const mega=[6,.008,1.28,.97,.94]
const squeak=[5,0,.255,.29,1]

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
      const limiter=c.createDynamicsCompressor()
      limiter.threshold.value=-12
      limiter.knee.value=5
      limiter.ratio.value=12
      limiter.attack.value=.002
      limiter.release.value=.105
      // Catch even the first transient of two simultaneous notes. The curve
      // has unity slope through the normal listening range.
      const ceiling=c.createWaveShaper()
      ceiling.curve=Float32Array.from({length:4097},(_,i)=>{
        const x=i/2048-1
        if(Math.abs(x)<.7) return x
        return Math.sign(x)*(.7+.24*Math.tanh((Math.abs(x)-.7)/.24))
      })
      this.master.connect(limiter).connect(ceiling).connect(c.destination)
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
    this.backing.gain.value=.60
    this.backing.connect(this.bus)
    const highpass=c.createBiquadFilter()
    highpass.type='highpass'
    highpass.frequency.value=38
    highpass.Q.value=.6
    this.fx=highpass
    this.fx.connect(this.bus)
    this.voices=new Map()
    this.duckUntil=0
    const source=this.song=c.createBufferSource()
    source.buffer=this.buffers[0]
    source.connect(this.backing)
    source.start(origin+offset,offset)
    this.bus.gain.setValueAtTime(0,this.time)
    this.bus.gain.linearRampToValueAtTime(1,this.time+.012)
  }

  stop() {
    const bus=this.bus
    if(!bus) return
    for(const key of this.voices.keys()) this.fade(key)
    bus.gain.cancelScheduledValues(this.time)
    bus.gain.setTargetAtTime(0,this.time,.007)
    this.song.stop(this.time+.05)
    setTimeout(()=>bus.disconnect(),100)
    this.bus=null
  }

  duck(seconds,level) {
    const now=this.time
    const param=this.backing.gain
    const isMega=now<this.duckUntil
    if(level<.25) this.duckUntil=now+seconds
    const target=isMega?Math.min(.22,level):level
    param.cancelScheduledValues(now)
    param.setTargetAtTime(target,now,.012)
    param.setTargetAtTime(.60,Math.max(now+seconds,this.duckUntil),.115)
  }

  fade(key) {
    const v=this.voices?.get(key)
    if(!v) return
    v.release.gain.setTargetAtTime(0,this.time,.012)
    v.source.stop(this.time+.075)
    this.voices.delete(key)
  }

  voice(key,clip,rate=1,level=1,delay=0) {
    if(!this.bus) return
    this.fade(key)
    const [index,offset,length,volume,pitch]=clip
    const c=this.ctx, source=c.createBufferSource()
    const envelope=c.createGain(), release=c.createGain()
    const speed=pitch*rate
    const t=this.time+delay, end=t+length/speed
    source.buffer=this.buffers[index]
    source.playbackRate.value=speed
    envelope.gain.setValueAtTime(0,t)
    envelope.gain.linearRampToValueAtTime(level*volume,t+.004)
    envelope.gain.setValueAtTime(level*volume,end-Math.min(.095,length*.29))
    envelope.gain.linearRampToValueAtTime(0,end)
    source.connect(envelope).connect(release).connect(this.fx)
    this.voices.set(key,{source,release})
    source.onended=()=>{
      if(this.voices.get(key)?.source===source) this.voices.delete(key)
      source.disconnect()
      release.disconnect()
    }
    source.start(t,offset)
    source.stop(end+.008)
  }

  hit(note,untilBeat) {
    if(!this.bus) return
    const {lane,beat,combo,end}=note
    const big=combo>0 && combo%8===0
    // Tiny pitch movements, and only quantize an early tap within 35 ms.
    const pitch=2**([0,-.55,.45,0][Math.floor(beat)%4]/12)
    const delay=untilBeat>0 && untilBeat<.035?untilBeat:0
    this.duck(big?.70:.19,big?.16:.36)
    this.voice('lane'+lane,lanes[lane],pitch,big?.62:1,delay)
    if(big) this.voice('mega',mega,1,1,delay+.025)
    if(end) {
      // The four-second recording is longer than every playable hold.
      // Crossfade into its steady portion instead of looping a hard cut.
      const offset=lane===2?.47:.32
      this.voice('hold'+lane,[3,offset,2.4,.69,[.89,.94,1,1.08][lane]],1,1,.145)
    }
  }

  release(lane) { this.fade('hold'+lane) }

  pop(lane,style) {
    if(!this.bus) return
    this.duck(.18,.37)
    this.voice('cloud',lanes[(lane+Math.max(1,style))%4],[.86,1.11,.94,1.16][lane]*(style===0?.85:1),.87)
  }

  miss() {
    if(this.bus) this.voice('miss',squeak)
  }
}
