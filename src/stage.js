import { flightPose, trajectory, landingEnd } from './flight.js'

// Static scenery is drawn once per layout change. The second canvas only
// animates the lamps, confetti and gas. Coordinates are in CSS pixels.
const tau = Math.PI * 2
const pink = '#ff319c', cyan = '#37eeff', purple = '#9b48ff', dark = '#100525'
const palette = [pink, cyan, '#ffe34d', '#a8fb36', '#cc74ff']
function fill(g, style) { g.fillStyle = style; g.fill() }
function stroke(g, style, width) { g.strokeStyle = style; g.lineWidth = width; g.stroke() }
function oval(g,x,y,w,h,color,line,lw) {
  g.beginPath()
  g.ellipse(x,y,w,h,0,0,tau)
  if (color) fill(g,color)
  if (line) stroke(g,line,lw)
}
function path(g,points) {
  g.beginPath()
  for (const [x,y] of points) g.lineTo(x,y)
}
function glow(g,x,y,r,color) {
  const gradient = g.createRadialGradient(x,y,0,x,y,r)
  gradient.addColorStop(0,color)
  gradient.addColorStop(1,color.slice(0,7)+'00')
  oval(g,x,y,r,r,gradient)
}

function speaker(g,x,y,size,sign) {
  g.save()
  g.translate(x,y)
  g.rotate(sign * .075)
  g.scale(size,size)
  g.lineJoin = 'round'
  g.fillStyle = '#211041'
  g.fillRect(-.53,-2.16,1.06,2.18)
  g.strokeStyle = '#9145dc'
  g.lineWidth = .045
  g.strokeRect(-.53,-2.16,1.06,2.18)
  g.fillStyle = '#100826'
  g.fillRect(-.48,-2.1,.96,2.06)
  for(const [dy,r] of [[-.58,.43],[-1.45,.31],[-1.95,.09]]) {
    oval(g,0,dy,r,r,'#17092b','#452676',.048)
    oval(g,0,dy,r*.83,r*.83,'#2d1253',sign<0?cyan:pink,.027)
    oval(g,0,dy,r*.65,r*.65,'#150c2c','#6a3590',.016)
    oval(g,0,dy,r*.32,r*.32,'#452074','#bc68ee',.013)
    oval(g,0,dy-r*.14,r*.2,r*.07,'#af5ced66')
  }
  g.restore()
}

function crowd(g,w,base,unit,random) {
  for (let row=0; row<2; row++) {
    const color = row ? '#0d0421':'#340948'
    for (let x=0; x<w+unit; x+=unit*(.26+random()*.2)) {
      const y = base - unit*(.38+random()*.3-row*.23)
      oval(g,x,y,unit*.146,unit*.168,color)
      oval(g,x,base,unit*.26,base-y-unit*.04,color)
      for (const d of [-1,1]) {
        if (random()<.45) continue
        const tip = x+unit*d*(.23+random()*.27)
        const top = y-unit*(.13+random()*.38)
        g.lineCap='round'
        path(g,[[x,y+unit*.36],[x+d*.27*unit,y+unit*.14],[tip,top]])
        stroke(g,color,unit*.105)
        oval(g,tip,top,unit*.075,unit*.093,color)
        if(random()<.36) {
          path(g,[[tip,top],[tip+d*unit*.12,top-unit*.33]])
          stroke(g,random()>.5?pink:cyan,unit*.038)
        }
      }
    }
  }
}

