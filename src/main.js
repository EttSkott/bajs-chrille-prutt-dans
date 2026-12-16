import {installPicker,soloStyle} from './picker.js'
import { ToiletDJ } from './dj.js'
import {installWardrobe,preferences} from './outfits.js'
import { MenuMusic } from './menu-music.js'
import { startIntro } from './intro.js'
import { Band } from './band.js'
import { Dancer } from './dancer.js'
import { names, hardstyleStart } from './moves.js'
import { Stage } from './stage.js'
import { song } from './song.js'
import { Round } from './round.js'

const $ = id => document.getElementById(id)
const stage = new Stage()
const music = new Band()
const dj=new ToiletDJ()
$('dj').onclick=()=>{
  if(state==='playing' && dj.flush(now())) music.flush()
}
let rave=true
try {rave=localStorage.getItem('pruttdans.låt')!=='baktryck'}catch{}
const recordKey=()=>rave?'pruttdans.rekord.muzz1':'pruttdans.rekord'
let state = 'menu', high = 0, dancer, chart, round, origin, pausedAt, countIn
let lastFrame = 0, travel = 0, busy = false
const wall = () => performance.now()/1000
const now = () => music.time - origin
const format = value => value.toLocaleString('sv-SE')
function selectTrack() {
  $('songLabel').textContent=rave?'Hardstyle':'Baktryck'
  $('songs').setAttribute('aria-label','Byt låt till '+(rave?'Baktryck':'Hardstyle'))
  high=0
  try {high=Number(localStorage.getItem(recordKey()))||0} catch {}
  $('high').textContent=format(high)
}
selectTrack()
$('songs').onclick=()=>{
  if(busy)return
  rave=!rave
  try {localStorage.setItem('pruttdans.låt',rave?'muzz':'baktryck')}catch{}
  selectTrack()
  if(!picker.solo)selected=rave?hardstyleStart:0
  preview()
  $('songLabel').animate([{scale:1.26},{scale:1}],{duration:260})
}

let menuEnabled=true
const playlist=new MenuMusic(music,(index,playing,error)=>{
  $('mixName').textContent=error?'Försök igen':'Muzzing 0'+(index+1)
  $('musicToggle').setAttribute('aria-pressed',String(playing))
  $('musicToggle').setAttribute('aria-label',(playing?'Pausa':'Spela')+' Muzzing at 145, mix '+(index+1))
})
function menuSound() {
  if(menuEnabled && !busy && state==='menu' && !document.hidden && !music.muted) playlist.play()
}
const outfit=preferences()
const intro=startIntro(menuSound,outfit.clown)

// A browser can require a gesture for audible playback. Don't consume
// that gesture or override the player's own pause, mute or Play choice.
function retryMenuSound(event) {
  if(intro.active || event.defaultPrevented || event.repeat || event.target.closest?.('#play,#jukebox,#sound,#skipIntro,#mixer')) return
  menuSound()
}
document.addEventListener('pointerup',retryMenuSound)
document.addEventListener('touchend',retryMenuSound,{passive:true})
document.addEventListener('keydown',retryMenuSound)

$('musicToggle').onclick=()=>{
  menuEnabled=!playlist.active
  if(!menuEnabled) playlist.stop()
  else {
    if(music.muted) setSilence(false)
    menuSound()
  }
}
$('nextMix').onclick=()=>{
  menuEnabled=true
  if(music.muted) setSilence(false)
  playlist.play(true)
}

let selected=soloStyle(), previewStart=0, startBeat=0
if(selected<0)selected=rave?hardstyleStart:0
const picker=installPicker(()=>selected,index=>preview(index-selected))
function preview(delta=0) {
  selected=(selected+delta+names.length)%names.length
  $('styleName').textContent=names[selected]
  previewStart=wall()
  startBeat=Math.floor(playlist.beat??0)
  if(delta) menuSound()
  if(picker.solo)picker.save()
  dancer?.reset(selected,previewStart)
}


function launch(lane,mega=false) {
  const t=now(), b=chart.beatAt(t)
  stage.launch(t,lane,mega,chart.atBeat(b+1)-t)
}

const inputs=new Map()
function down(id,lane) {
  if(state!=='playing'||inputs.has(id)) return
  inputs.set(id,lane)
  press(lane)
}
function up(id,abort=false) {
  const lane=inputs.get(id)
  inputs.delete(id)
  if (state==='playing' && lane!==undefined && ![...inputs.values()].includes(lane)) {
    feedback(round.release(lane,now(),abort))
  }
}

