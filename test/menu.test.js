import test from 'node:test'
import assert from 'node:assert/strict'
import { MenuMusic } from '../src/menu-music.js'

function setUp() {
  const ui=[], sources=[]
  const band={
    time:0,
    open:async()=>{},
    ctx:{
      createBufferSource() {
        const node={connect:x=>x,start:(t,offset)=>{node.t=t;node.offset=offset},stop:()=>{node.stopped=true}}
        sources.push(node)
        return node
      },
      createGain:()=>({connect:x=>x,gain:{setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}}})
    }
  }
  const menu=new MenuMusic(band,(index,active)=>ui.push([index,active]))
  menu.load=async index=>({index,duration:60.0135})
  return {band,menu,ui,sources}
}

test('menu preloads, overlaps by 320 ms, and alternates 1 → 2 → 1',async()=>{
  const {band,menu,ui,sources}=setUp()
  await menu.play()
  for(const n of [1,2]) {
    const end=menu.voice.end
    band.time=end-3
    menu.update()
    await Promise.resolve()
    assert.equal(sources[n].t,end-.32)
    assert.equal(sources[n].buffer.index,n%2)
    band.time=end-.29
    menu.update()
    assert.deepEqual(ui.at(-1),[n%2,true])
  }
  menu.stop()
  assert.ok(sources[1].stopped && sources[2].stopped)
})

test('paused music resumes at its position, a late load cannot leak into gameplay',async()=>{
  const {band,menu,sources}=setUp()
  await menu.play()
  band.time=7.025
  menu.stop()
  await menu.play()
  assert.equal(sources[1].offset,7)
  const late=menu.play(true)
  menu.stop()
  await late
  assert.equal(sources.length,2)
  assert.equal(menu.beat,null)
})
