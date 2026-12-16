// One character per eighth note. Each chord uses one lane per thumb.
const chords = { A: [0, 3], B: [1, 2], C: [0, 2], D: [1, 3] }
const sections = [
  [96, [
    '0...3...', '1...2...', '0.2.1.3.', '2...1...',
    '3.1.2.0.', '1...3...', '0.2.0.3.', '1.2.3...'
  ]],
  [110, [
    '0.2.1.3.', '0.21..3.', '1.3.0.2.', '3.10..2.',
    '0.3.12..', '1.2.03..', '0.21.30.', '1.2.A...'
  ]],
  [126, [
    '0.231.3.', '1.320.2.', 'A...1.23', '0.21B...',
    '3.102.0.', '2.013.1.', 'C.1.30.2', '1.3.A...'
  ]],
  [144, [
    '0213A.1.', '3120B.3.', '0.213.01', 'D.2.C...',
    '1302A.2.', '2031B.0.', '0.321.30', 'B.0.A...'
  ]]
]

export function song() {
  const beats = []
  const notes = []
  let time = 0

  function bar(bpm, pattern) {
    const step = 60 / bpm
    for (let j = 0; j < 4; j++) {
      const i = beats.length
      beats.push({ time, i, step })
      for (const offset of [0, 0.5]) {
        const key = pattern[2 * (j + offset)]
        if (key === '.') continue
        for (const lane of chords[key] ?? [Number(key)]) {
          notes.push({ time: time + offset * step, beat: i + offset, lane })
        }
      }
      time += step
    }
  }

  bar(sections[0][0], '........')
  for (const [bpm, bars] of sections) {
    for (const pattern of bars) bar(bpm, pattern)
  }
  return { beats, notes, duration: time + 1 }
}
