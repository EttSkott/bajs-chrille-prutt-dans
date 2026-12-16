// Run the entire faster chart on a controlled clock, including the wardrobe,
// persistence, flush gag, stage drops and separate records.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {song} from '../src/song.js'
const server=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
  await mkdir('test-output',{recursive:true})
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('console',m=>{ if(m.type()==='error') {errors.push(m.text().slice(0,800));console.error(m.text().slice(0,800))} })
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await page.addInitScript(()=>{
    window.playhead=0
    performance.now=()=>window.playhead*1000
    window.AudioContext=class extends window.AudioContext {
      get currentTime(){ return window.playhead }
    }
  })
  const capture=async name=>{
    await page.waitForTimeout(170)
    const jpg=await page.screenshot({path:'test-output/'+name+'.jpg',type:'jpeg',quality:85})
    if(process.env.REVIEW_FRAMES) console.log('SHOT_'+name+'\n'+jpg.toString('base64').match(/.{1,200}/g).join('\n')+'\nEND_SHOT')
  }
  const read=id=>page.locator('#'+id).textContent()
  const wait=async time=>page.evaluate(async t=>{
    window.playhead=t+.18
    for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)
  },time)
  const open=async()=>{
    await page.goto('http://127.0.0.1:4173/')
    await page.tap('#skipIntro')
    await page.waitForSelector('#skins:enabled')
  }
  await open()
  assert.equal(await read('styleName'),'Hakkefis')
  await page.tap('#styleName')
  assert.equal(await page.locator('#danceList button[aria-pressed]').count(),11)
  await capture('picker')
  await page.tap('#autoDance')
  await page.locator('#danceList button').nth(6).tap()
  assert.equal(await read('styleName'),'Mirin’ Muzz')
  await page.tap('#skins')
  await page.tap('#clown')
  await page.locator('#swatches button').nth(1).tap()
  await page.tap('#portrait')
  await capture('bare')
  await page.tap('#ready')
  await open()
  assert.equal(await read('styleName'),'Mirin’ Muzz')
  await page.tap('#skins')
  assert.equal(await read('styleName'),'Bassdasset')
  assert.equal(await page.locator('#clown').getAttribute('aria-pressed'),'false')
  await capture('wardrobe')
  await page.tap('#ready')
  await capture('hardstyle')
  await page.tap('#play')
  await page.waitForSelector('body[data-state=playing]')
  const chart=song(true)
  await wait(.42)
  await page.tap('#dj')
  await wait(.71)
  assert.match(await read('shout'),/jobbar/)
  assert.equal(await read('score'),'0')
  await capture('flush')
  let previous=0
  for(const beat of [5.47,6.45,36.5,41.27,46.6,104.9,136.3,146]) {
    const notes=chart.notes.filter(n=>n.beat>previous && n.beat<=beat)
    await page.evaluate(chunk=>{
      for(const note of chunk) {
        window.playhead=note.time+.18
        const pad=document.querySelectorAll('.pad')[note.lane]
        pad.dispatchEvent(new PointerEvent('pointerdown',{pointerId:7,pointerType:'touch'}))
        if(note.end) window.playhead=note.end+.17
        pad.dispatchEvent(new PointerEvent('pointerup',{pointerId:7,pointerType:'touch'}))
      }
    },notes)
    await wait(Math.max(chart.atBeat(beat),notes.at(-1)?.end??0))
    await capture('step'+Math.floor(beat))
    if(beat>40)assert.equal(await read('dance'),'Mirin’ Muzz')
    previous=beat
  }
  await wait(61)
  await page.waitForSelector('body[data-state=result]')
  assert.equal(await read('heading'),'Låten klar!')
  assert.match(await read('details'),/Spolningar 1/)
  assert.match((await read('details')).replace(/\s/g,''),/39500p/)
  await capture('receipt')
  await page.tap('#back')
  assert.equal((await read('high')).replace(/\s/g,''),'39500')
  await page.tap('#songs')
  assert.equal(await read('songLabel'),'Baktryck')
  assert.equal(await read('high'),'0')
  await page.tap('#songs')
  assert.equal((await read('high')).replace(/\s/g,''),'39500')
  await page.tap('#styleName')
  await page.tap('#autoDance')
  await page.tap('#surprise')
  assert.notEqual(await read('styleName'),'Mirin’ Muzz')
  assert.deepEqual(errors,[])
  console.log('Passed pinned dance, random, Hardstyle, outfits, face switch, DJ, full chart and independent records')
} finally { await browser.close(); await server.close() }
