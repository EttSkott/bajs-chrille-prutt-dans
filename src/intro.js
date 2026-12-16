import { sprites } from './pixels.js'

const {sin,cos,min,max,round,PI}=Math
const clip=v=>max(0,min(1,v))
function ease(v) { const x=clip(v);return x*x*(3-2*x) }
const ink='#090820', lime='#d7ff32', ice='#42f8ff', pink='#ff3796', white='#fff6df'

// Bitmap lettering stays sharp even before web fonts have loaded.
const font={
  T:[31,31,4,4,4,4,4],i:[4,0,12,4,4,4,14],c:[0,0,15,16,16,16,15],
  L:[16,16,16,16,16,16,31],e:[0,0,14,17,31,16,15],a:[0,0,14,1,15,17,15],
  d:[1,1,15,17,17,17,15],p:[0,0,30,17,17,30,16,16],r:[0,0,22,25,16,16,16],
  o:[0,0,14,17,17,17,14],g:[0,0,15,17,17,15,1,14],m:[0,0,26,21,21,21,21],
  I:[31,4,4,4,4,4,31],N:[17,25,25,21,19,19,17],C:[15,16,16,16,16,16,15],
  '.':[0,0,0,0,0,6,6],O:[14,17,17,17,17,17,14],A:[14,17,17,31,17,17,17],
  D:[30,17,17,17,17,17,30],G:[15,16,16,23,17,17,15],F:[31,16,16,30,16,16,16],
  P:[30,17,17,30,16,16,16],'!':[4,4,4,4,4,0,4]
}

function label(g,word,x,y,k,light,lower=light) {
  const left=round(x-(word.length*6-1)*k/2)
  for(const [index,char] of [...word].entries()) {
    font[char]?.forEach((bits,row)=>{
      g.fillStyle=row<4?light:lower
      for(let j=0;j<5;j++) if(bits&(16>>j)) g.fillRect(left+(index*6+j)*k,round(y)+row*k,k,k)
    })
  }
}

function city(g,w,h,t,floor) {
  const horizon=floor-12
  const sky=g.createLinearGradient(0,0,0,horizon)
  for(const [pos,color] of [[0,'#070824'],[.46,'#29105a'],[.78,'#962297'],[1,'#ff577b']]) sky.addColorStop(pos,color)
  g.fillStyle=sky;g.fillRect(0,0,w,h)
  for(let i=0;i<120;i++) {
    const x=(i*173)%w, y=(i*i*31+29)%horizon
    g.fillStyle=sin(t*3+i*8)>.22?'#fff5fb':'#a572dc'
    g.fillRect(x,y,1,1)
    if(i%11===1) {g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3)}
  }
  for(let i=0;i<3;i++) {
    const x=round(((t*.36+i*.31)%1)*w*1.6)-32
    const y=round(.054*h+(i+1)*.025*h+x*.13)
    for(let j=0;j<20;j++) {
      g.fillStyle=j===0?white:j<6?ice:'#7160b2'
      g.fillRect(x-2*j,y-round(j*.42),2,1)
    }
  }
  const r=min(64,round(h*.176))
  for(let j=-r;j<=r;j++) {
    if(j>-18 && (j+18)%7<2)continue
    const width=round(Math.sqrt(r*r-j*j))
    g.fillStyle=['#fff5ac','#ffca68','#ff9156','#ff6059','#ff3a85','#ed278a'][min(5,Math.floor((j+r)*3/r))]
    g.fillRect(w/2-width,horizon-r+10+j,width*2,1)
  }
  for(const layer of [0,1]) {
    for(let i=-1;i<w/13+2;i++) {
      const x=13*i+layer*7,y=horizon-round(11+Math.abs(sin(i*37+layer))*29+min(28,Math.abs(x-w/2)*.23)-layer*12)
      g.fillStyle=layer?'#130d37':'#452165'
      g.fillRect(x,y,12,horizon-y);g.fillRect(x+4,y-4,5,4)
      if(i%3===0) {g.fillRect(x+6,y-15,1,15);g.fillStyle=pink;g.fillRect(x+6,y-15,1,2)}
      g.fillStyle=layer?'#62368e':'#ac52ab';g.fillRect(x,y,1,horizon-y)
      for(let j=3;j<horizon-y;j+=5) for(let k=2;k<11;k+=3) {
        if(sin(i*12+j*k)<.05) continue
        g.fillStyle=(j+i)%3?'#7b54bd':layer?'#50cef6':'#f98b93'
        g.fillRect(x+k,y+j,2,2)
      }
    }
  }
  g.fillStyle='#160b34';g.fillRect(0,horizon,w,h-horizon)
  g.fillStyle=pink;g.fillRect(0,horizon,w,2)
  for(let j=1;j<16;j++) {
    const f=(j+t*.95)%16/16
    g.fillStyle='#58217d'
    g.fillRect(0,round(horizon+(h-horizon)*f*f),w,1)
  }
  g.strokeStyle='#7c2698'
  g.beginPath()
  for(let i=-22;i<23;i++){g.moveTo(w/2+i*11,horizon);g.lineTo(w/2+i*57,h)}
  g.stroke()
}

