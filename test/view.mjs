import { chromium } from 'playwright'
import { preview } from 'vite'
const server=await preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 page.on('pageerror',e=>console.error(e.message))
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,250))})
 const shot=async label=>{
   await page.waitForTimeout(360)
   const jpg=await page.screenshot({type:'jpeg',quality:86})
   console.log('SHOT_'+label+'\n'+jpg.toString('base64').match(/.{1,200}/g).join('\n')+'\nEND_SHOT')
 }
 await page.goto('http://127.0.0.1:4173/')
 await page.tap('#skipIntro')
 await page.waitForSelector('#skins:enabled',{timeout:14000})
 await shot('menu')
 await page.tap('#skins')
 await page.tap('#portrait')
 await shot('paint')
 await page.tap('#clown')
 await shot('face')
 await page.tap('#portrait')
 for(let i=0;i<5;i++){
   await page.locator('#swatches button').nth(i).tap()
   await shot('skin'+i)
 }
 await page.setViewportSize({width:320,height:568})
 await shot('small')
 await page.tap('#ready')
 await shot('smallmenu')
 await page.setViewportSize({width:844,height:390})
 await shot('wide')
 await page.tap('#skins')
 await shot('wideskin')
} finally { await browser.close(); await server.close() }
