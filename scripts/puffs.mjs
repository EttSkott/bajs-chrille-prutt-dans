// Original pitched air bursts. A slow opening and abrupt closure excite
// three resonant cavities. The pulses alternate strength and occasionally skip.
import { save } from './wav.mjs'
const sr = 24000
const tau = Math.PI * 2
let seed = 0xdecafbad
function random() {
  seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
  return seed / 2147483648 - 1
}
function cavity(frequency, bandwidth) {
  const r = Math.exp(-Math.PI * bandwidth / sr)
  const a = 2 * r * Math.cos(tau * frequency / sr)
  let y1 = 0, y2 = 0, prev = 0
  return x => {
    const y = a*y1 - r*r*y2 + (1-r)*(x-prev)
    prev = x
    y2 = y1
    y1 = y
    return y
  }
}

function render(name, pitch, seconds, flutter, throat, wet, squeak=false) {
  const samples = new Float32Array(Math.round(seconds * sr))
  const low = cavity(throat,125), mid = cavity(throat*2.45,245)
  const spray = cavity(1700+500*wet,950)
  let phase=1, flap=0, jitter=1, aperture=.6, cycle=0
  let previousFlow=0, click=0, grain=1, drift=0, hiss=0
  for (let i=0; i<samples.length; i++) {
    const t=i/sr, u=t/seconds
    drift += (random()-drift)*.008
    flap += tau*flutter*(1+.22*Math.sin(31*t)+drift)/sr
    const flutterWave = Math.sin(flap+.38*Math.sin(1.7*flap))
    const pressure = (1-Math.exp(-t*420))*(1-u**3)*(.72+.28*flutterWave)
    const bend = squeak
      ? 1.08+.22*Math.sin(Math.PI*u)-.71*u**1.65
      : 1+.23*Math.exp(-t*53)-.37*u**3
    phase += pitch*bend*jitter*(1+.054*flutterWave+.24*drift)/sr
    if (phase>=1) {
      phase -= 1
      cycle++
      jitter=1+random()*(.045+.065*wet+.065*u)
      aperture=.56+.105*random()+.065*flutterWave
      grain=(1+.2*random())*(cycle%2?1:1-wet*.44)
      if (random()<-.84+.12*wet) grain*=.27
    }
    const p=phase/aperture
    const flow=p<1?Math.sin(Math.PI*p**2.6)*grain:0
    const impulse=(flow-previousFlow)*sr/(pitch*10)
    if (!flow && previousFlow>0) click+=grain*(.55+.3*random())
    previousFlow=flow
    click*=.958
    const noise=random()
    hiss+=.23*(noise-hiss)
    const source=impulse+.45*flow+wet*click*hiss
    const body=.55*source+1.6*low(source)+.95*mid(source)
    const air=spray(noise)*(.07+.2*u+wet*(click+.11*flow))
    samples[i]=Math.tanh(2.3*pressure*(body*(1-u**5)+air))*Math.min(1,(samples.length-i-1)/240)
  }
  save(name,sr,samples)
}
render('puff-0',73.416,.635,14,255,.86)
render('puff-1',110,.428,23,345,1)
render('puff-2',146.83,.518,17,430,.58)
render('puff-3',174.61,.384,29,510,.75)
render('miss',302,.295,19,650,.47,true)
