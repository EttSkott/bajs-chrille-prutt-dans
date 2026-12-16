// Baktryck. Original disco instrumental in D minor. Positions in sixteenths.
import { save } from './wav.mjs'
const sr=44100, bars=48, count=sr*bars*2
const stereo=()=>[new Float32Array(count), new Float32Array(count)]
const drums=stereo(), band=stereo(), room=stereo()
const tau=Math.PI*2
const { sin, exp, tanh, min, max }=Math
const hz=n=>440*2**((n-69)/12)
let seed=89473
const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1
const attack=(t,speed)=>min(1,t*speed)
const gate=(t,len,release)=>exp(-max(0,t-len)/release)

// Wrap instrument tails to make a seamless loop.
function play(bus,pos,len,pan,gain,wave,send=0) {
  const offset=Math.round(pos*sr/8)+count
  const l=gain*Math.sqrt(1-pan), r=gain*Math.sqrt(1+pan)
  for(let i=0;i<len*sr;i++) {
    const j=(offset+i)%count
    const x=wave(i/sr)*min(1,(len*sr-i)/160)
    bus[0][j]+=x*l
    bus[1][j]+=x*r
    if(send) {
      room[0][j]+=x*l*send
      room[1][j]+=x*r*send
    }
  }
}

function kick(p,gain=1) {
  play(drums,p,.44,0,gain*.74,t=>{
    const angle=tau*(51*t+1.94*(1-exp(-t*79))+.29*(1-exp(-t*550)))
    return tanh(1.6*sin(angle))*attack(t,1800)*exp(-t*9.5)+noise()*.28*exp(-t*720)
  })
}

function clap(p,gain=1) {
  let lo=0, hi=0
  play(drums,p,.32,-.05,.43*gain,t=>{
    const n=noise()
    lo+=.14*(n-lo)
    hi+=.75*(n-hi)
    const snap=t<.032?exp(-(t%.0105)*300):exp(-(t-.032)*22)
    return (hi-lo)*snap+.48*sin(tau*(180*t+.8*(1-exp(-t*80))))*exp(-t*34)
  },.26)
  for(const side of [-1,1]) {
    let a=0, b=0
    play(drums,p+.085+side*.046,.21,side*.66,.22*gain,t=>{
      a+=.58*(noise()-a)
      b+=.19*(a-b)
      return (a-b)*exp(-t*23)
    },.35)
  }
}

function hat(p,gain,open=false) {
  let last=0, prev=0
  play(drums,p,open?.25:.075,open?.4:-.24,gain,t=>{
    const n=noise(), top=n-2*last+prev
    prev=last
    last=n
    const metal=sin(34112*t+2.8*sin(18512*t))+sin(48031*t)
    return (.43*top+.19*metal)*attack(t,1800)*exp(-t*(open?13:74))
  },.095)
}
function swish(p,len,rise) {
  let a=0, b=0
  play(drums,p,len,.12,.23,t=>{
    const u=rise?t/len:1-t/len
    a+=(.07+.75*u*u)*(noise()-a)
    b+=.12*(a-b)
    return (a-b)*u**2*attack(t,70)
  },.5)
}

// Pitch sag and irregular, pressure-driven pulses over a stable sub.
function bass(p,midi,units,accent) {
  const f=hz(midi), len=units*.125-.022
  let air=0
  play(band,p,len+.07,0,accent*.43,t=>{
    const phase=tau*f*(t+.0015*(1-exp(-90*t)))
    const flutter=tau*(26*t+.67*(1-exp(-t*21)))+.38*sin(87*t)
    const lip=phase+.46*sin(flutter)+.12*sin(2.4*flutter)
    const aperture=.55+.35*sin(flutter)+.1*sin(3*flutter)
    air+=.14*(noise()-air)
    const rasp=tanh(2.6*(sin(lip)+.48*sin(2*lip)+.3*sin(3*lip)))
    const buzz=rasp+.22*sin(5*lip)+.11*sin(8*lip)+.6*air
    return (.78*sin(phase)+.75*aperture*buzz)*attack(t,320)*gate(t,len,.015)
  })
}

function chop(p,notes,pan,strength) {
  notes.forEach((note,i)=>{
    const f=hz(note)
    play(band,p+i*.026,.23,pan,.086*strength,t=>{
      const ph=tau*f*t, twang=sin(ph+1.7*exp(-t*31)*sin(2*ph))
      return (twang+.47*sin(ph*2.003)+.25*sin(ph*3.001))*attack(t,920)*exp(-t*21)*gate(t,.105,.017)
    },.38)
  })
}

