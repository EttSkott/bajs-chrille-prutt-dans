// Positive X is Chrille's left. Hand coordinates are relative to the shoulder.
// All styles use the same targets, so they can be crossfaded on the beat.
export const names=['Muskelfis Muzz','SpongeBob Shuffle','Master Clown Target','Smögen Buss Endurance','Pingis Fulserve','Hakkefis']
const {sin,cos,PI,max,min}=Math
const TAU=2*PI
const clip=x=>max(0,min(1,x))
const ease=x=>{const f=clip(x); return f*f*(3-2*f)}
const snap=x=>x*(1.5-.5*x*x)
const hand=(out,height,front,elbow=0,grip=.45,point=0)=>({out,height,front,elbow,grip,point})
const foot=(width,up=0,kick=0,splay=.22,toe=0,swivel=0)=>({width,up,kick,splay,toe,swivel})
const sides=[-1,1]

function mix(target,values,w) {
  for(const k in values) {
    if(typeof values[k]==='number') target[k]+=(values[k]-target[k])*w
    else mix(target[k],values[k],w)
  }
  return target
}

function base(b) {
  const sway=sin(PI*b)
  return {
    x:-.08*sway,z:-.015,down:.12+.055*cos(TAU*b),
    hip:.16*sway,twist:.29*sway,yaw:-.31*sway,bend:.12,
    lean:.14*sway,nod:.035+.23*cos(TAU*(b-.09)),look:-.22*sway,tilt:.1*sin(PI*(b-.15)),
    scale:1,jump:0,turn:0,
    arms:{},legs:{}
  }
}

// 1–2: wide stance. The rib cage pops first, then the head and fists catch up.
function pump(b) {
  const p=base(b), drive=snap(cos(PI*(b-.09))), pop=max(0,cos(TAU*b))**2
  p.x=.046*drive
  p.z=-.04+.04*pop
  p.hip=.075*drive
  p.twist=-.09*drive
  p.down=.185-.072*pop+.032*sin(TAU*b)
  p.bend=.22-.48*pop
  p.yaw=.48*drive
  p.lean=-.18*drive
  p.nod=.16+.32*cos(TAU*(b-.13))
  p.look=-.25*drive
  p.tilt=.18*drive
  for(const d of sides) {
    const punch=.5+.5*d*drive, wind=d*sin(PI*b)
    p.legs[d]=foot(.255,0,0,.49)
    p.arms[d]=hand(.25-.36*punch,-.31+.55*punch+.15*wind,
      .13+.17*punch+.10*pop,.67,.95,.18*pop)
  }
  return p
}

// 3–4: Melbourne heel-toe. The trailing shoe slides in; the other
// pivots between its heel and the ball of the foot before reversing.
function glide(b) {
  const p=base(b), slide=sin(PI*b), step=cos(TAU*b)
  p.x=.21*slide
  p.down=.15+.05*step
  p.lean=-.24*slide
  p.yaw=-.48*slide
  p.twist=.28*slide
  p.nod=.12+.21*sin(TAU*b)
  p.look=.5*slide
  for(const d of sides) {
    const dir=slide*d, pivot=d*sin(TAU*b), toe=.45*pivot
    const up=max(0,(toe>0?.15:-.095)*sin(toe)-.159*(1-cos(toe)))
    p.legs[d]=foot(.205+d*p.x+.059*step,up,.12*dir,.26,toe,.51*pivot)
    p.arms[d]=hand(.22-.20*dir,-.07+.3*dir,.18+.18*dir,.4,.86)
  }
  return p
}

// 5–6: split jumps. Drive one boot forward while flicking the other back.
function jumpstyle(b) {
  const p=base(b), swing=sin(PI*b), air=swing*swing
  p.jump=.24*air
  p.down=.215-.123*air
  p.scale=.93+.125*air
  p.x=.095*swing
  p.bend=.27-.36*air
  p.yaw=-.57*swing
  p.look=.44*swing
  p.twist=.39*swing
  p.nod=.34-.5*air
  for(const d of sides) {
    const kick=d*swing
    p.legs[d]=foot(.21+.125*air,air*(kick>0?.39:.35),.52*kick,.25,-.68*kick)
    p.arms[d]=hand(.24+.09*air,-.21-.4*kick+.18*air,.12-.15*kick,.39,.88)
  }
  return p
}

// 7–8: right biceps, left index towards the ceiling. Hold the silhouette
// and flick the fingers on the offbeats.
function flex(b) {
  const p=base(b), flick=sin(PI*b)**6, lock=cos(TAU*b)
  p.legs[-1]=foot(.29,0,.11,.44)
  p.legs[1]=foot(.24,0,-.08,.32)
  p.arms[-1]=hand(.205,.218+.048*lock,.09,1,.98,.17*flick)
  p.arms[1]=hand(.29,.395,.035,.15,.91-.48*flick,1)
  p.x=-.063
  p.down=.118+.034*lock
  p.hip=-.14
  p.yaw=.27
  p.twist=-.25
  p.bend=-.18-.08*lock
  p.lean=-.16
  p.look=-.7+.22*flick
  p.nod=.02+.21*lock
  p.tilt=.23
  return p
}