stage.onPop=(lane,style)=>{
  if(state!=='playing') return
  dj.clouds++
  music.pop(lane,style)
  launch(lane)
  dancer.pose(now(),{lane:(lane+2)%4,result:'pop'})
  announce(['Raketfis!','Blötstart!','Turbotarm!','Fis i omlopp!'][lane],'','#ffeb52')
}

const arrow = i => '<svg class="l'+i+'" aria-hidden="true"><use href="#arrow"/></svg>'
const arrows = [0,1,2,3].map(arrow).join('')
const pads = ['Vänster','Ner','Upp','Höger'].map((name,i) => {
  const button = document.createElement('button')
  button.className = 'pad l'+i
  button.setAttribute('aria-label',name)
  button.innerHTML = arrow(i)+'<small>'+'ASWD'[i]+'</small>'
  button.addEventListener('pointerdown', event => {
    event.preventDefault()
    if(button.hasPointerCapture && event.isTrusted) button.setPointerCapture(event.pointerId)
    down(event.pointerId,i)
  })
  for(const name of ['pointerup','pointercancel','lostpointercapture']) {
    button.addEventListener(name,e=>up(e.pointerId,name!=='pointerup'))
  }
  button.addEventListener('contextmenu',e=>e.preventDefault())
  button.addEventListener('click', e=>{
    if(!e.detail && !e.pointerType) { down('access',i); up('access') }
  })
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
    if (i>=0) down(e.code,i%4)
    else pause()
  }
})
document.addEventListener('keyup',e=>up(e.code))
window.addEventListener('blur',()=>{ if(state==='playing') pause() })
function resize() {
  const layout = stage.resize(state!=='menu',dancer?.dressing)
  dancer?.resize(layout)
  dj.resize(layout)
  if(state==='menu') {
    const {cx,y,s,w}=layout
    const dx=Math.min(w*.5-32,s*.77,cx-30)
    $('styles').style.cssText='left:'+cx+'px;top:'+(y-s*.44)+'px;width:'+(2*dx+46)+'px'
    $('styleName').style.left=cx+'px'
    const top=$('action').getBoundingClientRect().top
    $('styleName').style.top=(dancer?.dressing?top-24:Math.min(y+.057*s,top-20))+'px'
  }
  travel = $('highway').clientHeight
}
window.addEventListener('resize',resize)
window.visualViewport?.addEventListener('resize',resize)

function switchTo(next) {
  const refresh=(state==='menu')!==(next==='menu')
  state = document.body.dataset.state = next
  if (refresh) resize()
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
  $('mixer').hidden=state!=='paused' && title!=='Så spelar du'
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
  clearTrack()
  $('high').textContent = format(high)
  switchTo('menu')
  preview()
  menuSound()
}
$('back').onclick = menu
$('help').onclick = () => dialog('Så spelar du',
  '<div class="miniArrows">'+arrows+'</div>'+
  '<p>Byt låt växlar mellan Hardstyle och Baktryck. Tryck på dansnamnet för att välja bland elva danser. Slå av automatiska byten för att behålla din favorit. Byt kläder eller ta av näsan under Skins.</p>'+
  '<p>Tryck när den fallande pilen möter samma pil längst ner. Två pilar samtidigt? Använd båda tummarna!</p>'+
  '<p>På dator funkar <b>piltangenterna</b> eller <b>A S W D</b> i den ordningen.</p>'+
  '<p><b>Lång svans?</b> Håll kvar tills den tar slut för 100 extra poäng. Släpper du tidigare behåller du träffen.</p>'+
  '<p>Spräck moln för att flyga. Åtta i rad ger en megafjärt. Tryck på DJ Dasset för att spola. Det är gratis. Än så länge.</p>',
  'Jag fattar',menu,false)
$('sound').onclick = () => {
  setSilence(!music.muted)
  if(!music.muted) menuSound()
}
function setSilence(muted) {
  if (!muted && !music.volume) {
    music.volume=.85
    $('volume').value='85'
  }
  music.setMuted(muted)
  $('silence').textContent=muted?'Slå på':'Stäng av'
  $('sound').querySelector('use').setAttribute('href',music.muted?'#quiet':'#speaker')
  $('sound').ariaLabel = music.muted?'Slå på ljud':'Stäng av ljud'
}
$('silence').onclick=()=>setSilence(!music.muted)
$('volume').oninput=e=>{
  music.volume=Number(e.target.value)/100
  setSilence(music.volume===0)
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
  if (document.hidden) {
    if(state==='menu') playlist.stop()
    pause()
  } else if(!intro.active) menuSound()
})

