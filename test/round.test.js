import test from 'node:test'
import assert from 'node:assert/strict'
import { Round } from '../src/round.js'
import { song } from '../src/song.js'

test('both thumbs can score on the same beat, but only once per note', () => {
  const round = new Round([{time:1,lane:1},{time:1,lane:2}])
  assert.equal(round.hit(2,.9)[0].result,'good')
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
  assert.equal(round.life,88)
})

test('the full song can be cleared, and ignoring it ends the round', () => {
  const {notes,beats,duration}=song()
  assert.ok(notes.some((n,i)=>notes[i-1]?.time===n.time))
  assert.ok(beats.at(-1).step < beats[0].step)
  const round=new Round(notes)
  for(const n of notes) round.hit(n.lane,n.time)
  round.advance(duration)
  assert.equal(round.perfect,notes.length)
  assert.equal(round.bestCombo,notes.length)
  const idle=new Round(song().notes)
  idle.advance(duration)
  assert.equal(idle.life,0)
  console.log('Song',duration,'s',notes.length,'notes',round.score,'max score')
})
