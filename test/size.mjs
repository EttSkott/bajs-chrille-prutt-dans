import sharp from 'sharp'
import { chromium } from 'playwright'
import {preview} from 'vite'
const server=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
function shot(label,jpg) {
  console.log('SHOT_'+label+'\n'+jpg.toString('base64').match(/.{1,200}/g).join('\n')+'\nEND_SHOT')
}
try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  page.on('pageerror',e=>console.error(e.message))
  await page.addInitScript(()=>{ window.clock=0; performance.now=()=>window.clock*1000 })
  await page.goto('http://127.0.0.1:4173/')
  await page.waitForSelector('#play:enabled',{timeout:12000})
  for(const [w,h] of [[320,568],[844,390],[412,915]]) {
    await page.setViewportSize({width:w,height:h})
    await page.evaluate(async val=>{window.clock=val;for(let i=0;i<4;i++) await new Promise(requestAnimationFrame)},3.5)
    shot('size'+w,await page.screenshot({type:'jpeg',quality:81}))
  }
} finally { await browser.close(); await server.close() }
