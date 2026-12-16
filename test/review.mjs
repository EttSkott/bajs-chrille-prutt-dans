import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
  await page.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window)
    window.stamp=0
    window.requestAnimationFrame=cb=>request(()=>cb(window.stamp))
    window.buffers=[]
    window.AudioContext=class extends window.AudioContext {
      createBufferSource(){
        const src=super.createBufferSource(),start=src.start.bind(src)
        src.start=(...args)=>{window.buffers.push(src);start(...args)}
        return src
      }
    }
  })
  await page.goto('http://127.0.0.1:4173/')
  await page.waitForSelector('#play:enabled')
  const capture=async (label,t)=>{
    await page.evaluate(async val=>{window.stamp=val;for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)},t)
    const jpg=await page.screenshot({type:'jpeg',quality:84})
    console.log('SHOT_'+label+'\n'+jpg.toString('base64').match(/.{1,200}/g).join('\n')+'\nEND_SHOT')
  }
  for(const t of [630,1250,1440,2080,3150]) await capture('t'+t,t)
  await page.setViewportSize({width:844,height:390})
  await capture('wide',3780)
  assert.equal(await page.evaluate(()=>window.buffers.length),0)
  await page.evaluate(()=>document.querySelector('#skipIntro').click())
  await page.waitForFunction(()=>window.buffers.some(s=>s.buffer.duration>59),null,{timeout:15000})
  const frames=[[844,390],[320,568],[390,844]]
  for(let i=0;i<frames.length;i++) {
    const [width,height]=frames[i]
    await page.setViewportSize({width,height})
    await capture('menu'+width,4000+150*i)
  }
  await page.evaluate(()=>document.querySelector('#nextMix').click())
  await page.waitForFunction(()=>window.buffers.filter(s=>s.buffer.duration>59).length===2)
  console.log('TWO_TRACKS',await page.evaluate(()=>window.buffers.map(s=>s.buffer.duration)))
  assert.deepEqual(errors,[])
} finally { await browser.close(); await server.close() }
