import { chromium } from 'playwright'
import { createServer } from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5173,strictPort:true}})
await server.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  page.on('pageerror',e=>console.error('ERROR',e.stack))
  page.on('console',m=>console.log('Console',m.text().slice(0,400)))
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForSelector('#play:enabled',{timeout:15000})
  const shot=async label=>{
    const data=await page.screenshot({path:'tmp/'+label+'.jpg',type:'jpeg',quality:85})
    console.log('SHOT_'+label+'\n'+data.toString('base64').match(/.{1,200}/g).join('\n')+'\nEND_SHOT')
  }
  await shot('menu')
  await page.tap('#play')
  await page.waitForSelector('body[data-state=playing]',{timeout:8000})
  console.log('Playing')
  await page.evaluate(async()=>{
    const {Dancer}=await import('/src/dancer.js')
    const {Stage}=await import('/src/stage.js')
    const {names}=await import('/src/moves.js')
    const {song}=await import('/src/song.js')
    const chart=song()
    let actor,scene
    const draw=Dancer.prototype.draw
    const stageDraw=Stage.prototype.draw
    Dancer.prototype.draw=function(){actor=this}
    Stage.prototype.draw=function(){scene=this}
    while(!actor) await new Promise(requestAnimationFrame)
    console.log('Triangles',actor.renderer.info.render.triangles,'draws',actor.renderer.info.render.calls)
    const buttons=document.querySelectorAll('.pad')
    window.showMove=async (i,beat,hit)=>{
      const t=performance.now()/1000
      actor.style=i
      actor.event={t:t-.135,lane:hit,miss:hit===4}
      if(hit===-1) actor.reset()
      scene.particles=[]
      if(hit>=0 && hit<4) scene.puff(t-.16,hit,i)
      stageDraw.call(scene,t,beat)
      draw.call(actor,t,beat,0,true)
      document.querySelector('#dance').textContent=names[i]
    }
  })
  for(const [label,i,beat,lane] of [['shuffle',0,4.52,-1],['kick',0,5.25,0],['squat',1,10.6,1],['rocket',2,14.4,2],['lean',3,20.2,3],['miss',0,5.4,4]]) {
    await page.evaluate(args=>window.showMove(...args),[i,beat,lane])
    await shot(label)
  }
} finally { await browser.close(); await server.close() }
