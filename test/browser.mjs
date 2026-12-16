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
      const Original = window.AudioContext || window.webkitAudioContext
      window.AudioContext=class extends Original {
        constructor(...args) {
          super(...args)
          window.contexts.push(this)
        }
        createDynamicsCompressor() {
          const c=super.createDynamicsCompressor()
          window.compressor=c
          return c
        }
      }
    })
    await page.goto('http://127.0.0.1:4173/')
    await page.waitForSelector('#play:enabled',{timeout:20000})
    const shot=async label=>{
      const data=await page.screenshot({path:'test-output/'+name+'-'+label+'.jpg',type:'jpeg',quality:74})
      if(engine===chromium) console.log('SHOT_'+label+'\n'+data.toString('base64').match(/.{1,200}/g).join('\n')+'\nEND_SHOT')
    }
    await shot('menu')
    assert.equal(await page.locator('#error').isVisible(),false)
    await page.tap('#help')
    await page.tap('#confirm')
    assert.equal(await page.evaluate(()=>window.contexts.length),0)
    await page.tap('#play')
    await page.waitForSelector('body[data-state=playing]',{timeout:5000})
    await page.waitForFunction(()=>window.contexts[0].state==='running' && window.compressor.reduction<0,null,{timeout:5000})
    console.log(name,'Audio remained locked until Play, then the compressor received audio')
    await page.waitForSelector('.note',{timeout:5000})
    await shot('game')
    await page.tap('#pauseGame')
    await page.tap('#confirm')
    await page.waitForSelector('body[data-state=playing]')
    await page.keyboard.press('ArrowLeft')
    await page.tap('.pad.l3')
    await page.waitForSelector('body[data-state=result]',{timeout:24000})
    await page.tap('#confirm')
    await page.waitForSelector('body[data-state=playing]')
    assert.equal(await page.evaluate(()=>window.contexts.length),1)
    assert.equal(await page.locator('#score').textContent(),'0')
    await page.keyboard.press('Space')
    await page.click('#back')
    await page.setViewportSize({width:1366,height:768})
    await page.waitForTimeout(300)
    await shot('desktop')
    assert.deepEqual(errors,[])
    console.log(name,'passed')
  } finally { await browser.close() }
}
try {
  const results=await Promise.allSettled([run(chromium),run(webkit)])
  for(const r of results) if(r.status==='rejected') { console.error(r.reason);process.exitCode=1 }
} finally { await server.close() }