function floor(g,w,h,cx,y,s) {
  g.fillStyle = '#170732'
  g.fillRect(0,y,w,h-y)
  const tile = s*.34
  let z=0
  for (let row=0;row<20 && y+z<h;row++) {
    const next = z+s*.049*1.35**row
    const a=tile*(.56+z/s*1.72), b=tile*(.56+next/s*1.72)
    const count=Math.ceil(w/a)
    for (let i=-count; i<count; i++) {
      path(g,[[cx+i*a,y+z],[cx+(i+1)*a,y+z],[cx+(i+1)*b,y+next],[cx+i*b,y+next]])
      g.closePath()
      fill(g,['#2d1678','#9222ac','#5021aa','#1950aa','#3e147c','#aa1b91','#3036af'][Math.abs(5*i+row*3)%7])
      stroke(g,'#0e032b',Math.max(3,s*.014))
      stroke(g,'#bb89ff77',1)
    }
    z=next
  }
  const shade=g.createLinearGradient(0,y,0,h)
  shade.addColorStop(0,'#1c053300')
  shade.addColorStop(.42,'#21063e42')
  shade.addColorStop(1,'#0f0426ef')
  g.fillStyle=shade
  g.fillRect(0,y,w,h-y)
}
function backdrop(g,{w,h,cx,y,s,wide}) {
  let seed=127
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const base=y-.115*s
  const sky=g.createLinearGradient(0,0,0,base)
  sky.addColorStop(0,'#100528')
  sky.addColorStop(.52,'#421080')
  sky.addColorStop(.9,'#a11bc5')
  sky.addColorStop(1,'#ff57bc')
  g.fillStyle=sky
  g.fillRect(0,0,w,h)
  glow(g,cx,y-.45*s,s*1.1,'#f038ff9b')
  for(let i=0;i<190;i++) {
    const x=random()*w, top=random()*base, r=.5+random()*1.5
    oval(g,x,top,r,r,'#ffd7ff7c')
  }
  for(const d of [-1,1]) {
    const edge=cx+d*Math.min(w*.48,s*1.64)
    const col=d<0?cyan:pink
    for(let i=0;i<4;i++) {
      const px=edge-d*i*s*.32
      const bottom=cx+d*s*(i-1)*.84
      path(g,[[px,0],[bottom-.25*s,base],[bottom+.25*s,base]])
      fill(g,i%2?'#e048fc20':col+'29')
    }
    for(let i=0;i<14;i++) {
      const x=cx+d*(.28+i*.115)*s
      const bars=3+Math.floor(random()*10)
      for(let j=0;j<bars;j++) {
        g.fillStyle=(j>8?'#ffd34c':j>5?pink:'#b772ff')+'ba'
        g.fillRect(x,base-j*.06*s,.075*s,.04*s)
      }
    }
  }

  // LED hoop and dotted marquee behind the dancer.
  const cy=y-.466*s
  for(const [r,color,thickness] of [[.66,'#591485',.065],[.68,'#ff69df',.009],[.62,cyan,.012],[.52,pink,.024],[.495,'#ffb3da',.006]]) {
    oval(g,cx,cy,r*s,r*s,null,color,s*thickness)
  }
  for(let i=0;i<72;i++) {
    const a=i/72*tau
    oval(g,cx+.652*s*Math.cos(a),cy+.652*s*Math.sin(a),s*.01,s*.01,'#f8cbff')
  }
  glow(g,cx,cy,s*.53,'#fc8df8bd')
  const offset=Math.min(s*.93, w*(wide?.205:.45))
  for (const d of [-1,1]) {
    const x=cx+d*offset
    speaker(g,x,base-.034*s,Math.min(w*.235,s*.37),d)
    if (w>2.65*s) speaker(g,x+d*.43*s,base-.015*s,s*.27,d)
    glow(g,x,base-.1*s,.3*s,d<0?'#29a4ff87':'#ff158e94')
  }
  crowd(g,w,base,s*.21,random)
  floor(g,w,h,cx,base,s)
  // Low drum riser and contact shadow.
  const rx=.598*s
  oval(g,cx,y+.065*s,rx,.131*s,'#140428','#5a1488',s*.025)
  oval(g,cx,y+.047*s,rx,.14*s,'#2e0c61',pink,s*.013)
  oval(g,cx,y+.016*s,rx,.14*s,'#472484','#ff91fc',s*.014)
  oval(g,cx,y+.012*s,rx*.94,.119*s,'#6628b3',cyan,s*.006)
  oval(g,cx,y+.012*s,rx*.75,.092*s,'#8e48cd','#ca62e1',s*.004)
  oval(g,cx,y+.01*s,s*.288,.042*s,'#1a063594')
}

