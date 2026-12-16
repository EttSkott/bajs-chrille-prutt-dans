import {names} from './moves.js'

// The default is still a new move every eighth hit. An explicit solo
// survives reloads by name, so reordering or adding dances is harmless.
const key='pruttdans.solo'
const get=id=>document.getElementById(id)
export function soloStyle() {
  try {return names.indexOf(localStorage.getItem(key))}catch{return -1}
}

export function installPicker(current,choose) {
  const panel=get('dancePicker'), auto=get('autoDance'), list=get('danceList')
  const controls={
    solo:soloStyle()>=0,
    save() {
      auto.setAttribute('aria-checked',String(!controls.solo))
      try {
        if(controls.solo)localStorage.setItem(key,names[current()])
        else localStorage.removeItem(key)
      }catch{}
    }
  }
  function select(index) {
    panel.close()
    choose(index)
  }
  for(const [index,name] of [...names,'Slumpa'].entries()) {
    const button=document.createElement('button')
    const random=index===names.length
    if(random)button.id='surprise'
    const tag=document.createElement('span')
    tag.textContent=random?'?':String(index+1).padStart(2,'0')
    button.append(tag,name)
    button.onclick=()=>select(random?(current()+1+Math.floor(Math.random()*(names.length-1)))%names.length:index)
    list.append(button)
  }
  get('styleName').onclick=()=>{
    for(const [i,button] of [...list.children].entries()) {
      if(i<names.length)button.setAttribute('aria-pressed',String(i===current()))
    }
    auto.setAttribute('aria-checked',String(!controls.solo))
    panel.showModal()
  }
  get('closePicker').onclick=()=>panel.close()
  auto.onclick=()=>{
    controls.solo=!controls.solo
    controls.save()
  }
  return controls
}