function muzz(b) {
  const parts=[pump,glide,jumpstyle,flex]
  const i=Math.floor(b/2), f=b-i*2
  const p=parts[i](b)
  // Finish the return to both feet before the downbeat.
  if(f>1.62) mix(p,parts[(i+1)%4](b),ease((f-1.62)/.38))
  return p
}

function shuffle(b) {
  const p=base(b), swing=sin(PI*b), air=swing*swing
  const flick=cos(PI*.5*(b-.5))
  p.jump=.10*air
  p.down=.205-.117*air
  p.scale=.95+.09*air
  p.hip=.25*swing
  p.twist=.41*swing
  p.lean=.32*swing
  p.yaw=-.44*swing
  p.tilt=-.21*swing
  p.nod=.26*cos(TAU*b)
  for(const d of sides) {
    const knee=max(0,d*swing)
    p.legs[d]=foot(.19+knee*(.21+.11*flick),knee*.32,knee*(.06+.4*flick),.29+.44*knee,-.56*knee*flick)
    const wind=d*sin(PI*(b-.12))
    p.arms[d]=hand(.28+.1*cos(PI*b),-.1+.36*wind,.22-.17*wind,.57,.17)
  }
  return p
}

function clown(b) {
  const p=base(b), point=snap(cos(PI*b)), up=max(0,-sin(PI*b/2))**2
  p.yaw=-.55*point
  p.look=-.78*point
  p.nod=.27-.52*up+.15*cos(TAU*b)
  p.tilt=.34*point
  p.down=.2-.10*up+.047*cos(TAU*b)
  p.lean=.31*point
  p.x=-.14*point
  p.hip=-.22*point
  p.jump=.16*up
  for(const d of sides) {
    const reach=.5-.5*d*point
    p.arms[d]=hand(.31-.30*reach,-.29+.42*reach,.12+.38*reach,.5,.9,reach)
    mix(p.arms[d],hand(.24,.43,.04,.22,.07),up)
    const stamp=max(0,d*point)
    p.legs[d]=foot(.27+.1*stamp,.15*stamp,.21*stamp,.47,-.25*stamp)
  }
  return p
}

function bus(b) {
  const p=base(b), steer=snap(sin(PI*.5*b))
  const bump=max(0,-cos(PI*b))**4
  p.down=.225+.085*cos(TAU*b)-.118*bump
  p.jump=.18*bump
  p.bend=.36+.14*cos(TAU*b)-.45*bump
  p.lean=.38*steer
  p.twist=-.34*steer
  p.yaw=.27*steer
  p.x=-.155*steer
  p.hip=-.16*steer
  p.look=.69*steer
  p.tilt=-.27*steer
  p.nod=.37*cos(TAU*(b-.13))-.36*bump
  for(const d of sides) {
    const pedal=max(0,d*sin(PI*b))
    p.arms[d]=hand(.04-.17*steer*steer,-.04+d*.305*steer,.375,.12,.98)
    p.legs[d]=foot(.25,pedal*.154,.05+pedal*.24,.44,-.45*pedal)
  }
  return p
}

function serve(b) {
  const p=base(b)
  // Slow toss, very fast slap across the chest, then hold the follow-through.
  const wind=snap(sin(PI*b)), smack=ease(.5+.75*wind), toss=max(0,cos(PI*b))**3
  p.arms[1]=hand(.4-.56*smack,.27-.45*smack,.06+.39*smack,.52,.86)
  p.arms[-1]=hand(.18+.21*smack,-.34+.68*toss,.25,.12,.16)
  p.twist=.48*wind
  p.yaw=.88*wind
  p.x=.155*wind
  p.bend=.18+.39*smack
  p.down=.16+.096*smack
  p.hip=.24*wind
  p.lean=-.32*wind
  p.look=.65*wind
  p.nod=.3*smack-.43*toss
  p.tilt=.25*wind
  for(const d of sides) {
    const lift=max(0,-d*wind)
    p.legs[d]=foot(.31,.18*lift,.12*d+.09*lift,.36,.48*lift)
  }
  return p
}