// Two bass drops share the note clock. The light fan opens on the
// downbeat. Heart-print briefs join the confetti, behind the play area.
function drop(g,{cx,y,s},beat) {
  const phase=beat-(beat>=135?135:40)
  if(phase<0 || phase>8)return
  const p=Math.min(1,(8-phase)/2)
  const kick=(1-phase%1)**3
  g.save()
  for(const d of [-1,1]) {
    const x=cx+d*.49*s
    for(let i=0;i<5;i++) {
      const r=x+d*(i*.29-.74+Math.sin(phase*1.5)*.4)*s
      path(g,[[x,y],[r-.025*s,y-1.11*s],[r+.04*s,y-1.11*s]])
      g.globalAlpha=p*(.16+.32*kick)
      fill(g,i%2?'#a6ff2b':'#6dffff')
    }
    g.globalAlpha=p
    if(d===1)oval(g,cx,y,s*(.42+.2*kick),s*(.075+.05*kick),null,'#fbff94',s*.015)
    for(let i=0;i<4;i++) {
      const a=phase-i*.54
      if(a<0 || a>3.64)continue
      const rise=a*(1.17-.33*a)
      g.save()
      g.translate(cx+d*s*(.08+a*(.13+.024*i)),y-s*(.21+rise))
      g.rotate(d*(a*2.7+i))
      g.scale(s*.057,s*.057)
      g.globalAlpha=Math.min(1,(3.64-a)*2)
      path(g,[[-1.28,-.85],[1.28,-.85],[1.11,.05],[.45,.35],[.36,.8],[-.36,.8],[-.45,.35],[-1.11,.05]])
      g.closePath()
      fill(g,i%2?'#fff5fb':'#a2f6ff')
      stroke(g,dark,.13)
      g.fillStyle='#ff2266'
      g.fillRect(-1.22,-.66,2.44,.15)
      for(const h of [-1,1]) oval(g,h*.18,-.086,.235,.22,'#ff2266')
      path(g,[[-.39,-.06],[.39,-.06],[0,.40]])
      fill(g,'#ff2266')
      g.restore()
    }
  }
  g.restore()
}

export class Stage {
  constructor() {
    this.base=document.querySelector('#venue')
    this.fx=document.querySelector('#lights')
    this.particles=[]
    this.paper=[]
  }

  resize(playing,dressing=false) {
    const {width:w,height:h}=this.base.getBoundingClientRect()
    const landscape=w/h>=1.1
    const wide=landscape && playing
    const short=landscape && h<=480 && !playing
    const cx=wide?w*.25:short?w*.27:w/2
    const y=h*(wide?.846:playing?.443:short?.83:dressing?.622:h<620?.697:.704)
    const s=Math.min(w*(wide||short?.405:.815),h*(wide?.54:playing?.293:short?.65:dressing?.346:.41))
    const ratio=Math.min(devicePixelRatio,1.5,1800/Math.max(w,h))
    for (const el of [this.base,this.fx]) {
      el.width=Math.round(w*ratio)
      el.height=Math.round(h*ratio)
      el.getContext('2d').scale(ratio,ratio)
    }
    this.layout={w,h,cx,y,s,wide}
    backdrop(this.base.getContext('2d'),this.layout)
    if(this.flight) this.flight.width=this.flightWidth(this.flight.mega)
    return this.layout
  }

  clearClouds() {
    this.particles=[]
    this.paper=[]
    this.flight=null
    this.jet=null
    document.getElementById('clouds').replaceChildren()
  }

  flightWidth(mega) {
    const {w,s,wide}=this.layout
    return Math.min(mega?.56:.465,w*(wide?.131:.241)/s)
  }

