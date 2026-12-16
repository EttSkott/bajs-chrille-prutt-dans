import { Band } from './band.js'
import { Dancer, danceName } from './dancer.js'
import { Stage } from './stage.js'
import { song } from './song.js'
import { Round } from './round.js'

const $ = id => document.getElementById(id)
const stage = new Stage()
const music = new Band()
const storageKey = 'pruttdans.rekord'
let state = 'menu', high = 0, dancer, chart, round, origin, pausedAt, beatIndex
let lastFrame = 0, travel = 0, busy = false
const wall = () => performance.now()/1000
const now = () => music.time - origin
const format = value => value.toLocaleString('sv-SE')
try { high = Number(localStorage.getItem(storageKey)) || 0 } catch {}
$('high').textContent = format(high)

const arrow = i => '<svg class="l'+i+'" aria-hidden="true"><use href="#arrow"/></svg>'
const arrows = [0,1,2,3].map(arrow).join('')
document.querySelector('.miniArrows').innerHTML = arrows
const pads = ['Vänster','Ner','Upp','Höger'].map((name,i) => {
  const button = document.createElement('button')
  button.className = 'pad l'+i
  button.setAttribute('aria-label',name)
  button.innerHTML = arrow(i)+'<small>'+'ASWD'[i]+'</small>'
  button.addEventListener('pointerdown', event => {
    event.preventDefault()
    press(i)
  })
  button.addEventListener('click', event => { if (!event.detail) press(i) })
  $('pads').append(button)
  return button
})
const keys = ['ArrowLeft','ArrowDown','ArrowUp','ArrowRight','KeyA','KeyS','KeyW','KeyD']
document.addEventListener('keydown', e => {
  if (state !== 'playing' || e.ctrlKey || e.metaKey || e.altKey) return
  const i = keys.indexOf(e.code)
  if (i>=0 || e.code==='Space' || e.code==='Escape') {
    e.preventDefault()
    if (e.repeat) return
    if (i>=0) press(i%4)
    else pause()
  }
})
function resize() {
  const layout = stage.resize(state!=='menu')
  dancer?.resize(layout)
  travel = $('highway').clientHeight
}
window.addEventListener('resize',resize)
window.visualViewport?.addEventListener('resize',resize)

function switchTo(next) {
  state = document.body.dataset.state = next
  resize()
}

function dialog(title,html,action,onConfirm,back=true) {
  $('heading').textContent = title
  $('details').innerHTML = html
  $('confirm').textContent = action
  $('confirm').onclick = () => {
    $('panel').close()
    onConfirm()
  }
  $('back').hidden = !back
  $('panel').showModal()
}
$('panel').oncancel = e => {
  e.preventDefault()
  if (state==='paused') $('confirm').click()
  else menu()
}
function menu() {
  $('panel').close()
  music.stop()
  $('high').textContent = format(high)
  switchTo('menu')
}
$('back').onclick = menu
$('help').onclick = () => dialog('Så spelar du',
  '<div class="miniArrows">'+arrows+'</div>'+
  '<p>Tryck när den fallande pilen möter samma pil längst ner. Två pilar samtidigt? Använd båda tummarna!</p>'+
  '<p>På dator funkar <b>piltangenterna</b> eller <b>A S W D</b> i den ordningen.</p>'+
  '<p>Åtta träffar i rad ger en ny dans. Missar kostar liv. Håll ut till sista prutten!</p>',
  'Jag fattar',menu,false)
$('sound').onclick = () => {
  music.setMuted(!music.muted)
  $('sound').querySelector('use').setAttribute('href',music.muted?'#quiet':'#speaker')
  $('sound').ariaLabel = music.muted?'Slå på ljud':'Stäng av ljud'
}
$('fullscreen').hidden = !document.fullscreenEnabled
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch { $('fullscreen').hidden=true }
}
$('pauseGame').onclick = pause
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})

function pause() {
  if (state!=='playing') return
  pausedAt = now()
  music.stop()
  switchTo('paused')
  dialog('Paus','<p>Chrille hämtar andan.</p>','Fortsätt',()=>play(true))
}

async function play(resume=false) {
  if (busy) return
  busy=true
  try {
    await music.unlock()
    if (!resume) {
      chart=song()
      round=new Round(chart.notes)
      beatIndex=0
      $('highway').replaceChildren()
      $('judge').textContent=''
      dancer.last=-5
      pausedAt=0
      updateHUD()
    }
    switchTo('playing')
    $('play').blur()
    origin=music.time-pausedAt+(resume?0:.18)
    music.start(chart.beats,origin)
    if (document.hidden) pause()
  } catch (error) {
    console.error(error)
    menu()
    dialog('Hoppsan','<p>Ljudet kunde inte starta. Tryck på Play igen.</p>','OK',menu,false)
  } finally { busy=false }
}
$('play').onclick = () => play()