function limb(g,points,width,color,rim) {
  g.lineJoin='round'
  g.lineCap='round'
  g.beginPath()
  for(const [x,y] of points) g.lineTo(x,y)
  for(const [size,tint] of [[width+4,ink],[width,rim],[width-3,color]]) {
    g.lineWidth=size;g.strokeStyle=tint;g.stroke()
  }
}

function boss(g,s,t,wind,kick,zoom) {
  const bounce=round(1.5*sin(t*8)*(1-zoom)+wind*6)
  const hip=-28+bounce
  // Back leg planted. The front knee rises before the boot whips out.
  const bootX=round(12-17*wind+30*kick)
  const bootY=round(-5-8*wind-34*kick)
  limb(g,[[-6,hip],[-12,-17],[-14,-5]],10,'#232244','#504487')
  limb(g,[[6,hip],[14+7*wind+10*kick,-17-10*wind-22*kick],[bootX,bootY]],10,'#242543','#624178')
  for(const [x,y,d] of [[-14,-5,-1],[bootX,bootY,1]]) {
    g.save();g.translate(x,y)
    if(d===1) g.rotate(kick*-1.03)
    g.scale(d,1)
    g.fillStyle=ink;g.fillRect(-6,-5,13,10);g.fillRect(6,-2,7,7)
    g.fillStyle='#635e93';g.fillRect(-4,-4,9,5);g.fillRect(3,0,8,2)
    g.fillStyle=d===1?lime:ice;g.fillRect(-5,2,17,2)
    g.fillStyle=white;g.fillRect(0,-2,5,1)
    g.restore()
  }
  g.save()
  g.translate(round(4*wind-5*kick),bounce)
  g.rotate(-.22*kick+.12*wind)
  for(const d of [-1,1]) {
    const guard=1-zoom
    const x=d*(21+9*kick+5*wind)*guard+d*13*zoom
    const y=-32-guard*(d>0?16:6)-kick*6-zoom*2
    limb(g,[[d*13,-50],[d*(20+6*kick),-35],[x,y]],10,'#29274e',d>0?'#ab3576':'#4b7aa8')
    g.fillStyle=ink;g.fillRect(x-6,y-6,13,12)
    g.fillStyle='#624787';g.fillRect(x-4,y-4,9,7)
    g.fillStyle=d>0?pink:ice;g.fillRect(x-4,y-4,8,2)
  }
  g.drawImage(s.jacket,-22,-57)
  const shine=round((t*8)%9)
  g.drawImage(s.hood[min(3,shine)],-23+round(2*(1-zoom)),-88+round(wind*4+sin(t*6)))
  g.restore()
}

function head(g,s,t,x,y) {
  g.save()
  g.translate(x,y);g.rotate(t>0?t*16:sin(t*7)*.15)
  g.drawImage(s.head,-18,-22)
  g.restore()
}

function impact(g,t,x,y) {
  if(t<0||t>.62)return
  const p=t/.62
  for(let i=0;i<12;i++){
    const a=PI*i/6
    const size=round((1-p)*(i%2?7:11))
    const dx=x+round(cos(a)*(11+p*52)),dy=y+round(sin(a)*(9+p*36))
    g.fillStyle=i%2?lime:white
    g.fillRect(dx-size/2,dy-size/2,size,size)
  }
  g.save()
  g.translate(x,y-40-t*42);g.rotate(-.15)
  g.globalAlpha=clip((1-p)*3)
  for(let d=-2;d<=2;d++) {
    label(g,'POFF!',d,2,2,ink)
    label(g,'POFF!',d,-1,2,ink)
  }
  label(g,'POFF!',0,0,2,white,lime)
  g.restore()
}

