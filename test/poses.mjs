import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
import sharp from 'sharp'
const server=await createServer({server:{host:'127.0.0.1',port:4173,strictPort:true}})
await server.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:375,height:812}})
  page.on('pageerror',e=>console.log(e.message))
  await page.goto('http://127.0.0.1:4173/test/poses.html')
  await page.evaluate(async()=>{
    const {Dancer}=await import('/src/dancer.js')
    const canvas=document.createElement('canvas')
    document.body.append(canvas)
    const dancer=window.dancer=new Dancer(canvas)
    await dancer.load()
    dancer.wardrobe.apply(1,false)
    dancer.resize({cx:144,y:260,s:252})
    window.paint=(g,b,x,y,w)=>{
      dancer.draw(b/2.5,b,0,false,null)
      const size=canvas.width, k=w*1.72*.78
      const bg=g.createLinearGradient(0,y,0,y+w)
      bg.addColorStop(0,'#1a0937')
      bg.addColorStop(.55,'#8e48b2')
      bg.addColorStop(1,'#29184d')
      g.fillStyle=bg
      g.fillRect(x,y,w,w)
      g.fillStyle='#be70ff'
      g.fillRect(x,y+w*.90,w,2)
      g.drawImage(canvas,0,0,size,size,x+(w-k)/2,y+(w-k)/2+.044*w,k,k)
    }
  })
  for(const style of [6,7,8,9,10,0]) {
    const data=await page.evaluate(i=>{
      const c=document.createElement('canvas'),s=140
      c.width=s*8;c.height=s*2
      const g=c.getContext('2d')
      window.dancer.reset(i)
      for(let j=0;j<16;j++)window.paint(g,j/2+.03,j%8*s,Math.floor(j/8)*s,s)
      return c.toDataURL('image/jpeg',.88).split(',')[1]
    },style)
    console.log('SHOT_d'+style+'\n'+data.match(/.{1,200}/g).join('\n')+'\nEND_SHOT')
  }
  for(const style of [6,7,8,9,10]) {
    const s=256, frames=64
    const png=await page.evaluate(({i,s,frames})=>{
      const c=document.createElement('canvas')
      c.width=s;c.height=s*frames
      const g=c.getContext('2d')
      window.dancer.reset(i)
      window.dancer.wardrobe.apply((i-5)%5,false)
      for(let j=0;j<frames;j++){
        g.save()
        g.beginPath()
        g.rect(0,j*s,s,s);g.clip()
        window.paint(g,j/8,0,j*s,s)
        g.restore()
      }
      return c.toDataURL('image/png').split(',')[1]
    },{i:style,s,frames})
    const data=await sharp(Buffer.from(png,'base64')).removeAlpha().raw().toBuffer()
    const result=await sharp(data,{raw:{width:s,height:s*frames,pageHeight:s,channels:3}})
      .webp({quality:79,delay:Array(frames).fill(50),loop:0,effort:3}).toBuffer()
    const meta=await sharp(result,{animated:true}).metadata()
    if(meta.pages!==frames)throw Error('wrong animation dimensions '+meta.pages)
    console.log('WEBP_'+style+'\n'+result.toString('base64').match(/.{1,200}/g).join('\n')+'\nEND_WEBP')
  }
}finally{await browser.close();await server.close()}