function pause() {
  if (state!=='playing') return
  pausedAt = Math.max(0,now())
  music.stop()
  for(const id of [...inputs.keys()]) up(id,true)
  switchTo('paused')
  dialog('Paus','<p>Vädrar lokalen…</p>','Fortsätt',()=>play(true))
}

async function play(resume=false) {
  if (busy) return
  busy=true
  $('styleName').disabled=$('skins').disabled=$('songs').disabled=$('play').disabled=true
  const menuBuffer=playlist.voice?.index===0 ? playlist.voice.source.buffer : null
  playlist.stop()
  $('play').querySelector('span').textContent='Laddar gas…'
  try {
    await music.unlock(rave,menuBuffer)
    if (!resume) {
      chart=song(rave)
      round=new Round(chart.notes)
      countIn=-1
      clearTrack()
      dj.reset()
      dancer.rave=rave && !picker.solo
      dancer.reset(selected)
      pausedAt=0
      updateHUD()
    }
    switchTo('playing')
    $('play').blur()
    chart.duration=music.buffers[0].duration
    origin=music.time-pausedAt+(resume?0:.18)
    music.start(origin,pausedAt)
    if (document.hidden) pause()
  } catch (error) {
    console.error(error)
    menu()
    dialog('Hoppsan','<p>Ljudet kunde inte starta. Tryck på Play igen.</p>','OK',menu,false)
  } finally {
    busy=false
    $('styleName').disabled=$('skins').disabled=$('songs').disabled=$('play').disabled=false
    $('play').querySelector('span').textContent='Play'
  }
}
$('play').onclick = () => play()

function clearTrack() {
  $('highway').replaceChildren()
  stage.clearClouds()
  $('dance').classList.remove('inFlight')
  inputs.clear()
  $('dance').getAnimations().forEach(a=>a.cancel())
  $('judge').getAnimations().forEach(a=>a.cancel())
  $('judge').replaceChildren()
  $('game').classList.remove('hot')
  for (const pad of pads) pad.classList.remove('lit','holding')
}

function finish() {
  clearTrack()
  music.stop()
  switchTo('result')
  const record=round.score>high
  if (record) {
    high=round.score
    try { localStorage.setItem(recordKey(),String(high)) } catch {}
  }
  dialog(round.life?'Låten klar!':'Game over',
    dj.receipt(round)+
    (record?'<p>Nytt rekord!</p>':'')+'<output>'+format(round.score)+' p</output>'+
    'Hållbonus <b>+'+(round.holds*100)+'</b><br>Bästa combo <b>'+round.bestCombo+'×</b> · Träff <b>'+round.accuracy+'%</b>'+
    '<div class="stats">'+['perfect','good','miss'].map(k=>'<div>'+k.toUpperCase()+'<b>'+round[k]+'</b></div>').join('')+'</div>',
    'Spela igen',()=>play())
}

function updateHUD() {
  $('score').textContent=format(round.score)
  $('combo').textContent=round.combo+'×'
  $('accuracy').textContent=round.accuracy+'%'
  $('life').firstElementChild.style.transform='scaleX('+round.life/100+')'
  $('life').setAttribute('aria-valuenow',round.life)
  $('game').classList.toggle('hot',round.combo>=8)
  $('life').classList.toggle('danger',round.life<=25)
  $('dance').textContent=names[dancer.style]
}
function feedback(events) {
  if (!events.length) return
  const t=now()
  let last
  for (const note of events) {
    if(note.note) {
      note.note.el?.remove()
      pads[note.lane].classList.remove('holding')
      music.release(note.lane)
      if(note.result==='bonus') announce('+100','Tarmen höll!','#baff31')
      continue
    }
    last=note
    const holding=note.end && note.result!=='miss'
    if(holding) {
      pads[note.lane].classList.add('holding')
      note.el?.classList.add('held')
    } else note.el?.remove()
    if (note.result==='miss') music.miss()
    else {
      if (note.combo && note.combo%8===0) {
        dj.combo(t)
        if(!picker.solo)dancer.switchDance((dancer.style+1)%names.length,t,chart.beatAt(t),Math.round(note.beat)+3)
        $('dance').animate([{scale:'1.16',color:'#bcff34'},{scale:'1'}],{duration:540})
      }
      music.hit(note,note.time-now())
      if(note.combo%8===0) launch(note.lane,true)
      stage.puff(t,note.lane,dancer.style,note.combo)
    }
    dancer.pose(t,note)
  }
  updateHUD()
  if(!last) return
  const combo=round.combo
  const joke=combo && last.end?'Håll kvar!':combo===0?['Läckage!','Bromsspår!','Aj, min ring!','Blötfis!'][round.miss%4]:combo%8===0?(picker.solo?'Megafjärt!':'Ny dans!'):combo%4===0
    ? ['Rumptrumpet!','Kalsongkaos!','Brun dimma!','Tarmageddon!','Ring en rörmokare!'][Math.floor(combo/4)%5]:''
  announce(last.result+'!',joke,{perfect:'#baff31',good:'#46eeff',miss:'#ff599d'}[last.result])
}