export function drawIntro(canvas,s,t,loaded) {
  const g=canvas.getContext('2d')
  const {width:w,height:h}=canvas
  g.imageSmoothingEnabled=false
  const floor=round(h*.595), mid=w/2, hit=t-1.23
  const wind=ease((t-.52)/.5)*(1-ease((t-1.04)/.16))
  const kick=ease((t-1.045)/.185)*(1-ease((t-1.41)/.36))
  const zoom=ease((t-1.88)/.78)
  const enter=1-ease(t/.48)
  const shock=hit>=0?max(0,1-hit/.17):0
  city(g,w,h,t,floor)
  g.save()
  g.translate(round(sin(125*t)*shock*4),round(cos(92*t)*shock*3))
  const x=mid+round((-35-80*enter+10*kick)*(1-zoom))
  const size=1+(min(3.1,h/199,w/65)-1)*zoom
  const y=round(floor+(h*.335+size*69-floor)*zoom)
  g.fillStyle=ink
  g.fillRect(x-25,floor-1,50,4)
  if(hit<.6) {
    const age=max(0,hit)
    const hx=mid+29+round(age*188+enter*93)
    const hy=floor-28-round(12*(.5+.5*cos(hit*10))+249*age-158*age*age)
    if(hit<0)g.fillRect(hx-13,floor,26,2)
    head(g,s,hit,hx,hy)
  }
  g.save()
  g.translate(x,y);g.scale(size,size)
  boss(g,s,t,wind,kick,zoom)
  g.restore()
  impact(g,hit,mid+28,floor-38)
  g.restore()
  if(t>2.46) {
    const drop=ease((t-2.46)/.29)
    const k=min(5,Math.floor(w/41),Math.floor(h/59))
    const yy=round(h*.589+16*(1-drop))
    g.globalAlpha=drop
    const width=max(144,39*k)
    g.fillStyle=ink;g.fillRect(mid-width/2,yy-5,width,7*k+26)
    g.fillStyle=pink;g.fillRect(mid-width/2,yy+7*k+21,width,2)
    g.fillStyle=ice;g.fillRect(mid-width/2,yy-6,width,1)
    label(g,'TicTic',mid,yy+3,k,'#812168',pink)
    label(g,'TicTic',mid,yy,k,white,lime)
    label(g,'Leadprogrammer INC.',mid,yy+7*k+8,1,white)
    g.globalAlpha=1
  }
  if(t<2.46 || (loaded<1 && h>340)) {
    const y=round(h*(t>2.46?.827:.751))
    const progress=min(1,t/2.4)*(.16+.84*loaded)
    label(g,'LOADING' + '.'.repeat(1+Math.floor(t*4)%3),mid,y-12,1,white)
    g.fillStyle=ink;g.fillRect(mid-56,y-1,112,8)
    for(let i=0;i<18;i++) {
      g.fillStyle=i/18<progress?lime:'#513063'
      g.fillRect(mid-53+i*6,y+1,5,4)
    }
  }
}

export function startIntro(onMenu,clown=true) {
  const screen=document.getElementById('intro')
  const canvas=document.getElementById('pixelScene')
  const skip=document.getElementById('skipIntro')
  const s=sprites(clown)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let loaded=0,done=false,start,last=-100
  const resize=()=>{
    const w=screen.clientWidth,h=screen.clientHeight
    const factor=min(w/192,h/276)
    canvas.width=2*round(w/(factor*2))
    canvas.height=round(h/factor)
  }
  function finish() {
    if(done)return
    done=true
    screen.hidden=true
    document.querySelector('main').inert=false
    window.removeEventListener('resize',resize)
    document.removeEventListener('keydown',key)
  }
  function leave() {
    if(done)return
    finish()
    onMenu()
  }
  function key(e) {
    if(['Escape','Enter',' '].includes(e.key)) { e.preventDefault();leave() }
  }
  function frame(ms) {
    if(done)return
    if(start===undefined)start=ms
    const t=(ms-start)/1000
    if(loaded===1 && t>(reduced?1.35:4.85)) {leave();return}
    if(ms-last>31) {
      drawIntro(canvas,s,reduced?3:t,loaded)
      last=ms
    }
    requestAnimationFrame(frame)
  }
  resize()
  window.addEventListener('resize',resize)
  document.addEventListener('keydown',key)
  skip.onclick=leave
  requestAnimationFrame(frame)
  return {
    progress(value) {loaded=value},
    get active() {return !done},
    finish
  }
}