  launch(t,lane,mega=false,step=.48) {
    // Spräck fler moln i luften utan att flytta tillbaka Chrille till mitten.
    if(this.flight && t<this.flight.start+this.flight.duration) {
      this.flight.boost=t
      if(mega) this.flight.mega=true
      return
    }
    const duration=step*(mega?2.16:1.55)
    this.flight={start:t+.105*duration,duration,lane,side:lane<2?-1:1,mega,
      width:this.flightWidth(mega),
      height:mega?.29:.228,boost:t}
  }

  fly(g,t) {
    const {cx,y,s}=this.layout
    const f=this.flight
    this.jet=null
    if(!f) return
    const jet=flightPose(f,t)
    if(jet.u>=landingEnd) {this.flight=null;return}
    this.jet=jet
    g.save()
    if(jet.u>=1) {
      const q=(jet.u-1)/(landingEnd-1)
      g.globalAlpha=1-q
      oval(g,cx,y,s*(.22+.42*q),s*(.047+.067*q),null,'#d7ff51',s*.025)
      for(let d of [-1,1]) for(let i=0;i<5;i++) {
        const x=cx+d*s*(.095+q*(.12+i*.079))
        const lift=Math.sin(q*Math.PI)*(.029+i*.026)
        oval(g,x,y-s*lift,s*.052,s*.038,i%2?'#ceff40':'#fcffbf','#48821c',s*.008)
      }
    }
    const boost=1+.22*Math.max(0,1-(t-f.boost)*3)
    const num=f.mega?22:16
    for(let i=num-1;i>=0;i--) {
      const stamp=t-i*.027
      const part=(stamp-f.start)/f.duration
      if(part<0 || part>1) continue
      const pos=trajectory(f,part), a=i/num
      const r=(.112-.074*a)*s*boost
      const x=cx+s*(pos.x+.045*Math.sin(37*stamp))
      const py=y-s*(.413+pos.up-.38*a)
      g.globalAlpha=(1-a*a)*Math.min(1,(landingEnd-jet.u)*4)
      oval(g,x,py,r,r,i%4?'#b1ff19':'#83e614','#39740b',s*.009)
      oval(g,x+r*.23,py-r*.33,r*.46,r*.28,'#f1ff9d')
      if(i%3===0) oval(g,x+1.35*r,py-r,r*.31,r*.29,'#e2ff60')
    }
    g.restore()
  }

  puff(t,lane,style,combo) {
    if (combo && combo%8===0) this.paper=Array.from({length:14},(_,i)=>({
      t, d:i%2?1:-1, speed:.32+Math.random()*.55, lift:1.55+Math.random()*1.25, i
    }))
    const side=lane<2?1:-1
    for(const old of this.particles) if(old.side===side) old.button.remove()
    this.particles=this.particles.filter(p=>p.side!==side)
    const button=document.createElement('button')
    button.className='gas'
    button.setAttribute('aria-label','Spräck molnet')
    const cloud={t,lane,style,side,button}
    const pop=()=>{
      if (!this.particles.includes(cloud)) return
      this.particles=this.particles.filter(p=>p!==cloud)
      button.remove()
      this.onPop(lane,style)
    }
    button.onpointerdown=e=>{ e.preventDefault(); pop() }
    button.onclick=pop
    document.getElementById('clouds').append(button)
    this.particles.push(cloud)
  }

