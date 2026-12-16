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
  for(let i=0;i<60;i++) {
    await page.evaluate(async val=>{
      window.clock=val
      for(let j=0;j<3;j++) await new Promise(requestAnimationFrame)
    },i/15)
    await page.screenshot({path:'frame-'+i+'.png',clip:{x:0,y:187,width:390,height:450}})
  }
} finally { await browser.close(); await server.close() }
