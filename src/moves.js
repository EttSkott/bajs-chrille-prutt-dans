export const names=['SpongeBob Shuffle','Master Clown Target','Smögen Buss Endurance','Pingis Fulserve']
const {sin,cos,PI,max,min}=Math
const TAU=2*PI
const hand=(out,height,front)=>({out,height,front})
const foot=(width,up,kick,splay=.22,toe=0)=>({width,up,kick,splay,toe})

// Left/right targets use the same outward-positive convention on both sides.
// The hips move over the supporting boot as the other knee lifts.
export function choreography(beat,style) {
  const phase=beat*PI, sway=sin(phase), bounce=sin(phase)**2
  const p={
    arms:{},legs:{},x:-.084*sway,z:-.015,down:.134-.084*bounce,
    hip:sway*.13,twist:.24*sway,yaw:-.27*sway,bend:.12,
    lean:.14*sway,nod:.035+.13*cos(phase*2),look:-.22*sway,
    scale:1,jump:0,turn:0
  }
  for(const d of [-1,1]) {
    const lift=max(0,d*sway)
    p.legs[d]=foot(.21,0,0)
    switch (style) {
      case 0: { // Shuffle. Alternating heels flick out and return under a high knee.
        const flick=cos(phase/2)
        p.legs[d]=foot(.19+lift*(.15+.09*flick),lift*.235,
          lift*(.04+.34*flick),.25+.28*lift,-.4*lift*flick)
        p.arms[d]=hand(.12+.18*lift,-.27+.29*sway*d,.24-.2*sway*d)
        p.jump=.061*bounce
        p.lean=sway*.23
        break
      }
      case 1: { // Point at the crowd, then throw both hands into the air.
        const point=.5+.5*d*cos(phase)
        const up=max(0,sin(phase/2))**3
        p.arms[d]=hand(.22-.31*point+.065*up,
          -.24+.32*point+up*.48,.11+.37*point-.23*up)
        p.legs[d]=foot(.27+.06*lift,.1*lift,.19*lift)
        p.yaw=-.48*cos(phase)
        p.look=-.31*cos(phase)
        p.down=.175-.12*up+.045*cos(phase*2)
        p.lean=.24*sin(phase/2)
        break
      }
      case 2: { // Hunched driver, huge steering wheel, imaginary speed bumps.
        const steer=sin(phase*.5)
        p.arms[d]=hand(.025-.09*d*steer,-.075+d*.23*steer,.42)
        p.legs[d]=foot(.245,lift*.11,.10+lift*.18,.36)
        p.down=.21+.08*cos(phase*2)
        p.bend=.3+.16*cos(phase*2)
        p.lean=.32*steer
        p.x=-.13*steer
        p.look=.46*steer
        p.jump=.11*max(0,-cos(phase))**3
        break
      }
      case 3: { // Serve with one arm, then swing across the body.
        const smash=.5+.5*sin(phase)
        p.arms[d]=d>0?hand(.42-.61*smash,.24-.38*smash,.02+.45*smash)
          :hand(.22,-.38+.68*smash,.27)
        p.legs[d]=foot(.31,.09*lift,.12*d+.04*lift,.32)
        p.twist=.37*sway
        p.yaw=.69*sway
        p.x=.11*sway
        p.bend=.24+.25*smash
        p.down=.20+.05*sway
        p.lean=-.24*sway
        p.look=.24*sway
        break
      }
    }
  }
  return p
}

function blend(target,patch,weight) {
  for (const key of Object.keys(patch)) target[key]+=(patch[key]-target[key])*weight
}

export function accent(p,event,t,style) {
  const age=t-event.t
  if (age<0 || age>.61) return 0
  const k=min(1,age/.065+.34)*max(0,1-max(0,age-.16)/.40)**1.45
  if (event.miss) {
    blend(p,{down:.25,bend:.52,nod:.96,look:.48*sin(age*23),yaw:0,lean:0,jump:0},k)
    for (const d of [-1,1]) blend(p.arms[d],hand(.11,-.48,.06),k)
    return 0
  }
  const lane=event.lane, side=lane<2?-1:1
  const shake=sin(age*43+style)
  p.twist+=shake*k*.44
  p.x+=shake*k*.074
  p.scale+=k*(lane===2?.083:-.065)
  p.turn+=side*k*[1.04,1.14,.55,1.28][lane]
  p.hip+=k*side*.17
  p.look-=k*side*.64
  // Four distinct accents: side kick, squat, rocket, backwards lean.
  if(lane===0) {
    blend(p.legs[-1],foot(.62,.41,.13,.5,-.4),k)
    blend(p.arms[1],hand(.22,.38,.16),k)
    p.lean-=.41*k
    p.bend+=.42*k
  } else if(lane===1) {
    blend(p,{z:-.18,down:.28,bend:1.04,nod:.22,lean:0,jump:0},k)
    for (const d of [-1,1]) blend(p.arms[d],hand(.24,-.05,.41),k)
  } else if(lane===2) {
    const flight=min(1,age/.47)
    p.jump+=1.38*flight*(1-flight)
    for (const d of [-1,1]) {
      blend(p.arms[d],hand(.21,.41,.16),k)
      blend(p.legs[d],foot(.27,.26,-.24,.36,.57),k)
    }
  } else {
    p.lean+=.31*k
    p.bend-=.6*k
    p.nod-=.43*k
    blend(p.legs[1],foot(.36,.34,.4,.32,-.48),k)
    blend(p.arms[-1],hand(.3,.28,.19),k)
  }
  // Each eighth hit adds a spin on the landing.
  if (event.spin) {
    const f=min(1,age/.55)
    p.turn+=TAU*f*f*(3-2*f)
  }
  return k
}
