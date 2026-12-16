import { chromium } from 'playwright'
import { createServer } from 'vite'
import { save } from './scripts/wav.mjs'
import { readFileSync } from 'node:fs'
const server=await createServer({server:{port:5173,host:'127.0.0.1'}})
await server.listen()
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  await page.goto('http://127.0.0.1:5173/public/icon.svg')
  const check=await page.evaluate(async()=>{
    const {Band}=await import('/src/band.js')
    const rate=48000, ctx=new OfflineAudioContext(2,rate*16,rate)
    window.AudioContext=class {constructor(){ctx.resume=()=>Promise.resolve();return ctx}}
    const band=new Band()
    await band.preload()
    await band.unlock()
    band.start(0,0)
    band.backing.gain.value=0
    const points=[.1,1.3,3.55,7.8,9.55,14.8]
    const indexes=[1,2,3,4,6,5]
    const offsets=[0,.067,.143,.085,0,0]
    const resume=OfflineAudioContext.prototype.resume.bind(ctx)
    for(const [i,t] of points.entries()) ctx.suspend(t).then(()=>{
      points[i]=ctx.currentTime
      if(i===5) band.miss()
      else band.hit({lane:i%4,combo:i===4?8:1},0)
      band.backing.gain.cancelScheduledValues(ctx.currentTime)
      band.backing.gain.setValueAtTime(0,ctx.currentTime)
      return resume()
    })
    const actual=(await ctx.startRendering()).getChannelData(0)
    const result=[]
    for(const [i,t] of points.entries()){
      const raw=band.buffers[indexes[i]].getChannelData(0)
      const off=Math.round(offsets[i]*rate)
      const start=Math.round(t*rate)
      let best=0, latency=0
      for(let d=0;d<450;d++){
        let xx=0,xy=0,yy=0
        for(let j=200;j<raw.length-off-800;j+=17) {
          const x=raw[off+j],y=actual[start+j+d]
          xx+=x*x;xy+=x*y;yy+=y*y
        }
        const corr=xy/Math.sqrt(xx*yy)
        if(corr>best){best=corr;latency=d}
      }
      result.push({i,latency,corr:best})
    }
    return result
  })
  console.log('REFERENCE',JSON.stringify(check))
  const samples=await page.evaluate(async()=>{
    const {Band}=await import('/src/band.js')
    const {song}=await import('/src/song.js')
    const context=new OfflineAudioContext(1,48000*9,48000)
    const resume=context.resume.bind(context)
    window.AudioContext=class {
      constructor() {
        context.resume=()=>Promise.resolve()
        return context
      }
    }
    const band=new Band()
    await band.preload()
    await band.unlock()
    band.start(-2.95,2.95)
    const events=song().notes.slice(0,9)
    for (const [i,n] of events.entries()) {
      context.suspend(n.time-2.95).then(()=>{
        band.hit({...n,combo:i+1},0)
        return resume()
      })
    }
    context.suspend(events[8].end-2.95).then(()=>{ band.release(2);return resume() })
    return Array.from((await context.startRendering()).getChannelData(0))
  })
  console.log('peak',samples.reduce((a,x)=>Math.max(a,Math.abs(x)),0))
  save('check',48000,samples)
  console.log('BEGIN_MIX\n'+readFileSync('tmp/check.wav').toString('base64').match(/.{1,200}/g).join('\n')+'\nEND_MIX')
} finally { await browser.close(); await server.close() }