function finish() {
  music.stop()
  switchTo('result')
  const record=round.score>high
  if (record) {
    high=round.score
    try { localStorage.setItem(storageKey,String(high)) } catch {}
  }
  dialog(round.life?'Låten klar!':'Game over',
    (record?'<b>Nytt rekord!</b>':'')+'<output>'+format(round.score)+' p</output>'+
    'Bästa combo <b>'+round.bestCombo+'×</b> · Träff <b>'+round.accuracy+'%</b>'+
    '<div class="stats">'+['perfect','good','miss'].map(k=>'<div>'+k.toUpperCase()+'<b>'+round[k]+'</b></div>').join('')+'</div>',
    'Spela igen',()=>play())
}

function updateHUD() {
  $('score').textContent=format(round.score)
  $('combo').textContent=round.combo+'×'
  $('accuracy').textContent=round.accuracy+'%'
  $('life').firstElementChild.style.transform='scaleX('+round.life/100+')'
  $('life').setAttribute('aria-valuenow',round.life)
  $('dance').textContent=danceName(round.combo)
}
function feedback(events) {
  if (!events.length) return
  const t=wall()
  for (const note of events) {
    note.el?.remove()
    if (note.result==='miss') music.miss()
    else {
      music.hit(note.beat,note.lane,round.combo)
      stage.puff(t,note.lane)
    }
    dancer.pose(t,note,round.combo)
  }
  const last=events[events.length-1]
  const judge=$('judge')
  judge.textContent=last.result
  judge.style.color={perfect:'#baff31',good:'#46eeff',miss:'#ff599d'}[last.result]
  judge.getAnimations().forEach(a=>a.cancel())
  judge.animate([
    {opacity:1,transform:'rotate(-6deg) scale(1.2)'},
    {opacity:1,offset:.55},
    {opacity:0,transform:'translateY(-18px) rotate(-4deg)'}
  ],{duration:480,fill:'forwards'})
  updateHUD()
}

function press(i) {
  if (state!=='playing') return
  const events=round.hit(i,now())
  const pad=pads[i]
  pad.classList.add('lit')
  clearTimeout(pad.flash)
  pad.flash=setTimeout(()=>pad.classList.remove('lit'),110)
  feedback(events)
  if (!round.life) finish()
}

// Positions are recalculated from absolute audio time, even after a slow frame.
function tick() {
  const t=now()
  feedback(round.advance(t))
  if (!round.life || t>=chart.duration) { finish(); return 0 }
  while (beatIndex+1<chart.beats.length && chart.beats[beatIndex+1].time<=t) beatIndex++
  const current=chart.beats[beatIndex]
  const beat=Math.max(0,current.i+(t-current.time)/current.step)
  $('progress').style.transform='scaleX('+Math.max(0,t/chart.duration)+')'
  if (beat<4) $('dance').textContent=['3','2','1','Kör!'][Math.floor(beat)]
  else if (beat<5) $('dance').textContent=danceName(round.combo)

  const lead=1.48-.40*Math.min(1,beat/128)
  for(let i=round.cursor; i<chart.notes.length; i++) {
    const n=chart.notes[i]
    if (n.result) continue
    const f=(n.time-t)/lead
    if (f>1) break
    if (!n.el) {
      n.el=document.createElement('div')
      n.el.className='note l'+n.lane
      n.el.style.setProperty('--lane',n.lane)
      n.el.innerHTML=arrow(n.lane)
      $('highway').append(n.el)
    }
    n.el.style.opacity=Math.min(1,10*(1-f))
    n.el.style.transform='translateY(-50%) translateY('+(-f*travel)+'px)'
  }
  return beat
}

function frame(ms) {
  requestAnimationFrame(frame)
  const playing=state==='playing'
  if (document.hidden || ms-lastFrame<(playing?12:31)) return
  lastFrame=ms
  const t=wall()
  const beat=playing ? tick() : t*1.6
  stage.draw(t,beat)
  dancer?.draw(t,beat,playing?round.combo:0,playing)
}

async function init() {
  resize()
  requestAnimationFrame(frame)
  try {
    dancer=new Dancer($('chrille'))
    resize()
    await dancer.load()
    dancer.draw(wall(),0,0,false)
    $('play').querySelector('span').textContent='Play'
    $('play').disabled=false
  } catch (error) {
    console.error(error)
    $('error').hidden=false
    $('error').textContent=dancer?'Chrille kunde inte laddas. Kontrollera anslutningen och försök igen.':'Spelet behöver WebGL 2. Öppna sidan i en webbläsare med 3D-stöd.'
    $('play').querySelector('span').textContent='Ladda om'
    $('play').disabled=false
    $('play').onclick=()=>location.reload()
  }
}
init()
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(console.warn)
}
