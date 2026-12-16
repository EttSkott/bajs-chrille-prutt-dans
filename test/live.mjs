// Public Pages smoke test with real Playwright touch and keyboard input.
// Only the local browser's audio clock is held at precise chart positions.
import {chromium} from 'playwright'
import {song} from '../src/song.js'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'

const site='https://ettskott.github.io/bajs-chrille-prutt-dans/'
for(let i=0;i<42;i++) {
  const page=await fetch(site)
  const html=await page.text()
  if(page.ok && html.includes('id="musicToggle"')) break
  if(i===41) throw Error('New public entry not visible yet')
  await wait(6000)
}

const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',resp=>{
    if(resp.url().endsWith('.mp3')||resp.url().endsWith('.js')||resp.url().endsWith('.glb')) console.log(resp.status(),resp.url())
    if(resp.status()>=400) errors.push(resp.url()+' '+resp.status())
  })
  await page.addInitScript(()=>{
    window.beatTime=0
    window.contexts=0
    window.sounds=[]
    window.AudioContext=class extends window.AudioContext {
      constructor(...args){ super(...args); window.contexts++ }
      get currentTime(){ return window.beatTime }
      createBufferSource(){
        const src=super.createBufferSource(), start=src.start.bind(src)
        src.start=(...args)=>{
          if(src.buffer.duration>.1) window.sounds.push([src.buffer.duration,src.playbackRate.value])
          return start(...args)
        }
        return src
      }
    }
  })
  await page.goto(site,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#intro')
  assert.equal(await page.locator('#intro').getAttribute('aria-label'),'TicTic Leadprogrammer INC.')
  assert.equal(await page.evaluate(()=>window.contexts),0)
  await page.tap('#skipIntro')
  await page.waitForFunction(()=>window.sounds.length>=1)
  await page.tap('#nextMix')
  await page.waitForFunction(()=>window.sounds.length>=2)
  assert.equal(await page.locator('#mixName').textContent(),'Muzzing 02')
  console.log('Verified intro and both mixes',await page.evaluate(()=>window.sounds))
  await page.waitForSelector('#play:enabled')
  assert.equal(await page.locator('#styleName').textContent(),'Muskelfis Muzz')
  await page.tap('#nextStyle')
  assert.equal(await page.locator('#styleName').textContent(),'SpongeBob Shuffle')
  await page.tap('#previousStyle')
  assert.equal(await page.evaluate(()=>window.contexts),1)
  await page.tap('#play')
  await page.waitForSelector('body[data-state=playing]')
  assert.equal(await page.evaluate(()=>window.contexts),1)
  const advance=async t=>page.evaluate(async t=>{
    window.beatTime=t+.18
    for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)
  },t)
  const {notes}=song()
  for(let i=0;i<8;i++){
    const note=notes[i]
    await advance(note.time)
    if(i%2) await page.keyboard.press(['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'][note.lane])
    else await page.tap('.pad.l'+note.lane)
    assert.equal(await page.locator('#combo').textContent(),(i+1)+'×')
    if(i===0) {
      await advance(note.time+.15)
      await page.tap('.gas')
      await advance(note.time+.42)
      assert.ok(await page.locator('#chrille').evaluate(el=>el.style.transform.includes('scale')))
    }
  }
  assert.equal(await page.locator('#dance').textContent(),'SpongeBob Shuffle')
  await advance(notes[8].time)
  await page.keyboard.down('w')
  assert.equal(await page.locator('.pad.holding').count(),1)
  await advance(notes[8].time+.16)
  assert.equal(await page.locator('#dance.inFlight').count(),1)
  await advance(notes[8].end-.035)
  await page.keyboard.up('w')
  assert.equal(await page.locator('#chrille').evaluate(el=>el.style.transform),'')
  assert.equal((await page.locator('#score').textContent()).replace(/\s/g,''),'1000')
  await page.keyboard.press('Space')
  assert.equal(await page.locator('#heading').textContent(),'Paus')
  const scope=await page.evaluate(()=>navigator.serviceWorker.ready.then(r=>r.scope))
  assert.equal(scope,site)
  const sourceLog=await page.evaluate(()=>window.sounds)
  console.log('Durations and playback rates',sourceLog)
  assert.ok(sourceLog.every(([,rate])=>rate===1))
  assert.ok(sourceLog.some(([duration])=>duration>90))
  assert.ok(sourceLog.some(([duration])=>Math.abs(duration-5)<.05))
  assert.deepEqual(errors,[])
  console.log('Verified public URL',site,'375x812 dance selection, Play gate, taps, arrow keys, cloud tap, 8x, flight, hold W, 1000 points, pause, PWA')
} finally { await browser.close() }
