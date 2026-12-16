// The menu and game share one AudioContext, including on an autoplay retry.
const names = ['baktryck.mp3', 'puff-0.wav', 'puff-1.wav', 'puff-2.wav', 'puff-3.wav', 'miss.wav','combo.wav']
// Buffer, quiet lead-in to skip (seconds), volume. Let each original
// recording play at native speed all the way to its natural tail.
const lanes=[[1,0,.60],[2,.067,.78],[3,.143,.54],[4,.085,.56]]
const mega=[6,0,.43], squeak=[5,0,.19]
const backingLevel=.43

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

  async open() {
    if (!this.ctx) {
      const Context = window.AudioContext || window.webkitAudioContext
      const c = this.ctx = new Context({latencyHint:'interactive'})
      this.master = c.createGain()
      this.master.gain.value = this.muted ? 0 : this.volume
      const limiter=c.createDynamicsCompressor()
      limiter.threshold.value=-3
      limiter.knee.value=1
      limiter.ratio.value=12
      limiter.attack.value=.003
      limiter.release.value=.105
      // Catch even the first transient of two simultaneous notes. The curve
      // has unity slope through the normal listening range.
      const ceiling=c.createWaveShaper()
      ceiling.curve=Float32Array.from({length:4097},(_,i)=>{
        const x=i/2048-1
        if(Math.abs(x)<.86) return x
        return Math.sign(x)*(.86+.105*Math.tanh((Math.abs(x)-.86)/.105))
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
  }

  async unlock(rave=false,menuBuffer=null) {
    await this.open()
    const c=this.ctx
    if(this.buffers && this.rave===rave) return
    const recording=async()=>{
      if(!rave)return c.decodeAudioData(this.bytes[0].slice(0))
      if(menuBuffer)return menuBuffer
      const res=await fetch(import.meta.env.BASE_URL+'audio/muzz-1.mp3')
      if(!res.ok) throw Error('Muzzing '+res.status)
      return c.decodeAudioData(await res.arrayBuffer())
    }
    const effects=this.buffers?this.buffers.slice(1):this.bytes.slice(1).map(b=>c.decodeAudioData(b.slice(0)))
    this.buffers=await Promise.all([recording(),...effects])
    this.bytes.length=1
    this.rave=rave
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
    this.backing.gain.value=backingLevel
    this.backing.connect(this.bus)
    this.holding=new Map()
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
    for(const key of this.voices.keys()) this.fade(key,.012)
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
    if(level<.2) this.duckUntil=now+seconds
    const target=isMega?Math.min(.17,level):level
    param.cancelScheduledValues(now)
    param.setTargetAtTime(target,now,.012)
    param.setTargetAtTime(backingLevel,Math.max(now+seconds,this.duckUntil),.115)
  }

  fade(key,seconds=.045) {
    const v=this.voices?.get(key)
    if(!v) return
    // A separate gain keeps a release continuous, including during attack.
    v.release.gain.setTargetAtTime(0,this.time,seconds)
    v.source.stop(this.time+seconds*7)
    this.voices.delete(key)
  }

  voice(clip,delay=0,held=false) {
    if(!this.bus) return
    const [key,offset,level]=clip
    const c=this.ctx, t=c.currentTime+delay
    // Preserve chords. Fade earlier tails so repeated hits stay clear.
    for(const [id,v] of this.voices) {
      if(id===key || (!v.held && t-v.start>(id===6 ? .63 : .15))) {
        this.fade(id,id===key ? .024 : .065)
      }
    }
    const source=c.createBufferSource(), envelope=c.createGain(), release=c.createGain()
    source.buffer=this.buffers[key]
    const end=t+source.buffer.duration-offset
    envelope.gain.setValueAtTime(0,t)
    envelope.gain.linearRampToValueAtTime(level,t+.003)
    envelope.gain.setValueAtTime(level,end-.014)
    envelope.gain.linearRampToValueAtTime(0,end)
    source.connect(envelope).connect(release).connect(this.bus)
    const voice={source,release,start:t,held}
    this.voices.set(key,voice)
    source.onended=()=>{
      if(this.voices.get(key)===voice) this.voices.delete(key)
      source.disconnect()
      release.disconnect()
    }
    source.start(t,offset)
    return voice
  }

  hit(note,untilBeat) {
    if(!this.bus) return
    const {lane,combo,end}=note
    const big=combo>0 && combo%8===0
    const delay=untilBeat>0 && untilBeat<.035?untilBeat:0
    this.duck(big ? .72 : end ? .45 : .24, big ? .15 : .27)
    // One recording per hit. A long note uses one uninterrupted long
    // take and the eighth hit gets the whole stage for the mega sample.
    const clip=big?mega:end?lanes[2]:lanes[lane]
    const voice=this.voice(clip,delay,!!end)
    if(end) this.holding.set(lane,{key:clip[0],voice})
  }

  release(lane) {
    const h=this.holding?.get(lane)
    if(!h) return
    if(this.voices.get(h.key)===h.voice) this.fade(h.key)
    this.holding.delete(lane)
  }

  pop(lane,style) {
    if(!this.bus) return
    this.duck(.18,.28)
    let variant=(lane+Math.max(1,style))%4
    if(this.voices.get(lanes[variant][0])?.held) variant=(variant+1)%4
    this.voice(lanes[variant])
  }

  // Three short descending water bubbles for the toilet button only.
  flush() {
    if(!this.bus)return
    const c=this.ctx
    for(const [i,pitch] of [420,290,176].entries()) {
      const start=c.currentTime+i*.095
      const bubble=c.createOscillator(), vol=c.createGain()
      bubble.frequency.setValueAtTime(pitch*.56,start)
      bubble.frequency.exponentialRampToValueAtTime(pitch,start+.048)
      bubble.frequency.exponentialRampToValueAtTime(pitch*.36,start+.14)
      vol.gain.setValueAtTime(0,start)
      vol.gain.linearRampToValueAtTime(.12,start+.014)
      vol.gain.exponentialRampToValueAtTime(.0001,start+.155)
      bubble.connect(vol).connect(this.bus)
      bubble.start(start)
      bubble.stop(start+.16)
    }
  }

  miss() {
    if(this.bus) this.voice(squeak)
  }
}
