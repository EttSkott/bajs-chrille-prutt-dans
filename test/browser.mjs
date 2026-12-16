import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const server = await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
await mkdir('test-output',{recursive:true})
async function run(engine) {
  const name=engine.name()
  const browser=await engine.launch({args:engine===chromium?['--enable-unsafe-swiftshader']:[]})
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
    const errors=[]
    page.on('pageerror', e=>{ errors.push(e.message); console.error(name,e.message) })
    page.on('console', m=>{ if(m.type()==='error') console.error(name,m.text().slice(0,400)) })
    await page.addInitScript(()=>{
      window.contexts=[]
      window.tracks=[]
      const Original = window.AudioContext || window.webkitAudioContext
      window.AudioContext=class extends Original {
        constructor(...args) {
          super(...args)
          window.contexts.push(this)
        }
        createWaveShaper() {
          const ceiling=super.createWaveShaper()
          const meter=this.createAnalyser()
          ceiling.connect(meter)
          meter.fftSize=4096
          const block=new Float32Array(meter.fftSize)
          window.peak=0
          setInterval(()=>{
            meter.getFloatTimeDomainData(block)
            for(const x of block) window.peak=Math.max(window.peak,Math.abs(x))
          },40)
          return ceiling
        }
        createBufferSource() {
          const s=super.createBufferSource(), start=s.start.bind(s)
          s.start=(...args)=>{
            const duration=s.buffer.duration
            if(duration>55) {
              const track={duration,ended:false}
              window.tracks.push(track)
              s.addEventListener('ended',()=>track.ended=true)
            }
            return start(...args)
          }
          return s
        }
      }
    })
    await page.goto('http://127.0.0.1:4173/')
    await page.waitForSelector('#play:enabled',{timeout:20000})
    const shot=async label=>{
      await page.screenshot({path:'test-output/'+name+'-'+label+'.jpg',type:'jpeg',quality:74})
    }
    await page.waitForSelector('#intro',{state:'hidden',timeout:8500})
    await page.waitForFunction(()=>window.contexts.length===1)
    const blocked=await page.evaluate(()=>window.contexts[0].state!=='running')
    if(blocked) await page.touchscreen.tap(195,330)
    await page.waitForFunction(()=>window.tracks.length===1 && window.peak>.015)
    console.log(name,blocked?'Started on first touch':'Started automatically without a gesture')
    await shot('menu')
    assert.equal(await page.locator('#musicToggle').getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('#mixName').textContent(),'Muzzing 01')
    await page.tap('#nextMix')
    await page.waitForFunction(()=>window.tracks.length===2 && window.tracks[0].ended)
    assert.equal(await page.locator('#mixName').textContent(),'Muzzing 02')
    await page.tap('#musicToggle')
    await page.waitForFunction(()=>window.tracks[1].ended)
    await page.touchscreen.tap(195,330)
    await page.waitForTimeout(150)
    assert.equal(await page.evaluate(()=>window.tracks.length),2)
    await page.tap('#musicToggle')
    await page.waitForFunction(()=>window.tracks.length===3)
    assert.ok(await page.evaluate(()=>window.tracks.every(t=>Math.abs(t.duration-60)<.15)))
    console.log(name,'Intro, menu music, change, manual pause and resume passed')
    assert.equal(await page.locator('#error').isVisible(),false)
    assert.equal(await page.locator('#styleName').textContent(),'Hakkefis')
    await page.tap('#styleName')
    await page.locator('#danceList button').nth(9).tap()
    assert.equal(await page.locator('#styleName').textContent(),'Jumpstyle')
    await page.tap('#skins')
    await page.tap('#clown')
    await page.locator('#swatches button').nth(1).tap()
    await page.tap('#portrait')
    assert.equal(await page.locator('#styleName').textContent(),'Bassdasset')
    assert.equal(await page.locator('#clown').getAttribute('aria-pressed'),'false')
    await shot('closet')
    await page.tap('#ready')
    await page.tap('#songs')
    assert.equal(await page.locator('#songLabel').textContent(),'Baktryck')
    const current=await page.locator('#styleName').textContent()
    assert.equal(current,'Muskelfis Muzz')
    await page.tap('#previousStyle')
    assert.equal(await page.locator('#styleName').textContent(),'Melbourne Shuffle')
    await page.locator('#nextStyle').focus()
    await page.keyboard.press('Enter')
    assert.equal(await page.locator('#styleName').textContent(),current)
    await page.tap('#help')
    await page.tap('#confirm')
    await page.tap('#play')
    await page.waitForSelector('body[data-state=playing]',{timeout:5000})
    await page.waitForFunction(()=>window.contexts[0].state==='running' && window.tracks.some(t=>t.duration>90) &&
      window.tracks.filter(t=>t.duration<65).every(t=>t.ended),null,{timeout:6000})
    await page.evaluate(()=>{window.peak=0})
    await page.waitForFunction(()=>window.peak>.025,null,{timeout:5000})
    console.log(name,'Menu sources ended and Baktryck audible after Play')
    await page.waitForSelector('.note',{timeout:5000})
    await shot('game')
    await page.tap('#pauseGame')
    await page.locator('#volume').fill('65')
    await page.tap('#silence')
    assert.equal(await page.locator('#silence').textContent(),'Slå på')
    await page.tap('#silence')
    await page.tap('#confirm')
    await page.waitForSelector('body[data-state=playing]')
    // Drive the visible notes from the actual target centers, independent
    // of chart data. A slow software GPU may miss an individual window.
    const used=await page.evaluate(async () => {
      const used=new Set()
      const seen=new WeakSet()
      const deadline=performance.now()+10500
      while (used.size<2 && performance.now()<deadline) {
        await new Promise(requestAnimationFrame)
        for(const note of document.querySelectorAll('.note')) {
          if (seen.has(note)) continue
          const lane=Number(note.style.getPropertyValue('--lane'))
          const pad=document.querySelectorAll('.pad')[lane]
          const a=note.getBoundingClientRect(), b=pad.getBoundingClientRect()
          if (a.y+a.height/2 < b.y+b.height/2-12) continue
          seen.add(note)
          const score=document.querySelector('#score').textContent
          if (!used.has('key')) {
            document.dispatchEvent(new KeyboardEvent('keydown',{code:['KeyA','KeyS','KeyW','KeyD'][lane]}))
            document.dispatchEvent(new KeyboardEvent('keyup',{code:['KeyA','KeyS','KeyW','KeyD'][lane]}))
            if (document.querySelector('#score').textContent!==score) used.add('key')
          } else {
            pad.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',pointerId:6}))
            pad.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',pointerId:6}))
            if (document.querySelector('#score').textContent!==score) used.add('touch')
          }
        }
      }
      return [...used]
    })
    console.log(name,'scored with',used)
    assert.deepEqual(used,['key','touch'])
    await page.keyboard.press('ArrowLeft')
    await page.tap('.pad.l3')
    await page.waitForSelector('body[data-state=result]',{timeout:42000})
    assert.equal(await page.locator('#heading').textContent(),'Game over')
    assert.equal(await page.locator('.note').count(),0)
    const peak=await page.evaluate(()=>window.peak)
    console.log(name,'peak after limiting:',peak)
    assert.ok(peak>.025 && peak<1)
    await shot('gameover')
    await page.tap('#confirm')
    await page.waitForSelector('body[data-state=playing]')
    assert.equal(await page.evaluate(()=>window.contexts.length),1)
    assert.equal(await page.locator('#score').textContent(),'0')
    await page.keyboard.press('Space')
    await page.click('#back')
    await page.waitForFunction(()=>window.tracks.some(t=>t.duration<65 && !t.ended))
    assert.notEqual(await page.locator('#high').textContent(),'0')
    await page.setViewportSize({width:1366,height:768})
    await page.waitForTimeout(300)
    await shot('desktop')
    if(engine===chromium) {
      await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
      await page.context().setOffline(true)
      await page.reload({waitUntil:'domcontentloaded'})
      await page.waitForSelector('#play:enabled',{timeout:15000})
      assert.equal(await page.locator('#error').isVisible(),false)
      console.log(name,'loaded the model and music offline')
    }
    assert.deepEqual(errors,[])
    console.log(name,'passed')
  } finally { await browser.close() }
}
try {
  const results=await Promise.allSettled([run(chromium),run(webkit)])
  for(const r of results) if(r.status==='rejected') { console.error(r.reason);process.exitCode=1 }
} finally { await server.close() }
