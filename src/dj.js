// A porcelain hype man. All punchlines run on song time so pausing or
// losing focus cannot skip an animation. Flushing never affects scoring.
const flushLines=[
  'Hallå! Jag jobbar här!',
  'Det där var min hörlur!',
  'Vem spolade ner basen?',
  'Nu har jag vatten i lurarna.',
  'Jag ringer facket.'
]
const comboLines=[
  'Jag sa SLÄPP BASEN!',
  'Inte hela frukosten!',
  'Vilken tonart? B-moll?',
  'Nej. Bajs-dur.',
  'Vem åt tre kebabrullar?',
  'Jag vägrar ta emot det där.'
]
const cues=[
  [4,'Rör inte spolknappen!'],
  [33,'Håll inne nu, Chrille…'],
  [40,'Jag sa INNE!'],
  [125,'Sista paret kalsonger!'],
  [135,'De höll inte.']
]
const byId=id=>document.getElementById(id)
export class ToiletDJ {
  constructor() {
    this.button=byId('dj')
    this.bubble=byId('shout')
    this.reset()
  }

  resize({cx,w,y,s,wide}) {
    const size=Math.max(47,Math.min(s*.31,w*(wide?.095:.18),116))
    const dx=Math.min(s*.75,w*(wide?.232:.485)-size*.5)
    this.button.style.cssText='--size:'+size+'px;left:'+(cx+dx-size/2)+'px;top:'+(y-size*.71)+'px'
  }

  reset() {
    this.until=-1
    this.cue=0
    this.flushes=this.combos=this.clouds=0
    this.splashAt=-5
    this.bubble.hidden=true
    byId('game').classList.remove('quip')
  }

  say(time,text,seconds=1.9) {
    this.from=time
    this.until=time+seconds
    this.bubble.textContent=text
  }

  combo(time) {
    if(this.until<time+.35) this.say(time+1.12,comboLines[this.combos%comboLines.length],1.67)
    this.combos++
  }

  flush(time) {
    if(time-this.splashAt<.55)return false
    this.splashAt=time
    this.say(time,flushLines[this.flushes++%flushLines.length])
    return true
  }

  draw(t,beat,jet,rave) {
    if(rave && this.cue<cues.length && beat>=cues[this.cue][0]) {
      const [,line]=cues[this.cue++]
      if(t-this.splashAt>1) this.say(t,line,2.4)
    }
    const bounce=Math.sin(Math.PI*beat)**2
    const party=this.combos>0 || jet
    const lift=bounce*(party?19:8)
    this.button.style.transform='translateY(-'+lift+'%) rotate('+(Math.sin(beat*Math.PI)*9)+'deg) scaleY('+(1-.09*(1-bounce))+')'
    const p=Math.max(0,Math.min(1,(t-this.splashAt)/.76))
    const water=byId('splash')
    water.style.opacity=String(Math.min(1,3*(1-p)))
    water.setAttribute('transform','translate(0 '+(-38*Math.sin(p*Math.PI))+')')
    byId('tank').setAttribute('transform','translate(0 '+(-6*bounce-13*Math.sin(p*Math.PI))+')')
    const visible=t>=this.from && t<this.until && (jet?.arc??0)<.42
    this.bubble.hidden=!visible
    byId('game').classList.toggle('quip',!!visible)
  }

  receipt(round) {
    const verdict=!round.life?'Stopp i avloppet.':!round.miss?'Perfekt! Misstänkt rena kalsonger.':
      this.flushes>=3?'Hedersmedlem i Spolklubben.':round.bestCombo>=24?'Portad från samtliga festivaltoaletter.':
      this.clouds>=3?'Du får vädra på vägen hem.':'Godkänd av kommunens rövmästare.'
    return '<div class="verdict">'+verdict+'</div><div class="receipt">Megafjärtar '+this.combos+' · Spräckta moln '+this.clouds+' · Spolningar '+this.flushes+'</div>'
  }
}
