// All offsets are fractions of stage height. Sample this curve for the
// character and the trail so a slow frame can't leave holes in the exhaust.
const {sin,cos,PI,max,min}=Math
const tau=2*PI
const clip=x=>max(0,min(1,x))
const smooth=x=>x*x*(3-2*x)
export const landingEnd=1.35

export function trajectory(f,u) {
  const phase=clip(u)
  const arc=4*phase*(1-phase)
  const drift=sin(phase*tau)*arc
  return {
    arc,
    x:f.side*f.width*drift,
    up:arc*(f.height+.022*cos(phase*tau*2+f.lane))
  }
}

export function flightPose(f,t) {
  const {side,mega,start,duration}=f
  const u=(t-start)/duration
  const pos=trajectory(f,u)
  const turn=side*tau*smooth(clip(u))
  const air=smooth(clip(u/.17))*smooth(clip((1-u)/.15))
  const load=sin(PI*clip((u+.105)/.105))
  const land=sin(PI*clip((u-.965)/.34))**2
  const stretch=sin(PI*clip(u/.25))
  return {...pos,air,side,mega,turn,u,stretch,
    bank:side*(mega?.56:.4)*sin(tau*clip(u))*air,
    squash:load*.64+land}
}