  draw(t,beat,rave=false) {
    const {w,h,cx,y,s,wide}=this.layout
    const g=this.fx.getContext('2d')
    g.clearRect(0,0,w,h)
    const pulse=(1-beat%1)**3
    for(const d of [-1,1]) {
      const col=d<0?cyan:pink
      const x=cx+d*Math.min(w*(wide?.205:.415),s*1.12)
      const top=Math.max(h*.116,y-1.22*s)
      const target=cx+d*s*(.37+.28*Math.sin(t*1.75))
      const beam=g.createLinearGradient(x,top,target,y)
      beam.addColorStop(0,col+'a6')
      beam.addColorStop(1,col+'00')
      g.globalAlpha=.6+pulse*.36
      path(g,[[x-s*.049,top],[x+s*.049,top],[target+s*.29,y],[target-s*.29,y]])
      fill(g,beam)
      g.globalAlpha=1
      glow(g,x,top,s*(.23+pulse*.092),col)
      oval(g,x,top,s*.05,s*.026,'#fff')
      for(let j=0;j<5;j++) {
        const px=x+d*(j-2)*s*.112
        oval(g,px,top-s*.1,s*.017,s*.017,(j+Math.floor(beat))%2?col:'#fff')
      }
    }
    for(let i=0;i<52;i++) {
      const x=((.5+i*.618)%1)*w
      const a=i*53+t*(.4+i%4*.2)
      const py=(i*.382%1)*y
      g.save()
      g.translate(x+s*.045*Math.sin(a),py+Math.cos(a)*s*.04)
      g.rotate(a)
      g.fillStyle=palette[i%5]
      g.globalAlpha=.8
      g.fillRect(-s*.007,-s*.014,s*.014,s*(.017+.018*Math.sin(a)))
      g.restore()
    }
    if(rave) drop(g,this.layout,beat-4)
    this.fly(g,t)
    this.particles=this.particles.filter(p=>{
      if(t-p.t<1.38) return true
      p.button.remove()
      return false
    })
    if(this.paper.length) this.paper=this.paper.filter(p=>t-p.t<1.17)
    for (const p of this.paper) {
      const dt=t-p.t
      const x=cx+s*p.d*(.08+p.speed*dt)
      const py=y-s*(.4+p.lift*dt-2.7*dt*dt)
      g.save()
      g.globalAlpha=Math.min(1,Math.max(0,(1.17-dt)*3))
      g.translate(x,py)
      g.rotate(dt*9*p.d+p.i)
      g.scale(s*.048,s*.048)
      if (p.i%3) {
        // Tiny rolls of toilet paper thrown from the stage.
        g.fillStyle='#efeaff'
        g.fillRect(-.9,-.72,1.8,1.45)
        g.fillStyle='#c9a1ec'
        g.fillRect(.53,-.68,.37,1.35)
        oval(g,0,-.66,.9,.42,'#fff')
        oval(g,0,-.66,.39,.2,'#75446c')
        path(g,[[-.9,.45],[-1.42,1.44],[-.12,1.26],[.4,.4]])
        fill(g,'#fff')
      } else {
        for(const [dy,r] of [[.5,1.16],[-.08,.87],[-.58,.53]]) {
          oval(g,0,dy,r,.46,'#ab5020','#4c1b19',.12)
        }
        for(const d of [-1,1]) {
          oval(g,d*.4,.04,.235,.29,'white')
          oval(g,d*.4,.09,.12,.17,dark)
        }
        oval(g,0,.53,.26,.16,dark)
      }
      g.restore()
    }
    for (const puff of this.particles) this.smoke(g,puff,t-puff.t)
  }

