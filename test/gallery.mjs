// Deterministic portrait captures. Only this test advances the audio clock
// manually. browser.mjs exercises actual playback, input and the audio gate.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { song } from '../src/song.js'
import { names } from '../src/moves.js'

const server=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
  await mkdir('test-output',{recursive:true})
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error') console.error(m.text().slice(0,200))})
  await page.addInitScript(()=>{
    window.playhead=0
    // Keep particle lifetimes independent of screenshot speed on the software GPU.
    performance.now=()=>window.playhead*1000
    window.AudioContext=class extends window.AudioContext {
      get currentTime(){ return window.playhead }
    }
  })
  await page.goto('http://127.0.0.1:4173/')
  await page.tap('#skipIntro')
  await page.waitForSelector('#intro',{state:'hidden'})
  await page.waitForSelector('#play:enabled',{timeout:15000})
  await page.tap('#songs')
  assert.equal(await page.locator('#songLabel').textContent(),'Baktryck')
  assert.equal(await page.locator('#styleName').textContent(),names[0])
  for(const name of names.slice(1)) {
    await page.tap('#nextStyle')
    assert.equal(await page.locator('#styleName').textContent(),name)
  }
  await page.locator('#nextStyle').focus()
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('#styleName').textContent(),names[0])
  await page.tap('#sound')
  await page.tap('#play')
  await page.waitForSelector('body[data-state=playing]',{timeout:8000})
  const chart=song()
  const capture=async label=>{
    const jpg=await page.screenshot({path:'test-output/'+label+'.jpg',type:'jpeg',quality:84})
    if(process.env.REVIEW_FRAMES) console.log('SHOT_'+label+'\n'+jpg.toString('base64').match(/.{1,200}/g).join('\n')+'\nEND_SHOT')
  }
  const jump=async t=>page.evaluate(async t=>{
    window.playhead=t+.18
    for(let i=0;i<3;i++) await new Promise(requestAnimationFrame)
  },t)
  const first=chart.notes[0]
  await jump(first.time)
  await page.tap('.pad.l'+first.lane)
  assert.equal(await page.locator('#combo').textContent(),'1×')
  let previous=1
  for(const n of [5,8,9,11,18,25,33,40,chart.notes.length]) {
    if(n===9) {
      // Hold across the first combo with a real W key. Check that the rocket
      // continues through the hit and returns to the stage after landing.
      const hold=chart.notes[8]
      assert.equal(hold.lane,2)
      await jump(hold.time)
      await page.keyboard.down('w')
      await jump(hold.time+.16)
      assert.equal(await page.locator('.pad.holding').count(),1)
      assert.equal(await page.locator('#dance.inFlight').count(),1)
      await capture('mega')
      await jump(hold.time+.8)
      await capture('landing')
      await jump(hold.end-.02)
      await page.keyboard.up('w')
      assert.equal(await page.locator('.pad.holding').count(),0)
      assert.equal(await page.locator('#chrille').evaluate(el=>el.style.transform),'')
      previous=9
    }
    const notes=chart.notes.slice(previous,n)
    const result=await page.evaluate(async notes=>{
      for(const note of notes) {
        window.playhead=note.time+.18
        const pad=document.querySelectorAll('.pad')[note.lane]
        if(note.end) {
          window.playhead=note.time-.28
          await new Promise(requestAnimationFrame)
          await new Promise(requestAnimationFrame)
          window.playhead=note.time+.18
        }
        const key=note.end && note.lane===2
        if(key) document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
        else pad.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',pointerId:5}))
        if(note.end) {
          if(!pad.classList.contains('holding')) throw Error('Hold did not start')
          window.playhead=note.end+.16
        }
        if(key) document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
        else pad.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',pointerId:5}))
      }
      window.playhead+=.14
      await new Promise(requestAnimationFrame)
      return [document.querySelector('#dance').textContent,document.querySelector('#combo').textContent]
    },notes)
    assert.deepEqual(result,[names[Math.floor(n/8)%names.length],n+'×'])
    if(n<chart.notes.length) {
      await page.waitForTimeout(85)
      await capture('combo-'+n)
      if(n===5) {
        const cloud=page.locator('.gas').last()
        const rect=await cloud.boundingBox({timeout:3000})
        await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2)
        await page.waitForFunction(()=>document.querySelector('#chrille').style.transform.includes('scale('),null,{timeout:3000})
        assert.equal(await page.locator('#combo').textContent(),'5×')
        await page.evaluate(()=>window.playhead+=.28)
        await page.waitForTimeout(110)
        await capture('flight')
      }
      if(n===8) {
        await jump(chart.notes[8].time-.26)
        await page.waitForSelector('.tail',{timeout:3500})
        await capture('hold')
      }
      if(n===9) assert.equal((await page.locator('#score').textContent()).replace(/\s/g,''),'1000')
    }
    previous=n
  }
  await page.evaluate(()=>window.playhead=97)
  await page.waitForSelector('body[data-state=result]',{timeout:4000})
  assert.equal(await page.locator('#heading').textContent(),'Låten klar!')
  assert.equal(await page.locator('.note').count(),0)
  assert.deepEqual(errors,[])
  console.log('Passed full chart, all dances and empty track on win')
} finally { await browser.close(); await server.close() }
