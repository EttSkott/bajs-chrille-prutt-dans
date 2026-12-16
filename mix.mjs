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
  const samples=await page.evaluate(async()=>{
    const {Band}=await import('/src/band.js')
    const {song}=await import('/src/song.js')
    const context=new OfflineAudioContext(1,24000*9,24000)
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
  save('check',24000,samples)
  console.log('BEGIN_MIX\n'+readFileSync('tmp/check.wav').toString('base64').match(/.{1,200}/g).join('\n')+'\nEND_MIX')
} finally { await browser.close(); await server.close() }
