// Run the public game under both browser autoplay policies. Nothing is
// clicked until we have observed what the menu does after the full intro.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'

const site='https://ettskott.github.io/bajs-chrille-prutt-dans/'
for(let i=0;i<50;i++) {
  const page=await fetch(site)
  const html=await page.text()
  if(page.ok && html.includes('muzz-1.mp3')) break
  if(i===49) throw Error('New public entry not visible yet')
  await wait(6000)
}

for(const policy of ['no-user-gesture-required','document-user-activation-required','simulated-suspension']) {
  const simulated=policy==='simulated-suspension'
  const browser=await chromium.launch({channel:'chromium',args:['--enable-unsafe-swiftshader','--autoplay-policy='+(simulated?'document-user-activation-required':policy)]})
  try {
    const page=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.on('response',resp=>{
      if(resp.url().endsWith('.mp3')||resp.url().endsWith('.js')) console.log(resp.status(),resp.url())
      if(resp.status()>=400) errors.push(resp.url()+' '+resp.status())
    })
    await page.addInitScript(simulated=>{
      let trusted=false
      document.addEventListener('pointerup',e=>{ if(e.isTrusted) trusted=true },true)
      window.songs=[]
      window.peak=0
      window.AudioContext=class extends window.AudioContext {
        constructor(...args) {
          super(...args)
          window.audioCtx=this
          if(simulated) this.suspend()
        }
        resume() {
          if(simulated && !trusted) return new Promise(resolve=>{ this.pending=resolve })
          const running=super.resume()
          if(this.pending) running.then(this.pending)
          return running
        }
        createWaveShaper() {
          const output=super.createWaveShaper()
          const meter=this.createAnalyser()
          output.connect(meter)
          const block=new Float32Array(meter.fftSize)
          setInterval(()=>{
            meter.getFloatTimeDomainData(block)
            for(const x of block) window.peak=Math.max(window.peak,Math.abs(x))
          },40)
          return output
        }
        createBufferSource(){
          const src=super.createBufferSource(), start=src.start.bind(src)
          src.start=(...args)=>{
            if(src.buffer.duration>50) {
              window.songs.push(src.buffer.duration)
            }
            return start(...args)
          }
          return src
        }
      }
    },simulated)
    await page.goto(site,{waitUntil:'domcontentloaded'})
    // Do not touch the DOM until after the intro. Automation itself may
    // grant activation in some Chromium builds.
    await page.waitForTimeout(8800)
    const result=await page.evaluate(()=>[window.audioCtx?.state,window.songs.length,window.peak])
    console.log('Autoplay state before input',policy,result)
    if(simulated || (policy==='document-user-activation-required' && result[1]===0)) {
      assert.equal(result[1],0)
      assert.equal(result[2],0)
      assert.equal(await page.locator('#musicToggle').getAttribute('aria-pressed'),'false')
      await page.touchscreen.tap(188,310)
    }
    await page.waitForFunction(()=>window.peak>.015 && window.songs.length===1,null,{timeout:10000})
    assert.equal(await page.locator('#musicToggle').getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('#mixName').textContent(),'Muzzing 01')
    await page.tap('#musicToggle')
    await page.touchscreen.tap(188,310)
    await page.waitForTimeout(300)
    assert.equal(await page.locator('#musicToggle').getAttribute('aria-pressed'),'false')
    await page.tap('#nextMix')
    await page.waitForFunction(()=>window.songs.length===2)
    assert.equal(await page.locator('#mixName').textContent(),'Muzzing 02')
    await page.tap('#play')
    await page.waitForSelector('body[data-state=playing]')
    await page.keyboard.press('Space')
    await page.tap('#back')
    await page.waitForFunction(()=>window.songs.length===4)
    assert.equal(await page.locator('#musicToggle').getAttribute('aria-pressed'),'true')
    assert.deepEqual(errors,[])
    console.log('Verified public URL',site,policy,'music, pause, mix switch, Play and return passed')
  }finally{await browser.close()}
}
