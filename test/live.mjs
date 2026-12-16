import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const site='https://ettskott.github.io/bajs-chrille-prutt-dans/'
for(let attempt=0;attempt<48;attempt++) {
  if(await fetch(site).then(r=>r.text()).then(s=>s.includes('id="dancePicker"')).catch(()=>false)) break
  if(attempt===47)throw Error('Still waiting for the dance picker to go public')
  await new Promise(r=>setTimeout(r,6000))
}
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{ if(m.text().includes('Shader Error')) errors.push(m.text()) })
  await page.addInitScript(()=>{
    window.playhead=0
    window.AudioContext=class extends window.AudioContext {
      get currentTime(){ return window.playhead }
    }
  })
  const checkLabels=async()=>{
    const clipped=await page.locator('#danceList button').evaluateAll(list=>list.filter(el=>el.clientWidth+1<el.scrollWidth).map(el=>el.textContent))
    console.log("Labels extending past buttons",JSON.stringify(clipped))
    assert.deepEqual(clipped,[])
  }
  const read=id=>page.locator('#'+id).textContent()
  const wait=async time=>page.evaluate(async t=>{
    window.playhead=t+.18
    for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)
  },time)
  const open=async()=>{
    await page.goto(site,{waitUntil:'domcontentloaded'})
    if(await page.locator('#skipIntro').isVisible()) await page.tap('#skipIntro',{timeout:5000}).catch(()=>{})
    await page.waitForSelector('#skins:enabled')
  }
  const capture=async (label)=>{
    const jpg=await page.screenshot({type:'jpeg',quality:81})
    console.log('SHOT_'+label+'\n'+jpg.toString('base64').match(/.{1,200}/g).join('\n')+'\nEND_SHOT')
  }
  await open()
  assert.equal(await read('styleName'),'Hakkefis')
  assert.equal(await read('songLabel'),'Hardstyle')
  await capture('dancehome')
  await page.tap('#styleName')
  await capture('dancelist')
  await checkLabels()
  assert.equal(await page.locator('#danceList button[aria-pressed]').count(),11)
  await page.tap('#autoDance')
  for(const [index,name] of ['Mirin’ Muzz','Running Man','Liquid Lock','Jumpstyle','Melbourne Shuffle'].entries()) {
    if(index)await page.tap('#styleName')
    await page.locator('#danceList button').nth(index+6).tap()
    assert.equal(await read('styleName'),name)
    await page.evaluate(()=>window.playhead+=.55)
    await page.waitForTimeout(140)
    if(index===3)await capture('jump')
  }
  await page.tap('#skins')

  await page.tap('#clown')
  const labels=['Original','Bassdasset','Neonkräks','Folkhemsfis','Kalsongkungen']
  for(const [i,name] of labels.entries()) {
    await page.locator('#swatches button').nth(i).tap()
    assert.equal(await read('styleName'),name)
    assert.equal(await page.locator('#clown').getAttribute('aria-pressed'),'false')
    await page.waitForTimeout(220)

  }
  await page.tap('#portrait')
  await page.tap('#ready')
  await open()
  assert.equal(await read('styleName'),'Melbourne Shuffle')
  await page.tap('#skins')
  assert.equal(await read('styleName'),'Kalsongkungen')
  assert.equal(await page.locator('#clown').getAttribute('aria-pressed'),'false')
  await page.tap('#clown')
  assert.equal(await page.locator('#clown').getAttribute('aria-pressed'),'true')
  await page.tap('#clown')
  await page.tap('#ready')
  await page.tap('#play')
  await page.waitForSelector('body[data-state=playing]')
  await wait(.42)
  await page.tap('#dj')
  await wait(.71)
  assert.match(await read('shout'),/jobbar/)
  await wait(2.015)
  await page.tap('.pad.l0')
  await wait(2.83)
  await page.keyboard.press('ArrowRight')
  assert.equal(await read('score'),'200')
  await page.keyboard.press('Space')
  await page.tap('#back')
  await page.tap('#songs')
  assert.equal(await read('songLabel'),'Baktryck')
  await page.tap('#play')
  await page.waitForSelector('body[data-state=playing]')
  await page.tap('#pauseGame')
  await page.tap('#back')
  await page.setViewportSize({width:320,height:568})
  await page.tap('#styleName')
  await capture('small')
  await checkLabels()
  await page.tap('#closePicker')
  await page.setViewportSize({width:812,height:375})
  await page.tap('#styleName')
  await capture('landscape')
  await checkLabels()
  await page.tap('#closePicker')
  await page.close()
  // Verify the live Hardstyle music by measuring the output on a separate, real clock.
  const real=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true})
  real.on('pageerror',e=>errors.push(e.message))
  await real.addInitScript(()=>{
    window.played=[]
    window.AudioContext=class extends window.AudioContext {
      createBufferSource() {
        const s=super.createBufferSource(), start=s.start.bind(s)
        s.start=(...args)=>{
          if(s.buffer?.duration>50) {
            const item={duration:s.buffer.duration,ended:false}
            window.played.push(item)
            s.addEventListener('ended',()=>item.ended=true)
          }
          return start(...args)
        }
        return s
      }
      createWaveShaper() {
        const n=super.createWaveShaper(), meter=this.createAnalyser()
        n.connect(meter)
        const b=new Float32Array(2048)
        window.peak=0
        setInterval(()=>{
          meter.getFloatTimeDomainData(b)
          for(const x of b)window.peak=Math.max(window.peak,Math.abs(x))
        },40)
        return n
      }
    }
  })
  await real.goto(site,{waitUntil:'domcontentloaded'})
  await real.waitForSelector('#intro',{state:'hidden',timeout:20000})
  if(!(await real.evaluate(()=>window.played.length)))await real.touchscreen.tap(180,305)
  await real.waitForFunction(()=>window.played.length===1 && window.peak>.015)
  await real.tap('#play')
  await real.waitForSelector('body[data-state=playing]')
  await real.waitForFunction(()=>window.played[0].ended)
  await real.evaluate(()=>window.peak=0)
  await real.waitForTimeout(3000)
  const data=await real.evaluate(()=>({peak:window.peak,played:window.played}))
  console.log('Verified public Hardstyle audio',JSON.stringify(data))
  assert.ok(data.peak>.02 && data.peak<1)
  assert.equal(data.played.length,2)
  assert.ok(data.played.every(t=>Math.abs(t.duration-60)<.1) && !data.played[1].ended)
  assert.deepEqual(errors,[])
  console.log('Verified public URL',site,'11 dances, solo persisted, 5 outfits, no clown, reload, DJ, touch + keyboard, 200 points, both games started')
} finally { await browser.close() }