  smoke(g,{side,lane,style,button},age) {
    const {w,cx,y,s}=this.layout
    const f=Math.max(0,age/1.38)
    const pop=1-(1-Math.min(1,f*3))**3
    const x=cx+side*Math.min(s*(.19+.23*pop+.12*f),w*.335)
    const py=y-s*(.405+.13*f+.17*f*f+(lane===2?.1:lane===1?-.08:0))
    const r=s*(.084+.061*pop+.025*f)
    const size=Math.max(60,r*2.7)
    button.style.width=button.style.height=size+'px'
    button.style.transform='translate3d('+(x-size/2)+'px,'+(py-size/2)+'px,0)'
    const edge='#285715', green='#aafa18'
    g.save()
    g.globalAlpha=Math.min(1,3.8*(1-f))
    // Rocket smoke, target rings, exhaust trail or bouncing ping pong balls.
    for(let i=0;i<8;i++) {
      const a=i/8*tau+f*2
      const spread=(.12+.17*f)*s
      let dx=spread*Math.cos(a), dy=spread*Math.sin(a)
      if(style===0) {dx*=.75+.48*Math.sin(f*19); dy+=s*.064*Math.cos(a*2+f*17)}
      if(style===1) dy=dy*.65+f*.08*s
      if(style===3) { dx=side*s*(i/15-.24); dy=s*.06*Math.sin(i+f*14) }
      if(style===4) dy-=Math.abs(Math.sin(i+f*10))*s*.12
      if(style===6) {dx*=.96+.36*Math.sin(17*f);dy*=.71+.28*Math.cos(17*f)}
      if(style===7) {dx+=side*(i/8-.5)*s*.31;dy*=.57}
      if(style===8) {dx+=s*.05*Math.sin(4*a+f*10);dy*=1.24}
      if(style===9) dy-=s*.084*Math.abs(Math.sin(f*13+i*2))
      if(style===10) {dx*=1.27;dy+=s*.063*Math.cos(2*a-f*12)}
      const radius=s*(.013+.011*(i%3))
      oval(g,x+dx,py+dy,radius,radius,i%2?green:'#efff76',edge,2)
    }
    if(style===2) oval(g,x,py,r*1.72,r*1.72,null,'#eaff52',s*.017)
    g.lineCap='round'
    for(const d of [-1,0,1]) {
      const sx=x+d*r*.63, sy=py-r*.91
      g.beginPath()
      g.moveTo(sx,sy)
      g.bezierCurveTo(sx-r*.47,sy-r*.39,sx+r*.41,sy-r*.47,sx+r*.12,sy-r*.93)
      stroke(g,edge,r*.16)
      stroke(g,green,r*.086)
    }
    for(const outline of [true,false]) {
      for(let i=0;i<9;i++) {
        const a=tau*i/9+f*.8
        const radius=r*(.54+.06*Math.sin(i*8+age*12))
        oval(g,x+Math.cos(a)*r*.77,py+Math.sin(a)*r*.54,radius,radius,
          outline?edge:green,outline?edge:null,r*.18)
      }
      oval(g,x,py,r,r*.79,outline?edge:green)
    }
    oval(g,x-r*.41,py-r*.69,r*.29,r*.13,'#edff92')
    g.translate(x,py)
    g.rotate(-side*.19)
    g.textAlign='center'
    g.textBaseline='middle'
    g.font=Math.max(15,s*.072)+'px Bungee, sans-serif'
    g.lineJoin='round'
    g.lineWidth=Math.max(3,s*.014)
    g.strokeStyle='#200b2f'
    g.fillStyle='#fffdd8'
    const word=[['FLEX!','MÖK!','BÄNG!','PUMP!'],['BRÖÖT!','PLÖPP!','FJONG!','PRRRT!'],['HONK!','SPLATT!','PRÖÖ!','PÖFF!'],
      ['BRUM!','PYS!','TUT!','BÖÖÖ!'],['PLOPP!','SMACK!','PING!','PONG!'],['BÖNK!','BAJS!','DUNS!','BRÖL!'],
      ['PUMP!','BÄNG!','GYM!','FLEX!'],['SPRUT!','RUS!','FLÅS!','PRRT!'],
      ['SLURP!','BLUBB!','PYS!','SKVAL!'],['DUNS!','BOFF!','HOPP!','DUNK!'],
      ['HALT!','GLID!','WOO!','FJUTT!']][style][lane]
    g.strokeText(word,0,0)
    g.fillText(word,0,0)
    if (f>.23) {
      g.font=Math.max(11,s*.047)+'px Bungee, sans-serif'
      g.strokeText('TRYCK!',0,r*.61)
      g.fillText('TRYCK!',0,r*.61)
    }
    g.restore()
  }
}
