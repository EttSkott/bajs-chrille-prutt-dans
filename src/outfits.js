import {looks} from './wardrobe.js'

const get=id=>document.getElementById(id)
const key='pruttdans.outfit'
export function preferences() {
  let prefs
  try {prefs=JSON.parse(localStorage.getItem(key))}catch {}
  return {skin:Number.isInteger(prefs?.skin)&&looks[prefs.skin]?prefs.skin:0,clown:prefs?.clown!==false}
}

export function installWardrobe(dancer,prefs,resize,preview) {
  function dress(index) {
    prefs.skin=(index+looks.length)%looks.length
    const look=looks[prefs.skin]
    dancer.wardrobe.apply(prefs.skin,prefs.clown)
    get('clown').setAttribute('aria-pressed',String(prefs.clown))
    get('clown').lastElementChild.textContent=prefs.clown?'Clown på':'Clown av'
    if(dancer.dressing)get('styleName').textContent=look.name
    for(const [i,b] of [...get('swatches').children].entries()) {
      b.setAttribute('aria-pressed',String(prefs.skin===i))
    }
    try {localStorage.setItem(key,JSON.stringify(prefs))}catch{}
  }

  for(const [i,look] of looks.entries()) {
    const button=document.createElement('button')
    button.setAttribute('aria-label',look.name)
    const print=[
      '<path d="M12 5Q16 14 20 5" fill="none"/>',
      '<text x="16" y="20" font-size="8" text-anchor="middle" font-weight="900" stroke="none">WC</text>',
      '<path d="M15 10h7l-4 6h3l-9 10 3-8h-4Z" stroke="none"/>',
      '<path d="M13 8v19M8 16h16" stroke="'+look.edge+'" stroke-width="3"/>',
      '<path d="M10 12l4 4 2-6 2 6 4-4-2 10h-8Z" stroke="none"/>'
    ][i]
    button.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="'+look.base+
      '" d="M11 4 2 9l4 7 3-1v13h14V15l3 1 4-7-9-5Q16 12 11 4Z"/><g fill="'+look.edge+'">'+print+'</g></svg>'
    button.onclick=()=>dress(i)
    get('swatches').append(button)
  }

  function zoom(active) {
    dancer.closeup=active
    get('portrait').setAttribute('aria-pressed',String(active))
    get('portrait').setAttribute('aria-label',active?'Visa hela kroppen':'Visa närbild')
  }
  function toggle(open) {
    dancer.dressing=open
    get('styleName').disabled=open
    zoom(false)
    get('menu').classList.toggle('dressing',open)
    for(const id of ['closetTitle','drawer','portrait']) get(id).hidden=!open
    for(const [id,word] of [['previousStyle','Föregående'],['nextStyle','Nästa']]) {
      get(id).setAttribute('aria-label',word+(open?' outfit':' dans'))
    }
    if(open) dress(prefs.skin)
    else preview()
    resize()
    get(open?'clown':'skins').focus({preventScroll:true})
  }
  get('clown').onclick=()=>{prefs.clown=!prefs.clown;dress(prefs.skin)}
  get('portrait').onclick=()=>zoom(!dancer.closeup)
  get('skins').onclick=()=>toggle(true)
  get('ready').onclick=()=>toggle(false)
  const cycle=delta=>dancer.dressing?dress(prefs.skin+delta):preview(delta)
  get('previousStyle').onclick=()=>cycle(-1)
  get('nextStyle').onclick=()=>cycle(1)
  document.addEventListener('keydown',e=>{
    if(!dancer.dressing || e.altKey || e.ctrlKey || e.metaKey)return
    if(e.code==='Escape')toggle(false)
    if(e.code==='ArrowRight')cycle(1)
    if(e.code==='ArrowLeft')cycle(-1)
  })
  dress(prefs.skin)
  get('skins').disabled=false
}
