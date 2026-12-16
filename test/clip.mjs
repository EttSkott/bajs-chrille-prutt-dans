import { chromium } from 'playwright'
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'
const server=await createServer({server:{port:5173,host:'127.0.0.1'}})
await server.listen()
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  await page.goto('http://127.0.0.1:5173/public/icon.svg')
  const frames=await page.evaluate(async()=>{
    const {drawIntro}=await import('/src/intro.js')
    const {sprites}=await import('/src/pixels.js')
    const s=sprites(), canvas=document.createElement('canvas')
    canvas.width=192
    canvas.height=366
    return Array.from({length:96},(_,i)=>{
      drawIntro(canvas,s,i/20,i>16?1:.5)
      return canvas.toDataURL('image/png').split(',')[1]
    })
  })
  frames.forEach((f,i)=>writeFileSync('frame-'+i+'.png',Buffer.from(f,'base64')))
}finally {await browser.close();await server.close()}
