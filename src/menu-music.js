// The two menu recordings run through the same mute, volume and limiter
// as the game. Keep them out of the round's decoding and startup path.
const mixes=[
  {file:'muzz-1.mp3',gain:.43},
  {file:'muzz-2.mp3',gain:.445}
]

export class MenuMusic {
  constructor(band,render) {
    this.band=band
    this.render=render
    this.index=0
    this.active=false
    this.version=0
    this.offset=0
    this.render(0,false)
  }

  get beat() {
    return this.voice ? Math.max(0,this.band.time-this.voice.start)*2.5 : null
  }

  async load(index) {
    const response=await fetch(import.meta.env.BASE_URL+'audio/'+mixes[index].file)
    if(!response.ok) throw Error(response.status)
    return this.band.ctx.decodeAudioData(await response.arrayBuffer())
  }

  async play(next=false) {
    if(next) {
      this.stop()
      this.index=(this.index+1)%mixes.length
      this.offset=0
    }
    if(this.active || this.loading) return
    const id=++this.version
    try {
      // Autoplay may leave resume() pending. A gesture can immediately
      // try the same context again. Only the latest attempt may play.
      await this.band.open()
      if(id!==this.version || this.band.ctx.state!=='running') return
      this.loading=true
      const buffer=await this.load(this.index)
      if(id!==this.version) return
      this.voice=this.schedule(buffer,this.index,this.band.time+.025,this.offset)
      this.active=true
      this.render(this.index,true)
    } catch (error) {
      if(id===this.version && error.name!=='NotAllowedError') this.fail(error)
    } finally {
      if(id===this.version) this.loading=false
    }
  }

  fail(error) {
    console.warn('Menymusik',error)
    this.stop()
    this.render(this.index,false,true)
  }

  schedule(buffer,index,when,offset=0) {
    const {ctx,master}=this.band
    const source=ctx.createBufferSource(), gain=ctx.createGain(), fade=ctx.createGain()
    const level=mixes[index].gain
    if(offset>buffer.duration-.55) offset=0
    const start=when-offset, end=start+buffer.duration
    source.buffer=buffer
    // Overlap the two full-minute mixes without a hard cut at the MP3 seam.
    gain.gain.setValueAtTime(0,when)
    gain.gain.linearRampToValueAtTime(level,when+.15)
    gain.gain.setValueAtTime(level,end-.38)
    gain.gain.linearRampToValueAtTime(0,end)
    source.connect(gain).connect(fade).connect(master)
    source.start(when,offset)
    source.onended=()=>{source.disconnect();fade.disconnect()}
    return {start,end,source,fade,index}
  }

  update() {
    if(!this.voice) return
    const time=this.band.time
    if(this.queued && time>=this.queued.start) {
      this.retiring=this.voice
      this.voice=this.queued
      this.queued=null
      this.index=this.voice.index
      this.render(this.index,true)
    }
    if(this.retiring && time>=this.retiring.end) this.retiring=null
    if(this.queued || this.pending || this.voice.end-time>4) return
    const id=this.version
    const index=(this.index+1)%mixes.length
    this.pending=true
    this.load(index).then(buffer=>{
      if(id!==this.version) return
      this.pending=false
      this.queued=this.schedule(buffer,index,Math.max(this.band.time+.01,this.voice.end-.32))
    }).catch(error=>{ if(id===this.version) this.fail(error) })
  }

  stop() {
    this.version++
    this.active=false
    this.loading=false
    this.pending=false
    if(this.voice) this.offset=Math.max(0,this.band.time-this.voice.start)
    for(const v of [this.voice,this.queued,this.retiring]) {
      if(!v || v.end<=this.band.time) continue
      v.fade.gain.setTargetAtTime(0,this.band.time,.016)
      v.source.stop(this.band.time+.1)
    }
    this.voice=this.queued=this.retiring=null
    this.render(this.index,false)
  }
}
