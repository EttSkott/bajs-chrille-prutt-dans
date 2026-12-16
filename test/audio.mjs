import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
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
    // Play isolated hits. Compare to the WAV at native speed allowing
    // for gain and the browser's compressor look-ahead latency.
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
  for(const sample of check) assert.ok(sample.corr>.999,JSON.stringify(sample))
  console.log('All six isolated effects matched the original WAVs',check.map(x=>x.corr))
} finally { await browser.close(); await server.close() }

