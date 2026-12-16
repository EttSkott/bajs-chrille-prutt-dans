// One bar per string, one character per eighth note. Dm | F | C | Gm.
export const BPM = 120
const chords = { A:[0,3], B:[1,2], C:[0,2], D:[1,3] }
const phrases = [
  ['........', '0...3...', '1...2...', '0.2.1.3.'],
  ['0...3...', '1.2.1...', '3...0...', '2.1.2...'],
  ['0.2.1.3.', '0.2.1...', '3.1.2.0.', '3.1.2...'],
  ['0.3.0.3.', '1.2..1..', '3.0.3.0.', '2.1..2..'],
  ['0.21..3.', '0.21..3.', '1.30..2.', '1.30..2.'],
  ['0.2..13.', '1.3..02.', '3.10.2..', '0.21.3..'],
  ['A...1.2.', 'B...0.3.', 'A...1.2.', 'B...3...'],
  ['0.21A...', '3.12B...', '0.3..12.', '3.0..21.'],
  ['C...1.30', 'D...0.21', 'C.1.3.0.', 'D.0.2.1.'],
  ['0.2.1.3.', '0213A...', '3.1.2.0.', '3120B...'],
  ['0213A.1.', '3120B.3.', '0.21.30.', 'D.2.C...'],
  ['1302A.2.', '2031B.0.', '0.32.13.', 'B.0.A...']
]

export function song() {
  const step = 60 / BPM
  const notes = []
  const bars = phrases.flat()
  bars.forEach((bar,i) => {
    for (let slot = 0; slot < bar.length; slot++) {
      const key = bar[slot]
      if (key === '.') continue
      const beat = i*4 + slot/2
      for (const lane of chords[key] ?? [Number(key)]) {
        notes.push({ time: beat*step, beat, lane })
      }
    }
  })
  return { notes, step, duration: bars.length*4*step }
}
