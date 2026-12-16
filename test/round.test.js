import test from 'node:test'
import assert from 'node:assert/strict'
import { Round } from '../src/round.js'
import { song } from '../src/song.js'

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
  const {notes,step,duration}=song()
  assert.ok(notes.some((n,i)=>notes[i-1]?.time===n.time))
  assert.equal(duration,96)
  assert.ok(notes.every(n=>n.time===n.beat*step))
  assert.ok(notes.filter(n=>n.time>=72).length>notes.filter(n=>n.time<24).length)
  const round=new Round(notes)
  for(const n of notes) round.hit(n.lane,n.time)
  round.advance(duration)
  assert.equal(round.perfect,notes.length)
  assert.equal(round.bestCombo,notes.length)
  const idle=new Round(song().notes)
  idle.advance(duration)
  assert.equal(idle.life,0)
  assert.equal(idle.miss,34)
  assert.ok(idle.notes[idle.miss-1].time>20)
  console.log('Song',duration,'s',notes.length,'notes',round.score,'max score')
})

test('late taps still count, with tighter timing earning Perfect',()=>{
  const round = new Round([{time:1,lane:1},{time:2,lane:2},{time:3,lane:3}])
  assert.equal(round.hit(1,1.25)[0].result,'good')
  assert.equal(round.hit(2,1.87)[0].result,'perfect')
  assert.equal(round.hit(3,3.28)[0].result,'miss')
})