// Hakken: stomps on the quarter notes, scissor kicks between them.
// The elbows counter the loose hips. Double punches on counts 7 and 8.
function hakken(b) {
  const p=base(b), swing=sin(PI*b), lift=swing*swing
  const stamp=max(0,cos(TAU*b))**3
  const fists=ease((b-5.45)/.55)*(1-ease((b-7.5)/.5))
  const roll=sin(2*TAU*(b-.06))
  const steer=sin(PI*b/2)
  p.x=.115*steer-.058*swing
  p.z=-.064*stamp
  p.down=.13+.135*stamp-.04*lift
  p.turn=.46*steer
  p.hip=.21*swing
  p.twist=.43*swing
  p.yaw=-.63*swing
  p.lean=-.17*steer
  p.bend=.16+.24*stamp-.28*lift
  p.nod=.085+.34*cos(TAU*(b-.08))
  p.look=-.44*steer+.36*swing
  p.tilt=.18*steer
  p.scale=1+.046*lift-.055*stamp
  p.jump=lift*(.093+.081*fists)
  for(const d of sides) {
    const front=max(0,swing*d), rear=max(0,-swing*d)
    p.legs[d]=foot(.20+d*.115*steer+.072*lift,.33*front+.24*rear,
      .49*front-.39*rear,.34+.21*front,.83*rear-.52*front)
    const drive=-d*sin(PI*(b+.13))
    p.arms[d]=hand(.14-.17*drive,.02+.3*drive,.28+.16*drive,.73,.96)
    mix(p.arms[d],hand(.11,.18+.21*d*roll,.23-.13*d*roll,.81,.97),fists)
  }
  return p
}

export function crowdDrop(p,beat) {
  // At the two bass drops, switch to a unison stomp no matter which
  // dance the player has unlocked. A held gas cloud can still take off.
  for(const start of [40,135]) {
    const b=beat-start
    if(b<-.75 || b>=6) continue
    const weight=ease((b+.75)/.7)*(1-ease((b-5.35)/.65))
    const q=hakken(b)
    const brace=max(0,-sin(PI*b))*ease(-b/.4)
    q.down+=brace*.18
    q.bend+=brace*.34
    q.jump*=1-brace
    mix(p,q,weight)
  }
}

const dances=[muzz,shuffle,clown,bus,serve,hakken]
export function choreography(beat,style,previous=null) {
  const pose=dances[style]((beat%8+8)%8)
  if(previous) mix(pose,previous.pose,1-ease(previous.age/.22))
  return pose
}

export function accent(p,event,t,style,jet) {
  const age=t-event.t
  if (age<0 || age>.33) return 0
  const k=(.21+.79*ease(age/.075))*(1-ease((age-.092)/.235))*(1-.83*(jet?.air??0))
  if (event.miss) {
    mix(p,{down:.25,bend:.52,nod:.96,look:.48*sin(age*23),yaw:0,lean:0,jump:0},k)
    for (const d of [-1,1]) mix(p.arms[d],hand(.11,-.48,.06),k)
    return 0
  }
  const lane=event.lane, side=lane<2?-1:1
  const shake=sin(age*43+style*PI/4)
  p.twist+=shake*k*.44
  p.x+=shake*k*.074
  p.scale+=k*(lane===2?.083:-.065)
  p.turn+=side*k*[.69,.86,.46,.78][lane]
  p.hip+=k*side*.17
  p.look-=k*side*.64
  // Four distinct accents: side kick, squat, rocket, backwards lean.
  if(lane===0) {
    mix(p.legs[-1],foot(.62,.41,.13,.5,-.4),k)
    mix(p.arms[1],hand(.22,.38,.16),k)
    p.lean-=.41*k
    p.bend+=.42*k
  } else if(lane===1) {
    mix(p,{z:-.18,down:.28,bend:1.04,nod:.22,lean:0,jump:0},k)
    for (const d of [-1,1]) mix(p.arms[d],hand(.24,-.05,.41),k)
  } else if(lane===2) {
    const flight=min(1,age/.32)
    p.jump+=(jet?0:1.04)*flight*(1-flight)
    for (const d of [-1,1]) {
      mix(p.arms[d],hand(.21,.41,.16),k)
      mix(p.legs[d],foot(.27,.26,-.24,.36,.57),k)
    }
  } else {
    p.lean+=.31*k
    p.bend-=.6*k
    p.nod-=.43*k
    mix(p.legs[1],foot(.36,.34,.4,.32,-.48),k)
    mix(p.arms[-1],hand(.3,.28,.19),k)
  }
  return k
}

// The flight owns the spin even if the player hits another note mid-air.
// Similar to a real jump, the knees lead both takeoff and touchdown.
export function airborne(p,jet) {
  const {air,turn,squash,stretch,side,mega}=jet
  const lift=mega?1:.78
  p.turn=p.turn*(1-air)+turn
  p.scale+=(1-p.scale)*air+.105*stretch-.155*squash
  p.jump*=1-max(air,squash)
  mix(p,{down:.085,x:0,z:0,hip:side*.19,twist:.2*side,
    yaw:-.26*side,bend:-.18,lean:.18*side,look:-.48*side,nod:-.25},air)
  for(const d of sides) {
    const lead=d===side
    mix(p.legs[d],lead?foot(.305,.4*lift,.27,.54,-.58):foot(.29,.31*lift,-.4,.34,.82),air)
    mix(p.arms[d],lead?hand(.365,.24,.1,.59,.92,1):hand(.47,-.15,-.06,.21,.23),air)
    mix(p.legs[d],foot(.32,0,.064,.63),squash)
    mix(p.arms[d],hand(.32,-.17,.29,.26,.17),squash)
  }
  mix(p,{down:.327,z:-.145,bend:.68,x:0,nod:.48,tilt:0,lean:0,hip:0},squash)
}
