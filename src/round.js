const PERFECT = 0.135
const GOOD = 0.26

export class Round {
  score = 0
  combo = 0
  bestCombo = 0
  life = 100
  perfect = 0
  good = 0
  miss = 0
  cursor = 0
  held = new Map()
  holds = 0

  constructor(notes) {
    this.notes = notes
  }

  get accuracy() {
    const total = this.perfect + this.good + this.miss
    return total ? Math.round(100 * (this.perfect + 0.65 * this.good) / total) : 100
  }

  judge(note, result) {
    note.result = result
    this[result]++
    if (result === 'miss') {
      this.combo = 0
      this.life = Math.max(0, this.life - 3)
    } else {
      this.combo++
      if (note.end) this.held.set(note.lane,note)
      this.bestCombo = Math.max(this.combo, this.bestCombo)
      const perfect = result === 'perfect'
      this.life = Math.min(100, this.life + (perfect ? 4 : 3))
      const multiplier = 1 + Math.min(3, Math.floor((this.combo - 1) / 10))
      this.score += (perfect ? 100 : 60) * multiplier
    }
    note.combo = this.combo
    return note
  }

  release(lane,time,cancel=false) {
    const note=this.held.get(lane)
    if (!note) return []
    this.held.delete(lane)
    const complete=!cancel && time>=note.end-.12
    if (complete) {
      this.holds++
      this.score+=100
    }
    return [{note,lane,result:complete?'bonus':'released'}]
  }

  advance(time) {
    const judged = []
    for (const [lane,n] of this.held) {
      if (time>=n.end) judged.push(...this.release(lane,time))
    }
    while (this.life > 0 && this.cursor < this.notes.length) {
      const note = this.notes[this.cursor]
      if (!note.result && note.time + GOOD >= time) break
      if (!note.result) judged.push(this.judge(note, 'miss'))
      this.cursor++
    }
    return judged
  }

  hit(lane, time) {
    const judged = this.advance(time)
    if (!this.life) return judged
    let nearest
    let error = GOOD
    for (let i = this.cursor; i < this.notes.length; i++) {
      const note = this.notes[i]
      if (note.time > time + GOOD) break
      if (note.result || note.lane !== lane) continue
      const delta = Math.abs(note.time - time)
      if (delta <= error) {
        nearest = note
        error = delta
      }
    }
    if (nearest) judged.push(this.judge(nearest, error <= PERFECT ? 'perfect' : 'good'))
    return judged
  }
}
