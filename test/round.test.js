import test from 'node:test'
import assert from 'node:assert/strict'
import { Round } from '../src/round.js'
import { song, atBeat, beatAt } from '../src/song.js'

test('both thumbs can score on the same beat, but only once per note', () => {
  const round = new Round([{time:1,lane:1},{time:1,lane:2}])
  assert.equal(round.hit(2,.76)[0].result,'good')
  assert.deepEqual(round.hit(2,1),[])
  assert.equal(round.hit(1,1.04)[0].result,'perfect')
  round.advance(2)
  assert.equal(round.combo,2)
  assert.equal(round.score,160)
  assert.equal(round.miss,0)
})

test('a late frame cannot skip misses or consume the next note', () => {
  const round = new Round([{time:1,lane:1},{time:2,lane:2},{time:3,lane:3}])
  assert.deepEqual(round.hit(3,3).map(n=>n.result),['miss','miss','perfect'])
  assert.equal(round.combo,1)
  assert.equal(round.life,98)
})

test('the full song can be cleared, and ignoring it ends the round', () => {
  const {notes,duration}=song()
  assert.ok(notes.some((n,i)=>notes[i-1]?.time===n.time))
  assert.ok(notes.at(-1).time+.26<duration)
  assert.ok(notes.every(n=>Math.abs(beatAt(n.time)-n.beat)<1e-6))
  assert.equal(atBeat(125),61.332)
  assert.equal(atBeat(191),93.127)
  const holds=notes.filter(n=>n.end)
  assert.deepEqual([...new Set(holds.map(n=>n.lane))].sort(),[0,1,2,3])
  for(const h of holds) {
    assert.ok(!notes.some(n=>n!==h && n.time>=h.time && n.time<h.end+.17))
  }
  assert.ok(notes.filter(n=>n.time>=72).length>notes.filter(n=>n.time<24).length)
  const round=new Round(notes)
  for(const n of notes) round.hit(n.lane,n.time)
  round.advance(duration)
  assert.equal(round.perfect,notes.length)
  assert.equal(round.bestCombo,notes.length)
  assert.equal(round.holds,holds.length)
  const idle=new Round(song().notes)
  idle.advance(duration)
  assert.equal(idle.life,0)
  assert.equal(idle.miss,34)
  assert.ok(idle.notes[idle.miss-1].time>20)
  console.log('Song',duration,'s',notes.length,'notes',round.score,'max score',round.holds,'holds',idle.notes[33].time,'life seconds')
})

test('late taps still count, with tighter timing earning Perfect',()=>{
  const round = new Round([{time:1,lane:1},{time:2,lane:2},{time:3,lane:3}])
  assert.equal(round.hit(1,1.25)[0].result,'good')
  assert.equal(round.hit(2,1.87)[0].result,'perfect')
  assert.equal(round.hit(3,3.28)[0].result,'miss')
})

test('release is optional and a tail can award the bonus only once',()=>{
  const round=new Round([{time:1,lane:1,end:2},{time:3,lane:0,end:4},{time:5,lane:2,end:6}])
  round.hit(1,1)
  round.release(1,1.3)
  assert.equal(round.score,100)
  assert.equal(round.life,100)
  round.hit(0,3)
  round.release(0,3.91)
  round.release(0,4)
  assert.equal(round.score,300)
  round.hit(2,5)
  round.advance(6.7)
  assert.deepEqual([round.score,round.holds,round.combo,round.held.size],[500,2,3,0])
})

test('Hardstyle has a playable two-thumb chart and shares its beat grid with both drops',()=>{
  const chart=song(true)
  const {notes,atBeat,beatAt}=chart
  assert.equal(notes.length,112)
  assert.equal(notes.filter(n=>n.end).length,7)
  assert.equal(notes.filter((n,i)=>notes[i-1]?.time===n.time).length,12)
  assert.equal(atBeat(40),16.494)
  assert.equal(atBeat(135),54.495)
  assert.ok(notes.at(-1).time+.26<chart.duration)
  const game=new Round(notes), available=[0,0,0,0]
  for(const n of notes) {
    assert.ok(Math.abs(beatAt(n.time)-n.beat)<.00001)
    assert.ok(n.time>=available[n.lane])
    available[n.lane]=(n.end??n.time)+.32
    game.hit(n.lane,n.time)
  }
  game.advance(chart.duration)
  assert.equal(game.score,39500)
  assert.equal(game.holds,7)
  assert.equal(game.miss,0)
})