function strings(p,notes,len) {
  for(const n of notes) for(const d of [-1,1]) {
    const f=hz(n)*(1+d*.0038)
    play(band,p,len+.5,d*.72,.044,t=>{
      const ph=tau*f*t+.12*sin(30*t+d)
      return (sin(ph)+.39*sin(ph*2)+.18*sin(ph*3))*attack(t,6)*gate(t,len,.12)
    },.45)
  }
}

function hook(p,n,units) {
  const f=hz(n)
  for(const d of [-1,1]) {
    play(band,p,units*.125+.18,d*.24,.108,t=>{
      const ph=tau*f*(t*(1+.0025*d)-.002*(1-exp(-t*65)))+.16*sin(34*t)
      const horn=sin(ph)+.51*sin(2*ph)+.37*sin(3*ph)+.2*sin(4*ph)
      return tanh(1.45*horn)*attack(t,125)*(.72+.28*exp(-t*13))*gate(t,units*.125-.028,.045)
    },.45)
  }
}

const chords=[
  [38,[53,57,60,64]], [41,[52,57,60,65]],
  [36,[52,55,60,64]], [43,[53,58,62,67]]
]
const riff=[
  [[0,69,2],[3,72,1],[6,74,3],[10,72,1],[12,69,2]],
  [[2,65,2],[5,69,1],[7,72,2],[11,69,1],[14,67,2]],
  [[0,64,2],[3,67,1],[6,72,3],[10,74,1],[12,76,2]],
  [[2,74,2],[5,70,1],[7,67,2],[11,65,1],[14,62,2]]
]
const bassline=[
  [[0,0,3],[3,12,1],[6,0,2],[8,0,2],[11,7,1],[12,12,2],[15,7,1]],
  [[0,0,2],[2,12,1],[5,7,2],[7,12,1],[8,0,3],[11,12,1],[14,7,2]]
]
for(let bar=0;bar<bars;bar++) {
  const p=bar*16, [root,chord]=chords[bar%4]
  const breakDown=bar>=24 && bar<28
  const chorus=(bar>=8 && bar<16) || bar>=32
  const fill=bar%8===7
  if(bar===0) {
    for(let i=0;i<4;i++) {
      hat(i*4,.24)
      clap(i*4,.62)
      if(i>=2) kick(i*4,.76)
    }
    bass(14,38,2,1)
    swish(8,1,true)
    continue
  }
  if(bar%8===0) swish(p,1.7,false)
  if(fill) swish(p+8,1,true)
  for(let i=0;i<4;i++) {
    const q=p+i*4
    if(!breakDown || i===0) kick(q)
    if(i%2) clap(q+.04)
    hat(q,.068)
    hat(q+2,.16,!breakDown)
    if(bar>=4 && !breakDown) {
      hat(q+1.09,.064)
      hat(q+3.09,.083)
    }
  }
  if(fill) {
    for(let i=0;i<4;i++) {
      clap(p+12+i,.24+i*.13)
      play(drums,p+12+i,.2,.3-i*.2,.27,t=>
        sin(tau*((174-i*24)*t+.54*(1-exp(-80*t))))*exp(-t*21))
    }
  }
  for(const [at,n,d] of bassline[bar%2]) {
    if((breakDown && at%4) || (fill && at>=12)) continue
    bass(p+at,root+n,d,n===12?.8:1)
  }
  if(!breakDown) for(const at of [2,5,7,10,14])
    chop(p+at+.055,chord,at%2?.54:-.53,at%2?.65:1)
  if(chorus || breakDown || bar>=20) strings(p,chord,1.78)
  if(chorus || (bar>=4 && bar%4===2) || (bar>=16 && bar<24 && bar%2)) {
    for(const [at,n,d] of riff[bar%4]) {
      if(fill && at>=12) continue
      hook(p+at,n,d)
    }
  }
  if(bar===47) {
    bass(p+12,45,2,1)
    bass(p+14,37,2,1)
  }
}

// Early reflections, dotted-eighth echoes, light kick ducking and soft limiting.
for(let c=0;c<2;c++) {
  const taps=[.031+c*.007,.061-c*.009,.108+c*.013,.173,.375,.75].map(t=>Math.round(t*sr))
  let low=0
  for(let i=0;i<count;i++) {
    let wet=0
    for(let k=0;k<taps.length;k++)
      wet+=room[c^(k%2)][(i+count-taps[k])%count]*(k===4?.31:.17)
    low+=.35*(wet-low)
    const duck=1-.46*exp(-((i%(sr/2))/sr)*19)
    drums[c][i]=tanh((drums[c][i]+duck*band[c][i]+low)*1.35)
  }
}
save('disco',sr,...drums)