function announce(title,joke,color) {
  const judge=$('judge')
  judge.innerHTML='<span>'+title+'</span>'+(joke?'<small>'+joke+'</small>':'')
  judge.style.color=color
  judge.getAnimations().forEach(a=>a.cancel())
  judge.animate([
    {opacity:1,transform:'rotate(-6deg) scale(1.2)'},
    {opacity:1,offset:.55},
    {opacity:0,transform:'translateY(-18px) rotate(-4deg)'}
  ],{duration:640,fill:'forwards'})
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
  const beat=chart.beatAt(t)
  const step=chart.atBeat(beat+1)-t
  $('progress').style.transform='scaleX('+Math.max(0,t/chart.duration)+')'
  if (countIn<4 && countIn!==Math.max(-1,Math.floor(beat))) {
    countIn=Math.max(-1,Math.floor(beat))
    $('dance').textContent=['3','2','1','Släpp loss!'][countIn]??names[dancer.style]
  }
  if (beat<0) $('dance').textContent='Gasa upp!'
  const lead=1.68-.45*Math.min(1,beat/190)
  $('beats').style.transform='translateY('+((beat%1-1)*travel*step/lead)+'px)'
  $('beats').style.backgroundSize='100% '+(travel*step/lead)+'px'
  for(const n of round.held.values()) {
    if(!n.el) continue
    n.el.style.transform='translateY(-50%)'
    n.tail.style.height=Math.max(0,(n.end-t)*travel/lead)+'px'
  }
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
      if(n.end) {
        n.tail=document.createElement('span')
        n.tail.className='tail'
        n.tail.textContent='HÅLL'
        n.el.prepend(n.tail)
      }
      $('highway').append(n.el)
    }
    if(n.end) n.tail.style.height=Math.min((n.end-n.time)/lead,1-f)*travel+'px'
    n.el.style.opacity=Math.min(1,10*(1-f))
    n.el.style.transform='translateY(-50%) translateY('+(-f*travel)+'px)'
  }
  return beat
}

function frame(ms) {
  requestAnimationFrame(frame)
  const playing=state==='playing'
  const previewing=state==='menu' && !dancer?.dressing && ms/1000-previewStart<24
  if (document.hidden || ms-lastFrame<(playing||previewing?13:31)) return
  lastFrame=ms
  if (state==='paused' || intro.active) return
  if (state==='menu') playlist.update()
  const t=playing?now():wall()
  const beat=playing?tick():state==='menu' && playlist.beat!==null
    ? playlist.beat-startBeat : (t-previewStart)*2
  if(playing && state!=='playing') return
  stage.draw(t,beat+4,playing && rave)
  if(playing)dj.draw(t,beat,stage.jet,rave)
  $('dance').classList.toggle('inFlight',(stage.jet?.arc??0)>.16)
  dancer?.draw(t,beat,playing?round.combo:0,playing,stage.jet)
}

async function init() {
  resize()
  requestAnimationFrame(frame)
  try {
    dancer=new Dancer($('chrille'))
    resize()
    let ready=0
    const loaded=()=>intro.progress(++ready/2)
    await Promise.all([dancer.load().then(loaded),music.preload().then(loaded)])
    installWardrobe(dancer,outfit,resize,preview)
    preview()
    dancer.draw(wall(),0,0,false)
    $('play').querySelector('span').textContent='Play'
    $('play').disabled=false
    resize()
  } catch (error) {
    console.error(error)
    intro.finish()
    $('error').hidden=false
    $('error').textContent=dancer?'Chrille eller musiken kunde inte laddas. Kontrollera anslutningen och försök igen.':'Spelet behöver WebGL 2. Öppna sidan i en webbläsare med 3D-stöd.'
    $('play').querySelector('span').textContent='Ladda om'
    $('play').disabled=false
    $('play').onclick=()=>location.reload()
  }
}
init()
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(console.warn)
}
