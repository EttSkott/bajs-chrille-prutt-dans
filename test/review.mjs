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
  const cells=[]
  let count=0
  for(const pose of [[0,.5,1.2,2.4,3.55,4.5,5.5,6.65],[.5,1.5,2.5,3.5],[0,1.15,2.55,3.05],[.3,1,1.55,3.6],[0,.58,1.4,1.97]]) {
    const start=await page.evaluate(()=>window.clock)
    for(const beat of pose) {
      await page.evaluate(async val=>{window.clock=val; for(let i=0;i<4;i++) await new Promise(requestAnimationFrame)},start+beat/2)
      const png=await page.screenshot()
      if(count===7) shot('menu',await sharp(png).jpeg({quality:79}).toBuffer())
      const input=await sharp(png).extract({left:35,top:201,width:320,height:417}).resize(209).toBuffer()
      cells.push({left:209*(count%4),top:273*Math.floor((count%8)/4),input})
      count++
      if(count%8===0) {
        shot('strip'+count,await sharp({create:{width:836,height:546,channels:3,background:'black'}}).composite(cells).jpeg({quality:81}).toBuffer())
        cells.length=0
      }
    }
    await page.tap('#nextStyle')
  }
} finally { await browser.close(); await server.close() }
